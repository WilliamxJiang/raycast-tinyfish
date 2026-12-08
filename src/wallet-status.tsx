import { Action, ActionPanel, Color, Icon, List, showToast, Toast } from "@raycast/api";
import { useEffect, useState } from "react";
import { createTinyFishClient } from "./lib/tinyfish";

interface Meter {
  label: string;
  unit_amount: string;
  currency: string;
  per: string;
}

interface WalletData {
  available_balance: string;
  currency: string;
  as_of: string;
  rates?: {
    meters?: Meter[];
  };
}

export default function Command() {
  const [wallet, setWallet] = useState<WalletData | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);

  async function fetchWallet() {
    setIsLoading(true);
    try {
      const client = createTinyFishClient();
      const data = (await client.wallet.get()) as unknown as WalletData;
      setWallet(data);
    } catch (err) {
      await showToast({
        style: Toast.Style.Failure,
        title: "Failed to fetch TinyFish wallet",
        message: err instanceof Error ? err.message : String(err),
      });
    } finally {
      setIsLoading(false);
    }
  }

  useEffect(() => {
    void fetchWallet();
  }, []);

  return (
    <List isLoading={isLoading} navigationTitle="TinyFish Wallet & API Rates">
      {wallet && (
        <>
          <List.Section title="Balance">
            <List.Item
              icon={{ source: Icon.BankNote, tintColor: Color.Orange }}
              title={`$${wallet.available_balance} ${wallet.currency}`}
              subtitle="Available TinyFish Credits"
              accessories={[{ text: `Updated ${new Date(wallet.as_of).toLocaleTimeString()}` }]}
              actions={
                <ActionPanel>
                  <Action title="Refresh Balance" icon={Icon.ArrowClockwise} onAction={() => void fetchWallet()} />
                  <Action.OpenInBrowser title="Open TinyFish Dashboard" url="https://agent.tinyfish.ai" />
                </ActionPanel>
              }
            />
          </List.Section>
          <List.Section title="API Meter Rates">
            {(wallet.rates?.meters ?? []).map((m) => (
              <List.Item
                key={m.label}
                icon={Icon.Gauge}
                title={m.label}
                accessories={[{ text: `$${m.unit_amount} / ${m.per}` }]}
              />
            ))}
          </List.Section>
        </>
      )}
    </List>
  );
}
