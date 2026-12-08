import { Action, ActionPanel, Detail, Icon, List, showToast, Toast, useNavigation } from "@raycast/api";
import { useState } from "react";
import { AgentRunView } from "./components/AgentRunView";
import { createTinyFishClient } from "./lib/tinyfish";

interface SearchHit {
  position: number;
  title: string;
  url: string;
  site_name: string;
  snippet: string;
  date?: string;
}

function PageReaderView({ url, title }: { url: string; title: string }) {
  const { push } = useNavigation();
  const [markdown, setMarkdown] = useState<string>(`# Fetching clean content…\n\nReading \`${url}\` via **TinyFish Fetch**…`);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [loaded, setLoaded] = useState<boolean>(false);

  if (!loaded) {
    setLoaded(true);
    void (async () => {
      try {
        const client = createTinyFishClient();
        const res = await client.fetch.getContents({
          urls: [url],
          format: "markdown",
        });
        const first = res.results?.[0];
        if (first && first.text) {
          const header = `# ${first.title || title}\n> Source: ${first.final_url || url}\n\n---\n\n`;
          setMarkdown(header + String(first.text));
        } else if (res.errors?.length) {
          setMarkdown(`# Fetch Error\n\n\`\`\`\n${res.errors[0].error}\n\`\`\``);
        } else {
          setMarkdown(`# No content extracted\n\nTry running a **TinyFish Web Agent** on this URL instead.`);
        }
      } catch (err) {
        setMarkdown(`# Error\n\n\`\`\`\n${err instanceof Error ? err.message : String(err)}\n\`\`\``);
      } finally {
        setIsLoading(false);
      }
    })();
  }

  return (
    <Detail
      isLoading={isLoading}
      navigationTitle={title}
      markdown={markdown}
      actions={
        <ActionPanel>
          <Action.CopyToClipboard title="Copy Clean Markdown" content={markdown} />
          <Action.OpenInBrowser title="Open in Browser" url={url} />
          <Action
            title="Run Web Agent on This Page"
            icon={Icon.Play}
            shortcut={{ modifiers: ["cmd"], key: "r" }}
            onAction={() =>
              push(
                <AgentRunView
                  url={url}
                  goal="Extract the key structured facts, pricing, or main list items from this page as clean JSON."
                  browserProfile="lite"
                  cursorStyle="fish"
                />
              )
            }
          />
        </ActionPanel>
      }
    />
  );
}

export default function Command() {
  const { push } = useNavigation();
  const [query, setQuery] = useState<string>("");
  const [results, setResults] = useState<SearchHit[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(false);

  async function runSearch(searchTerm: string) {
    const q = searchTerm.trim();
    if (!q) return;
    setIsLoading(true);
    try {
      const client = createTinyFishClient();
      const res = await client.search.query({ query: q });
      setResults((res.results ?? []) as SearchHit[]);
    } catch (err) {
      await showToast({
        style: Toast.Style.Failure,
        title: "TinyFish Search failed",
        message: err instanceof Error ? err.message : String(err),
      });
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <List
      isLoading={isLoading}
      searchText={query}
      onSearchTextChange={setQuery}
      searchBarPlaceholder="Search the live web with TinyFish Search (press Enter to search)…"
      actions={
        <ActionPanel>
          <Action title="Search Live Web" icon={Icon.MagnifyingGlass} onAction={() => void runSearch(query)} />
        </ActionPanel>
      }
    >
      {results.length === 0 ? (
        <List.EmptyView
          icon={Icon.MagnifyingGlass}
          title={query ? `Press Enter to search "${query}"` : "TinyFish Search + Fetch"}
          description="Type a query and press Enter to search with TinySearch, then press Enter on any result to read clean Markdown via TinyFetch."
          actions={
            <ActionPanel>
              <Action title="Search Live Web" icon={Icon.MagnifyingGlass} onAction={() => void runSearch(query)} />
            </ActionPanel>
          }
        />
      ) : (
        results.map((hit) => (
          <List.Item
            key={`${hit.position}-${hit.url}`}
            icon={Icon.Document}
            title={hit.title || hit.url}
            subtitle={hit.site_name}
            accessories={hit.date ? [{ text: hit.date }] : [{ text: `#${hit.position}` }]}
            actions={
              <ActionPanel>
                <Action
                  title="Read Clean Markdown (TinyFetch)"
                  icon={Icon.Book}
                  onAction={() => push(<PageReaderView url={hit.url} title={hit.title} />)}
                />
                <Action
                  title="Search Again"
                  icon={Icon.MagnifyingGlass}
                  shortcut={{ modifiers: ["cmd"], key: "s" }}
                  onAction={() => void runSearch(query)}
                />
                <Action.OpenInBrowser url={hit.url} />
                <Action.CopyToClipboard title="Copy URL" content={hit.url} />
              </ActionPanel>
            }
          />
        ))
      )}
    </List>
  );
}
