import type { ModelRef } from "../config/types.js";

type ModelInfoLike = {
  providerID?: unknown;
  id?: unknown;
  modelID?: unknown;
  type?: unknown;
  name?: unknown;
  enabled?: unknown;
  capabilities?: { tools?: unknown };
  variants?: unknown;
};

function variantIDs(model: ModelInfoLike): string[] {
  if (!Array.isArray(model.variants)) return [];
  return model.variants
    .map((variant) => (typeof variant === "string" ? variant : typeof (variant as { id?: unknown })?.id === "string" ? String((variant as { id: string }).id) : ""))
    .filter(Boolean);
}

type ProviderInfoLike = {
  id?: unknown;
  name?: unknown;
};

type PluginContext = {
  location?: unknown;
  data: {
    location: {
      default: () => unknown;
      model: {
        sync: (location: unknown) => Promise<void>;
        list: (location: unknown) => unknown[] | undefined;
      };
      provider: {
        sync: (location: unknown) => Promise<void>;
        list: (location: unknown) => unknown[] | undefined;
      };
    };
  };
  ui: {
    dialog: {
      alert: (options: { title: string; message: string }) => Promise<void>;
      select: <Value>(options: {
        title: string;
        placeholder?: string;
        options: readonly {
          title: string;
          value: Value;
          description?: string;
          category?: string;
          disabled?: boolean;
        }[];
        current?: Value;
        search?: (query: string, options: readonly { title: string; value: Value; description?: string; category?: string; disabled?: boolean }[]) => readonly { title: string; value: Value; description?: string; category?: string; disabled?: boolean }[];
      }) => Promise<Value | undefined>;
    };
  };
};

function catalogID(model: ModelInfoLike): string {
  // `id` is the catalog selector used by Model.Ref and agent config.
  // `modelID` is the upstream provider name and is only a fallback.
  if (typeof model.id === "string" && model.id.length > 0) return model.id;
  if (typeof model.modelID === "string" && model.modelID.length > 0) return model.modelID;
  return "";
}

function upstreamID(model: ModelInfoLike, catalog: string): string {
  return typeof model.modelID === "string" && model.modelID !== catalog ? model.modelID : "";
}

function supportsTools(model: ModelInfoLike): boolean {
  const caps = model.capabilities;
  if (caps && typeof caps === "object" && "tools" in caps) {
    return (caps as { tools?: unknown }).tools !== false;
  }
  return true;
}

function modelValue(model: ModelRef): string {
  return JSON.stringify({
    providerID: model.providerID,
    modelID: model.modelID,
    variant: model.variant ?? null,
  });
}

function parseModelValue(value: string): ModelRef | null | undefined {
  if (value === "__inherit__") return null;
  if (value === "__cancel__") return undefined;
  try {
    const parsed = JSON.parse(value) as {
      providerID?: unknown;
      modelID?: unknown;
      variant?: unknown;
    };
    if (typeof parsed.providerID !== "string" || typeof parsed.modelID !== "string") return undefined;
    return {
      providerID: parsed.providerID,
      modelID: parsed.modelID,
      variant: typeof parsed.variant === "string" ? parsed.variant : null,
    };
  } catch {
    return undefined;
  }
}

export async function pickModel(
  context: PluginContext,
  current: ModelRef | null,
): Promise<ModelRef | null | undefined> {
  const location = (context as { location?: unknown }).location ?? context.data.location.default();

  try {
    await Promise.all([
      context.data.location.model.sync(location),
      context.data.location.provider.sync(location),
    ]);
  } catch {
    // Keep going with whatever data is available.
  }

  const providers = (context.data.location.provider.list(location) ?? []) as ProviderInfoLike[];
  const providerName = new Map<string, string>();
  for (const provider of providers) {
    if (provider && typeof provider.id === "string") {
      providerName.set(provider.id, typeof provider.name === "string" ? provider.name : provider.id);
    }
  }

  const models = ((context.data.location.model.list(location) ?? []) as ModelInfoLike[]).filter((model) => {
    if (!model || model.enabled === false) return false;
    if (typeof model.providerID !== "string") return false;
    if (!catalogID(model)) return false;
    if (model.type !== undefined && model.type !== "chat") return false;
    return true;
  });

  const options: Array<{
    title: string;
    value: string;
    description?: string;
    category?: string;
    disabled?: boolean;
  }> = [
    {
      title: "Inherit session default",
      value: "__inherit__",
      description: "Use the current session's selected model",
      category: "Default",
    },
  ];

  const sorted = [...models].sort((a, b) => {
    const toolsRank = Number(supportsTools(b)) - Number(supportsTools(a));
    if (toolsRank !== 0) return toolsRank;
    const aProvider = String(a.providerID ?? "");
    const bProvider = String(b.providerID ?? "");
    const pa = providerName.get(aProvider) ?? aProvider;
    const pb = providerName.get(bProvider) ?? bProvider;
    if (pa !== pb) return pa.localeCompare(pb);
    const aID = catalogID(a);
    const bID = catalogID(b);
    const an = typeof a.name === "string" ? a.name : aID;
    const bn = typeof b.name === "string" ? b.name : bID;
    return an.localeCompare(bn);
  });

  for (const model of sorted) {
    const providerID = String(model.providerID ?? "");
    const modelID = catalogID(model);
    if (!providerID || !modelID) continue;
    const ref: ModelRef = { providerID, modelID, variant: null };
    const value = modelValue(ref);
    const category = providerName.get(providerID) ?? providerID;
    const title = typeof model.name === "string" ? model.name : modelID;
    const upstream = upstreamID(model, modelID);
    const toolNote = supportsTools(model) ? "" : " — no tool support";
    options.push({
      title,
      value,
      description: `${providerID}/${modelID}${upstream ? ` (${upstream})` : ""}${toolNote}`,
      category,
    });
  }

  const hasSelectableModel = options.length > 1;
  if (!hasSelectableModel) {
    await context.ui.dialog.alert({
      title: "No models available",
      message: "No models are available. Configure a provider first.",
    });
    return undefined;
  }

  const currentValue = current
    ? (options.find((option) => {
        const parsed = parseModelValue(option.value);
        return (
          parsed !== null &&
          parsed !== undefined &&
          parsed.providerID === current.providerID &&
          parsed.modelID === current.modelID
        );
      })?.value ?? "__inherit__")
    : "__inherit__";
  const selected = await context.ui.dialog.select({
    title: "Select model",
    placeholder: "Search models",
    options,
    current: options.some((option) => option.value === currentValue) ? currentValue : "__inherit__",
    search: (query, items) => {
      const q = query.trim().toLowerCase();
      if (!q) return items;
      return items.filter((item) => {
        const haystack = `${item.title} ${item.description ?? ""} ${item.category ?? ""}`.toLowerCase();
        return haystack.includes(q);
      });
    },
  });

  if (selected === undefined) return undefined;
  const picked = parseModelValue(selected);
  if (!picked) return picked;

  // Dynamic variant step: only models that declare variants get one.
  const modelInfo = sorted.find(
    (model) => String(model.providerID ?? "") === picked.providerID && catalogID(model) === picked.modelID,
  );
  const variants = modelInfo ? variantIDs(modelInfo) : [];
  if (variants.length > 0) {
    const keepCurrent =
      current && current.providerID === picked.providerID && current.modelID === picked.modelID && current.variant && variants.includes(current.variant)
        ? current.variant
        : "";
    const variantChoice = await context.ui.dialog.select({
      title: "Select variant",
      placeholder: "Model default",
      options: [
        { title: "Model default", value: "__default__", description: "No variant override" },
        ...variants.map((variant) => ({ title: variant, value: variant })),
      ],
      current: keepCurrent || "__default__",
    });
    if (variantChoice === undefined) return undefined;
    return { ...picked, variant: variantChoice === "__default__" ? null : variantChoice };
  }

  if (
    current &&
    picked.providerID === current.providerID &&
    picked.modelID === current.modelID &&
    (picked.variant === null || picked.variant === undefined) &&
    current.variant
  ) {
    return { ...picked, variant: current.variant };
  }
  return picked;
}
