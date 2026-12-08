import { Action, ActionPanel, Form, Icon, showToast, Toast, useNavigation } from "@raycast/api";
import { useState } from "react";
import { AgentRunView } from "./components/AgentRunView";
import { normalizeUrl } from "./lib/tinyfish";

interface Preset {
  title: string;
  url: string;
  goal: string;
  profile: "lite" | "stealth";
}

const PRESETS: Preset[] = [
  {
    title: "Live Pricing Audit (Vercel)",
    url: "https://vercel.com/pricing",
    goal: "Extract all pricing tiers (plan name, monthly price, and top 3 key limits/features per tier). Return clean structured JSON with a 'plans' array.",
    profile: "lite",
  },
  {
    title: "YC Live Directory Filter (No API)",
    url: "https://www.ycombinator.com/companies",
    goal: "Click the 'AI' or search for 'agent' companies, then extract the first 5 listed companies with name, batch, location, and one-line description. Return JSON with a 'companies' array.",
    profile: "lite",
  },
  {
    title: "Live Store Sort & Extract (ScrapeMe)",
    url: "https://scrapeme.live/shop",
    goal: "Select 'Sort by price: low to high' in the sort dropdown at the top of the page. Once sorted, immediately extract the first 5 products with name, price, and product URL. Do not click into individual product pages. Return JSON with a 'products' array.",
    profile: "lite",
  },
];

export default function Command() {
  const { push } = useNavigation();
  const [url, setUrl] = useState<string>(PRESETS[2].url);
  const [goal, setGoal] = useState<string>(PRESETS[2].goal);
  const [browserProfile, setBrowserProfile] = useState<"lite" | "stealth">("lite");
  const [cursorStyle, setCursorStyle] = useState<"fish" | "standard" | "green-pointer">("fish");
  const [autoOpenLiveBrowser, setAutoOpenLiveBrowser] = useState<boolean>(true);

  function applyPreset(preset: Preset) {
    setUrl(preset.url);
    setGoal(preset.goal);
    setBrowserProfile(preset.profile);
    void showToast({ style: Toast.Style.Success, title: `Loaded preset: ${preset.title}` });
  }

  function handleSubmit() {
    const cleanUrl = normalizeUrl(url);
    const cleanGoal = goal.trim();

    if (!cleanUrl) {
      void showToast({ style: Toast.Style.Failure, title: "Target URL is required" });
      return;
    }
    if (!cleanGoal) {
      void showToast({ style: Toast.Style.Failure, title: "Please describe the agent's goal" });
      return;
    }

    push(
      <AgentRunView
        url={cleanUrl}
        goal={cleanGoal}
        browserProfile={browserProfile}
        cursorStyle={cursorStyle}
        autoOpenLiveBrowser={autoOpenLiveBrowser}
      />
    );
  }

  return (
    <Form
      navigationTitle="TinyFish — Run Live Web Agent"
      actions={
        <ActionPanel>
          <Action.SubmitForm title="Run Web Agent" icon={Icon.Play} onSubmit={handleSubmit} />
          <ActionPanel.Section title="1-Click Demo Presets">
            <Action
              title={`Preset 1: ${PRESETS[0].title}`}
              icon={Icon.Stars}
              shortcut={{ modifiers: ["cmd"], key: "1" }}
              onAction={() => applyPreset(PRESETS[0])}
            />
            <Action
              title={`Preset 2: ${PRESETS[1].title}`}
              icon={Icon.Building}
              shortcut={{ modifiers: ["cmd"], key: "2" }}
              onAction={() => applyPreset(PRESETS[1])}
            />
            <Action
              title={`Preset 3: ${PRESETS[2].title}`}
              icon={Icon.Cart}
              shortcut={{ modifiers: ["cmd"], key: "3" }}
              onAction={() => applyPreset(PRESETS[2])}
            />
          </ActionPanel.Section>
        </ActionPanel>
      }
    >
      <Form.TextField
        id="url"
        title="Target URL"
        placeholder="https://example.com"
        value={url}
        onChange={setUrl}
      />
      <Form.TextArea
        id="goal"
        title="Goal"
        placeholder="Describe what the browser agent should click, filter, and extract..."
        value={goal}
        onChange={setGoal}
      />
      <Form.Separator />
      <Form.Dropdown
        id="browserProfile"
        title="Browser Profile"
        value={browserProfile}
        onChange={(v) => setBrowserProfile(v as "lite" | "stealth")}
      >
        <Form.Dropdown.Item value="lite" title="Lite (Fast Standard Browser)" icon={Icon.Bolt} />
        <Form.Dropdown.Item value="stealth" title="Stealth (Anti-Bot Protection)" icon={Icon.Shield} />
      </Form.Dropdown>
      <Form.Dropdown
        id="cursorStyle"
        title="Cursor Style"
        value={cursorStyle}
        onChange={(v) => setCursorStyle(v as "fish" | "standard" | "green-pointer")}
      >
        <Form.Dropdown.Item value="fish" title="TinyFish Cursor 🐟" />
        <Form.Dropdown.Item value="standard" title="Standard Pointer" />
        <Form.Dropdown.Item value="green-pointer" title="Green Pointer" />
      </Form.Dropdown>
      <Form.Checkbox
        id="autoOpenLiveBrowser"
        label="Auto-open live browser viewport when ready"
        value={autoOpenLiveBrowser}
        onChange={setAutoOpenLiveBrowser}
      />
      <Form.Description text="Tip: Press Cmd+1, Cmd+2, or Cmd+3 to load ready-to-run live web presets." />
    </Form>
  );
}
