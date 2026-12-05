import { SUMMARY_LIMIT, type ModelRef } from "../config/types.js";

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function textFromPart(part: unknown): string | null {
  if (!isObject(part)) return null;
  if (part.type !== "text") return null;
  return typeof part.text === "string" ? part.text : null;
}

function collectTexts(value: unknown, out: string[], seen: WeakSet<object>) {
  if (typeof value === "string") return;
  if (!isObject(value)) return;
  if (seen.has(value)) return;
  seen.add(value);

  const partText = textFromPart(value);
  if (partText !== null) out.push(partText);

  if (Array.isArray(value)) {
    for (const item of value) collectTexts(item, out, seen);
    return;
  }

  // Prefer assistant message content when identifiable.
  const role = typeof value.role === "string" ? value.role : undefined;
  const content = value.content;
  const parts = value.parts;

  if (role === "assistant") {
    if (Array.isArray(parts)) {
      for (const part of parts) {
        const text = textFromPart(part);
        if (text !== null) out.push(text);
      }
    }
    if (Array.isArray(content)) {
      for (const part of content) {
        const text = textFromPart(part);
        if (text !== null) out.push(text);
      }
    }
    if (typeof content === "string") out.push(content);
  }

  for (const child of Object.values(value)) {
    collectTexts(child, out, seen);
  }
}

function collectAssistantTexts(value: unknown, out: string[], seen: WeakSet<object>) {
  if (!isObject(value)) return;
  if (seen.has(value)) return;
  seen.add(value);

  if (Array.isArray(value)) {
    for (const item of value) collectAssistantTexts(item, out, seen);
    return;
  }

  const isAssistant =
    value.type === "assistant" || (typeof value.role === "string" && value.role === "assistant");
  if (isAssistant) {
    const parts = Array.isArray(value.parts) ? value.parts : [];
    const content = value.content;
    for (const part of parts) {
      const text = textFromPart(part);
      if (text !== null) out.push(text);
    }
    if (Array.isArray(content)) {
      for (const part of content) {
        const text = textFromPart(part);
        if (text !== null) out.push(text);
      }
    }
    if (typeof content === "string") out.push(content);
  }

  for (const child of Object.values(value)) {
    collectAssistantTexts(child, out, seen);
  }
}

function isJunk(text: string): boolean {
  const t = text.trim();
  if (!t) return true;
  if (t.startsWith("<skill_content")) return true;
  if (t.startsWith("<system-reminder")) return true;
  if (t.startsWith("<conversation-checkpoint")) return true;
  if (t.startsWith("<background-result")) return true;
  if (t.includes("The subagent is working in the background")) return true;
  if (t.startsWith("# Skill:") && t.includes("test-driven-development")) return true;
  return false;
}

function modelFromRecord(value: unknown): ModelRef | null {
  if (!isObject(value)) return null;
  const providerID = typeof value.providerID === "string" ? value.providerID : "";
  const modelID =
    typeof value.id === "string" && value.id ? value.id : typeof value.modelID === "string" ? value.modelID : "";
  if (!providerID || !modelID) return null;
  return {
    providerID,
    modelID,
    ...(typeof value.variant === "string" && value.variant ? { variant: value.variant } : {}),
  };
}

/**
 * Find the model an assistant message actually ran on, from an unknown
 * session context payload. Assistant-message models win; otherwise the last
 * nested `model` object wins. Returns null when nothing recognisable exists
 * (for example sessions that inherit a model the host does not echo back).
 */
export function extractModelRef(value: unknown): ModelRef | null {
  const assistantModels: ModelRef[] = [];
  const otherModels: ModelRef[] = [];
  const seen = new WeakSet<object>();

  const walk = (node: unknown, depth: number): void => {
    if (depth > 8 || !isObject(node)) return;
    if (seen.has(node)) return;
    seen.add(node);
    if (Array.isArray(node)) {
      for (const item of node) walk(item, depth + 1);
      return;
    }
    const isAssistant = node.type === "assistant" || node.role === "assistant";
    const info = isObject(node.info) ? node.info : undefined;
    const candidate = modelFromRecord(node.model) ?? modelFromRecord(info?.model);
    if (candidate) (isAssistant || info?.role === "assistant" ? assistantModels : otherModels).push(candidate);
    for (const child of Object.values(node)) walk(child, depth + 1);
  };

  walk(value, 0);
  return assistantModels.at(-1) ?? otherModels.at(-1) ?? null;
}

function oneLine(value: string, limit = 120): string {
  const text = value.replace(/\s+/g, " ").trim();
  return text.length <= limit ? text : `${text.slice(0, limit - 1).trimEnd()}…`;
}

function toolDetail(input: unknown): string {
  if (typeof input === "string") return oneLine(input);
  if (!isObject(input)) return "";
  const record = input as Record<string, unknown>;
  const pick = (...keys: string[]): string => {
    for (const key of keys) {
      const value = record[key];
      if (typeof value === "string" && value.trim()) return value;
    }
    return "";
  };
  const command = pick("command");
  if (command) return oneLine(command);
  const file = pick("filePath", "path");
  const pattern = pick("pattern");
  if (file && pattern) return oneLine(`${pattern} in ${file}`);
  const detail = file || pattern || pick("url", "query", "title", "description");
  return detail ? oneLine(detail) : "";
}

/**
 * Extract the most recent activity from a session context payload: the last
 * tool call (name plus its key input such as a bash command or file path),
 * or the last assistant text snippet when no tool call followed it.
 * Returns a single display line or null.
 */
export function extractActivity(value: unknown): string | null {
  const items: string[] = [];
  const seen = new WeakSet<object>();

  const walk = (node: unknown, inAssistant: boolean, depth: number): void => {
    if (depth > 10 || !isObject(node)) return;
    if (seen.has(node)) return;
    seen.add(node);
    if (Array.isArray(node)) {
      for (const item of node) walk(item, inAssistant, depth + 1);
      return;
    }

    const isAssistantNode = node.type === "assistant" || node.role === "assistant";
    const isUserNode = node.type === "user" || node.role === "user";
    const inside = isUserNode ? false : inAssistant || isAssistantNode;

    const toolName =
      node.type === "tool" && (typeof node.name === "string" || typeof node.tool === "string")
        ? String(node.name ?? node.tool)
        : "";
    if (toolName) {
      const state = isObject(node.state) ? node.state : undefined;
      const input = state?.input ?? node.input;
      const detail = toolDetail(input);
      items.push(detail ? `${toolName}: ${detail}` : toolName);
      return;
    }

    if (inside && node.type === "text" && typeof node.text === "string") {
      const line = oneLine(node.text);
      if (line && !isJunk(line)) items.push(line);
      return;
    }

    for (const child of Object.values(node)) walk(child, inside, depth + 1);
  };

  walk(value, false, 0);
  return items.at(-1) ?? null;
}

/** Extract a concise assistant summary from an unknown session context payload. */
export function extractSummary(messages: unknown, limit: number = SUMMARY_LIMIT): string {
  try {
    const assistantTexts: string[] = [];
    collectAssistantTexts(messages, assistantTexts, new WeakSet<object>());
    const allTexts: string[] = assistantTexts.length > 0 ? assistantTexts : [];
    if (allTexts.length === 0) {
      collectTexts(messages, allTexts, new WeakSet<object>());
    }

    const cleaned = allTexts
      .map((entry) => entry.replace(/\s+/g, " ").trim())
      .filter((entry) => entry.length > 0 && !isJunk(entry));

    const text = cleaned.at(-1) ?? allTexts.map((e) => e.replace(/\s+/g, " ").trim()).find((e) => e.length > 0 && !isJunk(e));

    if (!text) return "";
    if (text.length <= limit) return text;
    if (limit <= 1) return "…";
    return `${text.slice(0, limit - 1).trimEnd()}…`;
  } catch {
    return "";
  }
}
