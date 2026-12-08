/// <reference types="@raycast/api">

/* 🚧 🚧 🚧
 * This file is auto-generated from the extension's manifest.
 * Do not modify manually. Instead, update the `package.json` file.
 * 🚧 🚧 🚧 */

/* eslint-disable @typescript-eslint/ban-types */

type ExtensionPreferences = {
  /** TinyFish API Key - Your TinyFish API key from https://agent.tinyfish.ai/api-keys (also falls back to ~/.tinyfish/config.json if left blank). */
  "apiKey"?: string
}

/** Preferences accessible in all the extension's commands */
declare type Preferences = ExtensionPreferences

declare namespace Preferences {
  /** Preferences accessible in the `run-web-agent` command */
  export type RunWebAgent = ExtensionPreferences & {}
  /** Preferences accessible in the `search-and-read` command */
  export type SearchAndRead = ExtensionPreferences & {}
  /** Preferences accessible in the `run-history` command */
  export type RunHistory = ExtensionPreferences & {}
  /** Preferences accessible in the `wallet-status` command */
  export type WalletStatus = ExtensionPreferences & {}
}

declare namespace Arguments {
  /** Arguments passed to the `run-web-agent` command */
  export type RunWebAgent = {}
  /** Arguments passed to the `search-and-read` command */
  export type SearchAndRead = {}
  /** Arguments passed to the `run-history` command */
  export type RunHistory = {}
  /** Arguments passed to the `wallet-status` command */
  export type WalletStatus = {}
}

