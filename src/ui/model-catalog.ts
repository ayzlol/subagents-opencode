export type ModelOption = { providerID: string; modelID: string; name: string; label: string };

type AnyRecord = Record<string, unknown>;

function asRecord(value: unknown): AnyRecord | undefined {
  return typeof value === "object" && value !== null && !Array.isArray(value) ? (value as AnyRecord) : undefined;
}

function providerList(data: unknown): unknown[] {
  if (Array.isArray(data)) return data;
  const record = asRecord(data);
  if (!record) return [];
  if (Array.isArray(record.providers)) return record.providers;
  if (Array.isArray(record.provider)) return record.provider;
  return [];
}

function modelEntries(models: unknown): Array<{ id: string; name: string }> {
  if (Array.isArray(models)) {
    return models.flatMap((entry) => {
      if (typeof entry === "string" && entry.trim()) return [{ id: entry.trim(), name: entry.trim() }];
      const rec = asRecord(entry);
      const id = typeof rec?.id === "string" ? rec.id.trim() : "";
      if (!id) return [];
      const name = typeof rec?.name === "string" && rec.name.trim() ? rec.name.trim() : id;
      return [{ id, name }];
    });
  }
  const record = asRecord(models);
  if (!record) return [];
  return Object.entries(record).map(([id, value]) => {
    const name = asRecord(value)?.name;
    return { id, name: typeof name === "string" && name.trim() ? name.trim() : id };
  });
}

/**
 * Flattens the provider/model data exposed by the V1 TUI (`api.state.provider`)
 * into a sorted, de-duplicated list of pickable models. Tolerates the shapes
 * seen across OpenCode versions: an array of providers or a `{ providers }`
 * wrapper, with `models` as a record, an array of objects, or an array of ids.
 */
export function collectModelOptions(providerData: unknown): ModelOption[] {
  const options: ModelOption[] = [];
  const seen = new Set<string>();
  for (const item of providerList(providerData)) {
    const provider = asRecord(item);
    if (!provider || typeof provider.id !== "string" || !provider.id.trim()) continue;
    const providerID = provider.id.trim();
    for (const model of modelEntries(provider.models)) {
      const label = `${providerID}/${model.id}`;
      if (seen.has(label)) continue;
      seen.add(label);
      options.push({ providerID, modelID: model.id, name: model.name, label });
    }
  }
  return options.sort((a, b) => a.label.localeCompare(b.label));
}
