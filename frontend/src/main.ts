import { createApp } from "vue";
import App from "./App.vue";
import "./registerServiceWorker";
import router from "./router";
import "./tailwind.css";
import { createStore, StoreKey, UiKey } from "@/lib/store";

interface AppConfig {
  webhook?: { url?: string; username?: string; avatar?: string };
  ui?: Record<string, unknown>;
}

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

loadConfig().then((config) => {
  const store = createStore({ webhook: config.webhook });
  const app = createApp(App);
  app.provide(StoreKey, store);
  app.provide(UiKey, (config.ui ?? {}) as Record<string, unknown>);
  app.use(router).mount("#app");
});
