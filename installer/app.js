(() => {
  "use strict";

  const $ = (id) => document.getElementById(id);
  const body = document.body;
  const card = $("install-card");
  const installBtn = $("install-btn");
  const uninstallBtn = $("uninstall-btn");
  const cancelBtn = $("cancel-btn");
  const jobStatus = $("job-status");
  const progress = $("progress");
  const logEl = $("log");
  const errorBox = $("error-box");
  const errorText = $("error-text");
  const nextSteps = $("next-steps");
  const prefixInput = $("prefix");
  const skipBuild = $("skip-build");
  const dryRun = $("dry-run");
  const platformInfo = $("platform-info");
  const nodeInfo = $("node-info");
  const opencodeInfo = $("opencode-info");

  let busy = false;
  let eventSource = null;
  let reconnectTimer = null;
  let sawErrorLine = "";

  function setState(state) {
    body.classList.toggle("is-running", state === "running");
    body.classList.toggle("is-success", state === "success");
    body.classList.toggle("is-error", state === "error");
    card.classList.toggle("is-running", state === "running");
    card.classList.toggle("is-success", state === "success");
    card.classList.toggle("is-error", state === "error");
  }

  function setBusy(value) {
    busy = value;
    installBtn.disabled = value;
    uninstallBtn.disabled = value;
    prefixInput.disabled = value;
    skipBuild.disabled = value;
    dryRun.disabled = value;
    cancelBtn.hidden = !value;
    if (value) {
      progress.removeAttribute("value");
    } else if (!progress.hasAttribute("value")) {
      progress.value = 0;
    }
  }

  function setProgress(done, ok) {
    progress.max = 100;
    progress.value = done ? 100 : 0;
    if (!done) progress.removeAttribute("value");
    if (done && ok === false) progress.value = 100;
  }

  function appendLog(line) {
    if (logEl.textContent === "Waiting to start.") logEl.textContent = "";
    logEl.textContent += line + "\n";
    logEl.scrollTop = logEl.scrollHeight;
    if (/error|failed|ENOENT|EACCES|not found|cannot/i.test(line)) sawErrorLine = line;
  }

  function resetOutput() {
    sawErrorLine = "";
    logEl.textContent = "";
    errorBox.hidden = true;
    nextSteps.hidden = true;
    errorText.textContent = "Check the output below for the failing step, then try again.";
  }

  function showError(message) {
    errorText.textContent = message || sawErrorLine || "The installer exited with an error. Check the output above.";
    errorBox.hidden = false;
    nextSteps.hidden = true;
  }

  function showSuccess(summary) {
    errorBox.hidden = true;
    nextSteps.hidden = false;
    if (summary) jobStatus.textContent = summary;
  }

  function chip(el, value, tone) {
    el.textContent = value;
    const wrap = el.closest(".chip");
    if (!wrap) return;
    wrap.classList.remove("is-ok", "is-warn", "is-bad");
    if (tone) wrap.classList.add(tone);
  }

  function defaultPrefix() {
    return prefixInput.placeholder || "";
  }

  function currentPrefix() {
    const value = prefixInput.value.trim();
    return value || defaultPrefix();
  }

  async function loadState() {
    try {
      const res = await fetch("/api/state", { credentials: "same-origin" });
      if (!res.ok) throw new Error("State request failed: " + res.status);
      const data = await res.json();
      applyState(data);
      return data;
    } catch (err) {
      chip(platformInfo, "Unavailable", "is-warn");
      appendLog("Could not load installer state: " + err.message);
      return null;
    }
  }

  function applyState(data) {
    chip(platformInfo, [data.platform, data.arch].filter(Boolean).join(" / ") || "Unknown");
    chip(nodeInfo, data.node || "Missing", data.node ? "is-ok" : "is-bad");
    chip(opencodeInfo, data.opencode ? "Found" : "Not on PATH", data.opencode ? "is-ok" : "is-warn");

    if (data.prefix && !prefixInput.value) {
      prefixInput.placeholder = data.prefix;
    }

    if (data.busy) {
      setBusy(true);
      setState("running");
      jobStatus.textContent = "Running…";
    } else if (!busy) {
      if (data.installed) {
        jobStatus.textContent = "Installed";
        chip(opencodeInfo, (data.opencode ? "Found" : "Not on PATH") + " · plugin detected", data.opencode ? "is-ok" : "is-warn");
      } else {
        jobStatus.textContent = "Idle";
      }
    }
  }

  function connectEvents() {
    if (eventSource) {
      eventSource.close();
      eventSource = null;
    }
    if (reconnectTimer) {
      clearTimeout(reconnectTimer);
      reconnectTimer = null;
    }

    const source = new EventSource("/api/events");
    eventSource = source;

    source.addEventListener("log", (event) => {
      try {
        const data = JSON.parse(event.data);
        if (data.line !== undefined) appendLog(String(data.line));
      } catch {
        appendLog(String(event.data || ""));
      }
    });

    source.addEventListener("state", (event) => {
      try {
        applyState(JSON.parse(event.data));
      } catch {
        // ignore malformed state
      }
    });

    source.addEventListener("done", (event) => {
      let data = {};
      try { data = JSON.parse(event.data); } catch {}
      finishJob(data);
    });

    source.onerror = () => {
      if (eventSource) {
        eventSource.close();
        eventSource = null;
      }
      if (busy) {
        appendLog("Connection lost. Reconnecting…");
        reconnectTimer = setTimeout(() => {
          connectEvents();
          loadState().then((data) => {
            if (data && !data.busy && busy) {
              // Missed the done event; recover.
              setBusy(false);
              setState("error");
              setProgress(true, false);
              jobStatus.textContent = "Connection lost";
              showError("The installer connection was lost before the final status arrived. Check the output above and the install location.");
            }
          });
        }, 1500);
      }
    };
  }

  function finishJob(data) {
    const ok = !!data.ok;
    const cancelled = !!data.cancelled;
    setBusy(false);
    setProgress(true, ok);

    if (cancelled) {
      setState("error");
      jobStatus.textContent = "Cancelled";
      showError("Installation was cancelled.");
      loadState();
      return;
    }

    if (ok) {
      setState("success");
      jobStatus.textContent = "Completed";
      showSuccess(data.summary || "Installation completed.");
    } else {
      setState("error");
      jobStatus.textContent = "Failed";
      showError(data.summary || sawErrorLine || "The installer exited with an error.");
    }
    loadState();
  }

  async function postJson(url, payload) {
    const res = await fetch(url, {
      method: "POST",
      credentials: "same-origin",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload || {}),
    });
    const text = await res.text();
    let data = {};
    try { data = text ? JSON.parse(text) : {}; } catch { data = { error: text }; }
    if (!res.ok) {
      const message = data && data.error ? data.error : "Request failed (" + res.status + ")";
      throw new Error(message);
    }
    return data;
  }

  async function startInstall() {
    if (busy) return;
    resetOutput();
    setBusy(true);
    setState("running");
    jobStatus.textContent = dryRun.checked ? "Running dry run…" : "Installing…";
    appendLog(dryRun.checked ? "Starting dry run…" : "Starting installation…");

    try {
      await postJson("/api/install", {
        prefix: currentPrefix(),
        skipBuild: !!skipBuild.checked,
        dryRun: !!dryRun.checked,
      });
    } catch (err) {
      setBusy(false);
      setState("error");
      setProgress(true, false);
      jobStatus.textContent = "Failed to start";
      showError(err.message);
      appendLog("Error: " + err.message);
    }
  }

  async function startUninstall() {
    if (busy) return;
    if (!window.confirm("Remove opencode-subagents from the OpenCode config and delete the install directory?")) {
      return;
    }
    resetOutput();
    setBusy(true);
    setState("running");
    jobStatus.textContent = "Uninstalling…";
    appendLog("Starting uninstall…");

    try {
      await postJson("/api/uninstall", { prefix: currentPrefix() });
    } catch (err) {
      setBusy(false);
      setState("error");
      setProgress(true, false);
      jobStatus.textContent = "Failed to start";
      showError(err.message);
      appendLog("Error: " + err.message);
    }
  }

  async function cancelJob() {
    if (!busy) return;
    cancelBtn.disabled = true;
    jobStatus.textContent = "Cancelling…";
    try {
      await postJson("/api/cancel", {});
      appendLog("Cancel requested.");
    } catch (err) {
      appendLog("Cancel failed: " + err.message);
    } finally {
      cancelBtn.disabled = false;
    }
  }

  async function copyText(text, button) {
    let ok = false;
    try {
      await navigator.clipboard.writeText(text);
      ok = true;
    } catch {
      const area = document.createElement("textarea");
      area.value = text;
      area.setAttribute("readonly", "");
      area.style.position = "absolute";
      area.style.left = "-9999px";
      document.body.appendChild(area);
      area.select();
      try { ok = document.execCommand("copy"); } catch { ok = false; }
      document.body.removeChild(area);
    }

    if (button) {
      button.classList.toggle("is-copied", ok);
      const label = button.querySelector("span:not(.sr-only)");
      const original = label ? label.textContent : "";
      if (label) label.textContent = ok ? "Copied" : "Copy failed";
      setTimeout(() => {
        button.classList.remove("is-copied");
        if (label) label.textContent = original;
      }, 1400);
    }
  }

  installBtn.addEventListener("click", startInstall);
  uninstallBtn.addEventListener("click", startUninstall);
  cancelBtn.addEventListener("click", cancelJob);

  document.addEventListener("click", (event) => {
    const button = event.target.closest("[data-copy]");
    if (!button) return;
    event.preventDefault();
    copyText(button.getAttribute("data-copy") || "", button);
  });

  setProgress(false, true);
  progress.value = 0;
  connectEvents();
  loadState();
})();
