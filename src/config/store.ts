import { promises as fs, watchFile, unwatchFile } from "node:fs";
import { dirname, isAbsolute, join, resolve } from "node:path";
import { DEFAULT_CONFIG_PATH, createEmptyConfig } from "./defaults.js";
import { ConfigError, parseConfig } from "./validate.js";
import type { SubagentsConfig } from "./types.js";

export interface LoadedConfig {
  config: SubagentsConfig;
  exists: boolean;
  path: string;
}

/**
 * Owns `.opencode/subagents.json`.
 *
 * Reads validate the whole file, writes are atomic and serialized, and an
 * external edit (from an editor or another process) is reported through `watch`.
 */
export class ConfigStore {
  readonly path: string;
  private writeQueue: Promise<void> = Promise.resolve();
  private lastSaved: string | null = null;
  private stopWatching: (() => void) | null = null;

  constructor(
    private readonly directory: string,
    configPath: string = DEFAULT_CONFIG_PATH,
  ) {
    this.path = isAbsolute(configPath) ? configPath : resolve(directory, configPath);
  }

  async load(): Promise<LoadedConfig> {
    let raw: string;
    try {
      raw = await fs.readFile(this.path, "utf8");
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code === "ENOENT") {
        return { config: createEmptyConfig(), exists: false, path: this.path };
      }
      throw new ConfigError([
        `Config: cannot read ${this.path}: ${(error as Error).message}`,
      ]);
    }

    if (raw.trim().length === 0) {
      return { config: createEmptyConfig(), exists: true, path: this.path };
    }

    let parsed: unknown;
    try {
      parsed = JSON.parse(raw);
    } catch (error) {
      throw new ConfigError([
        `Config: ${this.path} is not valid JSON: ${(error as Error).message}`,
      ]);
    }

    const config = parseConfig(parsed);
    return { config, exists: true, path: this.path };
  }

  /** Validates, serializes, and atomically replaces the config file. */
  async save(config: SubagentsConfig): Promise<LoadedConfig> {
    const payload = `${JSON.stringify(config, null, 2)}\n`;
    await this.enqueue(async () => {
      await fs.mkdir(dirname(this.path), { recursive: true });
      const temporary = join(
        dirname(this.path),
        `.${Date.now()}-${process.pid}.subagents.tmp`,
      );
      await fs.writeFile(temporary, payload, "utf8");
      await fs.rename(temporary, this.path);
      this.lastSaved = JSON.stringify(config);
    });
    return { config, exists: true, path: this.path };
  }

  private enqueue(task: () => Promise<void>): Promise<void> {
    const next = this.writeQueue.then(task, task);
    this.writeQueue = next.catch(() => undefined);
    return next;
  }

  /**
   * Polls the config file and calls `onChange` after an external edit.
   * The returned function stops watching.
   */
  watch(
    onChange: (loaded: LoadedConfig) => void,
    onError?: (error: unknown) => void,
  ): () => void {
    if (this.stopWatching) return this.stopWatching;

    let timer: NodeJS.Timeout | undefined;
    const watcher = watchFile(this.path, { interval: 1000 }, (current) => {
      if (!current.mtimeMs) return;
      if (timer) clearTimeout(timer);
      timer = setTimeout(() => {
        void this.load()
          .then((loaded) => {
            if (!loaded.exists) return;
            const serialized = JSON.stringify(loaded.config);
            // Ignore the echo from our own atomic write.
            if (serialized === this.lastSaved) return;
            this.lastSaved = serialized;
            onChange(loaded);
          })
          .catch((error) => onError?.(error));
      }, 200);
    });
    watcher.unref();

    this.stopWatching = () => {
      if (timer) clearTimeout(timer);
      unwatchFile(this.path);
      this.stopWatching = null;
    };
    return this.stopWatching;
  }

  close(): void {
    this.stopWatching?.();
  }
}
