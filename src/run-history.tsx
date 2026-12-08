import { Action, ActionPanel, Color, Detail, Icon, List, showToast, Toast, useNavigation } from "@raycast/api";
import { useEffect, useState } from "react";
import { AgentRunView } from "./components/AgentRunView";
import { clearRunHistory, formatResultMarkdown, getRunHistory, RunRecord } from "./lib/tinyfish";

function HistoryDetailView({ record }: { record: RunRecord }) {
  const { push } = useNavigation();
  const formattedMd = formatResultMarkdown(record.result);
  const rawJson = record.result ? JSON.stringify(record.result, null, 2) : "";

  const md = [
    `# ${record.status === "COMPLETED" ? "✅" : "❌"} ${record.url}`,
    `> **Goal:** ${record.goal}`,
    record.status === "COMPLETED" ? formattedMd : `\`\`\`\n${record.error ?? "Run failed"}\n\`\`\``,
    record.steps.length > 0
      ? `---\n### Execution Trace (${record.steps.length} steps in ${record.durationSec}s)\n` +
        record.steps.map((s, i) => `${i + 1}. ${s}`).join("\n")
      : "",
  ]
    .filter(Boolean)
    .join("\n\n");

  return (
    <Detail
      markdown={md}
      metadata={
        <Detail.Metadata>
          <Detail.Metadata.TagList title="Status">
            <Detail.Metadata.TagList.Item
              text={record.status}
              color={record.status === "COMPLETED" ? Color.Green : Color.Red}
            />
          </Detail.Metadata.TagList>
          <Detail.Metadata.Label title="Duration" text={`${record.durationSec}s`} />
          <Detail.Metadata.Label title="Steps" text={String(record.steps.length)} />
          <Detail.Metadata.Label title="Date" text={new Date(record.createdAt).toLocaleString()} />
          <Detail.Metadata.Link title="Target URL" target={record.url} text={record.url.replace(/^https?:\/\//, "")} />
          {record.streamingUrl && (
            <Detail.Metadata.Link title="Browser Stream" target={record.streamingUrl} text="Open Stream ↗" />
          )}
        </Detail.Metadata>
      }
      actions={
        <ActionPanel>
          <Action.CopyToClipboard title="Copy Formatted Result" content={formattedMd} />
          {rawJson && <Action.CopyToClipboard title="Copy Raw JSON" content={rawJson} />}
          <Action
            title="Re-Run This Goal Live"
            icon={Icon.ArrowClockwise}
            onAction={() =>
              push(
                <AgentRunView
                  url={record.url}
                  goal={record.goal}
                  browserProfile={record.browserProfile}
                  cursorStyle={record.cursorStyle}
                />
              )
            }
          />
          <Action.OpenInBrowser title="Open Target URL" url={record.url} />
        </ActionPanel>
      }
    />
  );
}

export default function Command() {
  const { push } = useNavigation();
  const [records, setRecords] = useState<RunRecord[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);

  async function load() {
    setIsLoading(true);
    const items = await getRunHistory();
    setRecords(items);
    setIsLoading(false);
  }

  useEffect(() => {
    void load();
  }, []);

  async function handleClear() {
    await clearRunHistory();
    setRecords([]);
    await showToast({ style: Toast.Style.Success, title: "Cleared run history" });
  }

  return (
    <List isLoading={isLoading} searchBarPlaceholder="Filter past TinyFish web-agent runs…">
      {records.length === 0 ? (
        <List.EmptyView
          icon={Icon.Clock}
          title="No TinyFish runs yet"
          description="Run your first live browser task with 'Run Web Agent' and it will appear here automatically."
        />
      ) : (
        records.map((rec) => (
          <List.Item
            key={rec.id}
            icon={{
              source: rec.status === "COMPLETED" ? Icon.CheckCircle : Icon.XMarkCircle,
              tintColor: rec.status === "COMPLETED" ? Color.Green : Color.Red,
            }}
            title={rec.goal}
            subtitle={rec.url.replace(/^https?:\/\//, "")}
            accessories={[
              { text: `${rec.steps.length} steps · ${rec.durationSec}s` },
              { date: new Date(rec.createdAt) },
            ]}
            actions={
              <ActionPanel>
                <Action
                  title="View Result"
                  icon={Icon.Eye}
                  onAction={() => push(<HistoryDetailView record={rec} />)}
                />
                <Action
                  title="Re-Run Live"
                  icon={Icon.ArrowClockwise}
                  onAction={() =>
                    push(
                      <AgentRunView
                        url={rec.url}
                        goal={rec.goal}
                        browserProfile={rec.browserProfile}
                        cursorStyle={rec.cursorStyle}
                      />
                    )
                  }
                />
                <Action.CopyToClipboard
                  title="Copy Formatted Result"
                  content={formatResultMarkdown(rec.result)}
                />
                <Action
                  title="Clear History"
                  icon={Icon.Trash}
                  style={Action.Style.Destructive}
                  onAction={() => void handleClear()}
                />
              </ActionPanel>
            }
          />
        ))
      )}
    </List>
  );
}
