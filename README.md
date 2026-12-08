# TinyFish for Raycast 🐟

**Give Raycast live web-agent superpowers.** Launch autonomous TinyFish cloud browsers, search and read JS-heavy pages as clean Markdown, inspect run history, and check your TinyFish wallet — all from `Cmd + Space`.

---

## Why Raycast?

Raycast is the command bar of choice for hundreds of thousands of developers, founders, and AI power users — the exact builder audience that gets immediate, daily value out of TinyFish.

Today, Raycast AI can chat with LLMs and run basic web lookups, **but it stops short the moment a task requires acting on the live web**: clicking filters on a JS-heavy directory, sorting a storefront, navigating pricing tables, or pulling structured data from a portal that has no API.

**TinyFish fills that exact gap:**
- **Zero context-switching:** Trigger real cloud browser automations straight from `Cmd + Space`, watch the live TinyFish browser viewport (complete with the TinyFish fish cursor), and paste the structured output directly into whatever app you were in (`Cmd + Shift + V`).
- **Natural ecosystem fit:** Raycast's community thrives on keyboard-first developer extensions, and TinyFish's official TypeScript SDK (`@tiny-fish/sdk`) pairs cleanly with Raycast's native streaming `Detail` UI and `LocalStorage`.
- **High-signal co-marketing:** Both Raycast and TinyFish serve builders who hate repetitive clicks and fragile glue scripts. A 1-keystroke live web agent is immediately intuitive in a 60-second muted demo.

---

## Features & Commands

| Command | Powered By | What It Does |
|---|---|---|
| **Run Web Agent** | `TinyAgent` (`client.agent.stream`) | Enter any URL + plain-English goal (or press `Cmd+1/2/3` for 1-click presets). Streams live `STARTED → STREAMING_URL → PROGRESS → COMPLETE` events, auto-opens the live cloud browser viewport, and formats results as Markdown + raw JSON with 1-keystroke Copy / Paste. |
| **Search & Read Live Web** | `TinySearch` + `TinyFetch` | Search the live web right inside Raycast, press Enter to read clean ad-free Markdown via TinyFetch, or escalate any page straight into a live Web Agent run (`Cmd+R`). |
| **Agent Run History** | Raycast `LocalStorage` | Browse every past web-agent run with status, step count, duration, and 1-keystroke Copy or Live Re-Run. |
| **TinyFish Wallet & Rates** | `TinyFish Wallet API` | Check your live TinyFish credit balance and per-meter API rates from Raycast. |

---

## How to Run It Locally

### Prerequisites
- macOS with [Raycast](https://www.raycast.com/) installed
- Node.js 20+
- A [TinyFish API key](https://agent.tinyfish.ai/api-keys) (new accounts include free credits; Student Program accounts include $35 in credits)

### 1. Clone & install
```bash
git clone https://github.com/WilliamxJiang/raycast-tinyfish.git
cd raycast-tinyfish
npm install
```

### 2. Start in Raycast Dev Mode
```bash
npm run dev
```
Raycast will automatically register the **TinyFish Web Agent** extension in your command bar.

### 3. Add your TinyFish API Key
- **Option A (Zero-config if you use TinyFish CLI):** If you've already authenticated with `tinyfish auth` (`~/.tinyfish/config.json`), the extension automatically picks up your API key with zero extra setup.
- **Option B (Raycast Preferences):** Open Raycast → search **Run Web Agent** → paste your `TINYFISH_API_KEY` when prompted (or in Raycast Settings → Extensions → TinyFish Web Agent).

### 4. Run a live web task
1. Open Raycast (`Cmd + Space`) and select **Run Web Agent**.
2. Use the default live-web preset (or press `Cmd + 1`, `Cmd + 2`, or `Cmd + 3` for other presets, or enter any URL + goal).
3. Hit `Cmd + Enter` to launch.
4. Watch live steps stream in Raycast while the **TinyFish Live Browser** opens automatically (or press `Cmd + O` anytime).
5. Once complete, press `Cmd + C` to copy formatted Markdown, `Cmd + Shift + V` to paste directly into your active app, or `Cmd + J` to toggle raw JSON.

---

## Tech Stack
- **Raycast API:** `@raycast/api` + `@raycast/utils`
- **TinyFish Official TypeScript SDK:** `@tiny-fish/sdk` (`agent.stream`, `search.query`, `fetch.getContents`, `wallet.get`)
- **Language:** TypeScript + React (JSX)

---

## Project Structure
```text
raycast-tinyfish/
├── assets/
│   └── command-icon.png         # Custom TinyFish-branded Raycast icon
├── src/
│   ├── components/
│   │   └── AgentRunView.tsx     # Live SSE streaming view + Live Browser launcher + Copy/Paste
│   ├── lib/
│   │   └── tinyfish.ts          # SDK client, API key resolution, LocalStorage history, MD formatter
│   ├── run-web-agent.tsx        # Hero command: Form + 1-click presets
│   ├── search-and-read.tsx      # TinySearch + TinyFetch clean Markdown reader
│   ├── run-history.tsx          # Past runs list with View / Copy / Re-run
│   └── wallet-status.tsx        # Live TinyFish wallet balance & API meter rates
├── package.json
└── tsconfig.json
```
