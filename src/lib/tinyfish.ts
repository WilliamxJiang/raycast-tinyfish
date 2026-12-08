import { getPreferenceValues, LocalStorage } from "@raycast/api";
import { TinyFish } from "@tiny-fish/sdk";
import * as fs from "fs";
import * as os from "os";
import * as path from "path";

export interface Preferences {
  apiKey?: string;
}

export interface RunRecord {
  id: string;
  runId?: string;
  url: string;
  goal: string;
  browserProfile: "lite" | "stealth";
  cursorStyle: "fish" | "standard" | "green-pointer";
  status: "COMPLETED" | "FAILED" | "CANCELLED";
  streamingUrl?: string;
  steps: string[];
  result?: Record<string, unknown> | null;
  error?: string;
  durationSec: number;
  createdAt: string;
}

const HISTORY_KEY = "tinyfish_run_history_v1";
const MAX_HISTORY = 30;

export function resolveApiKey(): string | undefined {
  const prefs = getPreferenceValues<Preferences>();
  if (prefs.apiKey && prefs.apiKey.trim().length > 0) {
    return prefs.apiKey.trim();
  }
  if (process.env.TINYFISH_API_KEY && process.env.TINYFISH_API_KEY.trim().length > 0) {
    return process.env.TINYFISH_API_KEY.trim();
  }
  try {
    const configPath = path.join(os.homedir(), ".tinyfish", "config.json");
    if (fs.existsSync(configPath)) {
      const parsed = JSON.parse(fs.readFileSync(configPath, "utf-8")) as { api_key?: string };
      if (parsed.api_key && parsed.api_key.trim().length > 0) {
        return parsed.api_key.trim();
      }
    }
  } catch {
    // Ignore unreadable CLI config
  }
  return undefined;
}

export function createTinyFishClient(): TinyFish {
  const apiKey = resolveApiKey();
  if (!apiKey) {
    throw new Error(
      "No TinyFish API key found. Add it in Raycast Extension Preferences or run `tinyfish auth` in your terminal."
    );
  }
  return new TinyFish({ apiKey });
}

export async function getRunHistory(): Promise<RunRecord[]> {
  const raw = await LocalStorage.getItem<string>(HISTORY_KEY);
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as RunRecord[]) : [];
  } catch {
    return [];
  }
}

export async function saveRunRecord(record: RunRecord): Promise<void> {
  const existing = await getRunHistory();
  const updated = [record, ...existing.filter((r) => r.id !== record.id)].slice(0, MAX_HISTORY);
  await LocalStorage.setItem(HISTORY_KEY, JSON.stringify(updated));
}

export async function clearRunHistory(): Promise<void> {
  await LocalStorage.removeItem(HISTORY_KEY);
}

export function normalizeUrl(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return "";
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  return `https://${trimmed}`;
}

export function formatResultMarkdown(result: Record<string, unknown> | null | undefined): string {
  if (!result || Object.keys(result).length === 0) {
    return "_No structured result returned._";
  }

  const lines: string[] = [];
  for (const [key, value] of Object.entries(result)) {
    const label = key
      .replace(/_/g, " ")
      .replace(/\b\w/g, (c) => c.toUpperCase());

    if (Array.isArray(value)) {
      lines.push(`### ${label} (${value.length})`);
      for (const item of value) {
        if (item && typeof item === "object") {
          const entries = Object.entries(item as Record<string, unknown>)
            .filter(([, v]) => v !== null && v !== undefined && v !== "")
            .map(([k, v]) => `**${k}:** ${typeof v === "object" ? JSON.stringify(v) : String(v)}`);
          lines.push(`- ${entries.join(" · ")}`);
        } else {
          lines.push(`- ${String(item)}`);
        }
      }
      lines.push("");
    } else if (value && typeof value === "object") {
      lines.push(`### ${label}`);
      lines.push("```json");
      lines.push(JSON.stringify(value, null, 2));
      lines.push("```");
      lines.push("");
    } else if (value !== null && value !== undefined) {
      lines.push(`- **${label}:** ${String(value)}`);
    }
  }

  return lines.join("\n").trim();
}
