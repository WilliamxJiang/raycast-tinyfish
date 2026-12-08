import { Action, ActionPanel, Color, Detail, Icon, open, showToast, Toast } from "@raycast/api";
import { useEffect, useRef, useState } from "react";
import { createTinyFishClient, formatResultMarkdown, RunRecord, saveRunRecord } from "../lib/tinyfish";

export interface AgentRunProps {
  url: string;
  goal: string;
  browserProfile: "lite" | "stealth";
  cursorStyle: "fish" | "standard" | "green-pointer";
  autoOpenLiveBrowser?: boolean;
}

type RunStatus = "CONNECTING" | "RUNNING" | "COMPLETED" | "FAILED" | "CANCELLED";

export function AgentRunView({
  url,
  goal,
  browserProfile,
  cursorStyle,
  autoOpenLiveBrowser = false,
}: AgentRunProps) {
  const [status, setStatus] = useState<RunStatus>("CONNECTING");
  const [runId, setRunId] = useState<string | undefined>();
  const [streamingUrl, setStreamingUrl] = useState<string | undefined>();
  const [steps, setSteps] = useState<string[]>([]);
  const [result, setResult] = useState<Record<string, unknown> | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | undefined>();
  const [elapsedSec, setElapsedSec] = useState<number>(0);
  const [showRawJson, setShowRawJson] = useState<boolean>(false);

  const startedAtRef = useRef<number>(Date.now());
  const openedBrowserRef = useRef<boolean>(false);

  useEffect(() => {
    if (status === "COMPLETED" || status === "FAILED" || status === "CANCELLED") return;
    const timer = setInterval(() => {
      setElapsedSec(Math.floor((Date.now() - startedAtRef.current) / 1000));
    }, 1000);
    return () => clearInterval(timer);
  }, [status]);

  useEffect(() => {
    let active = true;
    const collectedSteps: string[] = [];
    let currentRunId: string | undefined;
    let currentStreamUrl: string | undefined;

    async function execute() {
      const toast = await showToast({
        style: Toast.Style.Animated,
        title: "Launching TinyFish Web Agent…",
        message: url,
      });

      try {
        const client = createTinyFishClient();
        const stream = await client.agent.stream({
          url,
          goal,
          browser_profile: browserProfile,
          agent_config: {
            cursor_style: cursorStyle,
          },
        });

        for await (const event of stream) {
          if (!active) {
            await stream.close();
            return;
          }

          if (event.type === "STARTED") {
            currentRunId = event.run_id;
            setRunId(event.run_id);
            setStatus("RUNNING");
            toast.title = "TinyFish Agent Running";
            toast.message = "Connected to live cloud browser";
          } else if (event.type === "STREAMING_URL") {
            currentStreamUrl = event.streaming_url;
            setStreamingUrl(event.streaming_url);
            toast.title = "Live Browser Ready";
            toast.message = "Press Cmd+O to watch live";
            if (autoOpenLiveBrowser && !openedBrowserRef.current) {
              openedBrowserRef.current = true;
              void open(event.streaming_url);
            }
          } else if (event.type === "PROGRESS") {
            const stepText = event.purpose;
            collectedSteps.push(stepText);
            setSteps([...collectedSteps]);
            toast.title = `Step ${collectedSteps.length}`;
            toast.message = stepText.slice(0, 80);
          } else if (event.type === "COMPLETE") {
            const finalStatus = event.status === "COMPLETED" ? "COMPLETED" : event.status === "CANCELLED" ? "CANCELLED" : "FAILED";
            const durationSec = Math.max(1, Math.round((Date.now() - startedAtRef.current) / 1000));
            setElapsedSec(durationSec);
            setStatus(finalStatus);
            setResult(event.result ?? null);

            const errText = event.error ? (event.error.message ?? JSON.stringify(event.error)) : undefined;
            if (errText) setErrorMsg(errText);

            toast.style = finalStatus === "COMPLETED" ? Toast.Style.Success : Toast.Style.Failure;
            toast.title = finalStatus === "COMPLETED" ? `Done in ${durationSec}s` : `Run ${finalStatus}`;
            toast.message = finalStatus === "COMPLETED" ? `${collectedSteps.length} steps executed` : errText ?? "See details";

            const record: RunRecord = {
              id: currentRunId ?? `${Date.now()}`,
              runId: currentRunId,
              url,
              goal,
              browserProfile,
              cursorStyle,
              status: finalStatus,
              streamingUrl: currentStreamUrl,
              steps: collectedSteps,
              result: event.result ?? null,
              error: errText,
              durationSec,
              createdAt: new Date().toISOString(),
            };
            await saveRunRecord(record);
          }
        }
      } catch (err) {
        if (!active) return;
        const msg = err instanceof Error ? err.message : String(err);
        setStatus("FAILED");
        setErrorMsg(msg);
        toast.style = Toast.Style.Failure;
        toast.title = "TinyFish Run Failed";
        toast.message = msg;
      }
    }

    void execute();
    return () => {
      active = false;
    };
  }, [url, goal, browserProfile, cursorStyle, autoOpenLiveBrowser]);

  const formattedMd = formatResultMarkdown(result);
  const rawJson = result ? JSON.stringify(result, null, 2) : "";

  const statusTagColor =
    status === "COMPLETED"
      ? Color.Green
      : status === "FAILED" || status === "CANCELLED"
        ? Color.Red
        : Color.Orange;

  const markdownParts: string[] = [];

  if (status === "CONNECTING" || status === "RUNNING") {
    markdownParts.push(`# 🐟 TinyFish Agent is browsing live…`);
    markdownParts.push(`> **Goal:** ${goal}`);
    if (streamingUrl) {
      markdownParts.push(`\n**Live Browser Stream:** Press \`Cmd+O\` or [Watch Live Browser](${streamingUrl})\n`);
    }
    markdownParts.push(`## Live Activity (${steps.length} steps · ${elapsedSec}s)`);
    if (steps.length === 0) {
      markdownParts.push(`- Booting cloud browser and navigating to \`${url}\`…`);
    } else {
      steps.forEach((s, i) => {
        markdownParts.push(`${i + 1}. ${s}`);
      });
    }
  } else if (status === "COMPLETED") {
    markdownParts.push(`# ✅ Live Web Result`);
    if (showRawJson) {
      markdownParts.push("```json\n" + rawJson + "\n```");
    } else {
      markdownParts.push(formattedMd);
    }
    if (steps.length > 0) {
      markdownParts.push(`\n---\n### Execution Trace (${steps.length} steps in ${elapsedSec}s)`);
      steps.forEach((s, i) => {
        markdownParts.push(`${i + 1}. ${s}`);
      });
    }
  } else {
    markdownParts.push(`# ❌ Run ${status}`);
    if (errorMsg) {
      markdownParts.push(`\`\`\`\n${errorMsg}\n\`\`\``);
    }
    if (steps.length > 0) {
      markdownParts.push(`### Steps Before Stopping`);
      steps.forEach((s, i) => markdownParts.push(`${i + 1}. ${s}`));
    }
  }

  return (
    <Detail
      isLoading={status === "CONNECTING" || status === "RUNNING"}
      markdown={markdownParts.join("\n\n")}
      metadata={
        <Detail.Metadata>
          <Detail.Metadata.TagList title="Status">
            <Detail.Metadata.TagList.Item text={status} color={statusTagColor} />
          </Detail.Metadata.TagList>
          <Detail.Metadata.Label title="Elapsed" text={`${elapsedSec}s`} icon={Icon.Clock} />
          <Detail.Metadata.Label title="Steps" text={String(steps.length)} icon={Icon.List} />
          <Detail.Metadata.Label title="Profile" text={`${browserProfile} · ${cursorStyle} cursor`} icon={Icon.Globe} />
          <Detail.Metadata.Link title="Target URL" target={url} text={url.replace(/^https?:\/\//, "")} />
          {streamingUrl && (
            <Detail.Metadata.Link title="Live Browser" target={streamingUrl} text="Open Live Stream ↗" />
          )}
          {runId && <Detail.Metadata.Label title="Run ID" text={runId} />}
        </Detail.Metadata>
      }
      actions={
        <ActionPanel>
          {streamingUrl && (
            <Action.OpenInBrowser
              title="Open Live Browser Stream"
              url={streamingUrl}
              icon={Icon.Eye}
              shortcut={{ modifiers: ["cmd"], key: "o" }}
            />
          )}
          {status === "COMPLETED" && (
            <>
              <Action.CopyToClipboard
                title="Copy Formatted Result"
                content={formattedMd}
                shortcut={{ modifiers: ["cmd"], key: "c" }}
              />
              <Action.Paste
                title="Paste Result into Active App"
                content={formattedMd}
                shortcut={{ modifiers: ["cmd", "shift"], key: "v" }}
              />
              <Action.CopyToClipboard
                title="Copy Raw JSON"
                content={rawJson}
                shortcut={{ modifiers: ["cmd", "shift"], key: "j" }}
              />
              <Action
                title={showRawJson ? "Show Formatted Markdown" : "Show Raw JSON"}
                icon={Icon.Code}
                onAction={() => setShowRawJson((v) => !v)}
                shortcut={{ modifiers: ["cmd"], key: "j" }}
              />
            </>
          )}
          <Action.OpenInBrowser title="Open Target URL" url={url} icon={Icon.Globe} />
        </ActionPanel>
      }
    />
  );
}
