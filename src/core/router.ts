import type {
  ModelRef,
  RouteCandidate,
  RouteSuggestion,
  SubagentConfig,
  SubagentsConfig,
} from "../config/types.js";

interface GenerateTextContext {
  experimental: {
    generate: {
      text: (input: {
        model: { providerID: string; id: string; variant?: string };
        prompt: string;
      }) => Promise<{ text: string }>;
    };
  };
}

function tokenize(value: string): string[] {
  return value
    .toLowerCase()
    .split(/[^a-z0-9]+/g)
    .map((token) => token.trim())
    .filter((token) => token.length > 1);
}

function includesRole(task: string, role: string): boolean {
  const normalizedTask = task.toLowerCase();
  if (role === "code-review") {
    return (
      normalizedTask.includes("code-review") ||
      normalizedTask.includes("code review") ||
      normalizedTask.includes("review")
    );
  }
  const spaced = role.replace(/-/g, " ");
  return normalizedTask.includes(role.toLowerCase()) || normalizedTask.includes(spaced);
}

function toSdkModel(model: ModelRef): { providerID: string; id: string; variant?: string } {
  return {
    providerID: model.providerID,
    id: model.modelID,
    ...(model.variant ? { variant: model.variant } : {}),
  };
}

export function resolveAgent(config: SubagentsConfig, idOrName: string): SubagentConfig | undefined {
  const needle = idOrName.trim().toLowerCase();
  if (!needle) return undefined;
  return config.agents.find(
    (agent) => agent.id.toLowerCase() === needle || agent.name.toLowerCase() === needle,
  );
}

export function suggestRoute(config: SubagentsConfig, task: string): RouteSuggestion {
  const taskTokens = tokenize(task);
  const taskLower = task.toLowerCase();

  const candidates: RouteCandidate[] = config.agents
    .filter((agent) => agent.enabled)
    .map((agent) => {
      let score = 0;
      const reasons: string[] = [];

      if (includesRole(taskLower, agent.role)) {
        score += 3;
        reasons.push(`role match: ${agent.role}`);
      }

      const keywordHits = agent.keywords.filter((keyword) => {
        const normalized = keyword.trim().toLowerCase();
        return normalized.length > 0 && taskLower.includes(normalized);
      });
      if (keywordHits.length > 0) {
        score += keywordHits.length * 2;
        reasons.push(`keyword hits: ${keywordHits.join(", ")}`);
      }

      const haystack = new Set(tokenize(`${agent.name} ${agent.description}`));
      const overlap = taskTokens.filter((token) => haystack.has(token));
      if (overlap.length > 0) {
        score += overlap.length;
        reasons.push(`text overlap: ${overlap.slice(0, 6).join(", ")}`);
      }

      return { id: agent.id, name: agent.name, score, reasons };
    })
    .sort((a, b) => {
      if (b.score !== a.score) return b.score - a.score;
      return config.agents.findIndex((agent) => agent.id === a.id)
        - config.agents.findIndex((agent) => agent.id === b.id);
    });

  const top = candidates[0];
  return {
    suggested: top && top.score > 0 ? top.id : null,
    candidates,
    source: "heuristic",
  };
}

function parseAgentID(text: string): string | null {
  const match = text.match(/\{[\s\S]*?\}/);
  if (!match) return null;
  try {
    const parsed = JSON.parse(match[0]) as unknown;
    if (typeof parsed !== "object" || parsed === null) return null;
    const agent = (parsed as Record<string, unknown>).agent;
    return typeof agent === "string" && agent.trim().length > 0 ? agent.trim() : null;
  } catch {
    return null;
  }
}

export async function suggestRouteWithOptionalLLM(
  ctx: GenerateTextContext,
  config: SubagentsConfig,
  task: string,
): Promise<RouteSuggestion> {
  const heuristic = suggestRoute(config, task);
  const routerModel = config.routing.routerModel;
  if (!routerModel) return heuristic;

  const top = heuristic.candidates[0];
  const second = heuristic.candidates[1];
  if (!top || !second) return heuristic;
  if (top.score - second.score > 1) return heuristic;

  try {
    const choices = config.agents
      .filter((agent) => agent.enabled)
      .map((agent) => `- ${agent.id}: ${agent.name} (${agent.role}) - ${agent.description}`)
      .join("\n");
    const prompt = [
      "Pick the best subagent for this task.",
      "Reply with JSON only: {\"agent\":\"<id>\"}",
      "",
      `Task: ${task}`,
      "",
      "Agents:",
      choices,
    ].join("\n");

    const result = await ctx.experimental.generate.text({
      model: toSdkModel(routerModel),
      prompt,
    });
    const agentID = parseAgentID(result.text);
    if (!agentID) return heuristic;

    const selected = config.agents.find(
      (agent) => agent.enabled && (agent.id === agentID || agent.id.toLowerCase() === agentID.toLowerCase()),
    );
    if (!selected) return heuristic;

    return {
      ...heuristic,
      suggested: selected.id,
      source: "llm",
    };
  } catch {
    return heuristic;
  }
}
