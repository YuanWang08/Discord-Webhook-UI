import { createApp, reactive, watch } from "vue";
import App from "./App.vue";
import "./registerServiceWorker";
import router from "./router";
import store from "./store";
import "./tailwind.css";

interface AppConfig {
  webhook?: {
    url?: string;
    username?: string;
    avatar?: string;
  };
  ui?: Record<string, unknown>;
}

interface SettingsState {
  discordWebhookUrl: string;
  discordWebhookUsername: string;
  discordWebhookAvatar: string;
}

const STORAGE_KEY = "dc-webhook-ui:settings";

async function loadConfig(): Promise<AppConfig> {
  try {
    const url = `${process.env.BASE_URL || "/"}config.json?_=${Date.now()}`;
    const res = await fetch(url, { cache: "no-store" });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return (await res.json()) as AppConfig;
  } catch (err) {
    console.warn("Failed to load config.json, using defaults.", err);
    return {};
  }
}

function readStoredSettings(): Partial<SettingsState> | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed === "object") return parsed;
    return null;
  } catch (err) {
    console.warn("Failed to read settings from localStorage", err);
    return null;
  }
}

loadConfig().then((config) => {
  const defaults: SettingsState = {
    discordWebhookUrl: config.webhook?.url ?? "",
    discordWebhookUsername: config.webhook?.username ?? "",
    discordWebhookAvatar: config.webhook?.avatar ?? "",
  };

  const stored = readStoredSettings() ?? {};

  const state = reactive<SettingsState>({
    discordWebhookUrl: stored.discordWebhookUrl ?? defaults.discordWebhookUrl,
    discordWebhookUsername:
      stored.discordWebhookUsername ?? defaults.discordWebhookUsername,
    discordWebhookAvatar:
      stored.discordWebhookAvatar ?? defaults.discordWebhookAvatar,
  });

  watch(
    state,
    (val) => {
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(val));
      } catch (err) {
        console.warn("Failed to persist settings to localStorage", err);
      }
    },
    { deep: true }
  );

  const resetToDefaults = () => {
    state.discordWebhookUrl = defaults.discordWebhookUrl;
    state.discordWebhookUsername = defaults.discordWebhookUsername;
    state.discordWebhookAvatar = defaults.discordWebhookAvatar;
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch (err) {
      console.warn("Failed to clear settings from localStorage", err);
    }
  };

  const app = createApp(App);
  app.provide("state", state);
  app.provide("ui", config.ui ?? {});
  app.provide("resetToDefaults", resetToDefaults);
  app.use(store).use(router).mount("#app");
});
