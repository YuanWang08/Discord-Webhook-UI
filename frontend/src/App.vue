<template>
  <div class="min-h-screen flex flex-col">
    <header class="sticky top-0 z-30 bg-white/80 dark:bg-zinc-950/80 backdrop-blur border-b border-zinc-200 dark:border-zinc-800">
      <div class="max-w-7xl mx-auto px-4 sm:px-6 h-14 flex items-center gap-3">
        <div class="flex items-center gap-2 min-w-0">
          <div class="w-7 h-7 rounded bg-accent grid place-items-center text-white text-xs font-bold">DC</div>
          <h1 class="font-semibold truncate">{{ appTitle }}</h1>
        </div>
        <div class="ml-auto flex items-center gap-1">
          <button class="btn-ghost !p-2" @click="toggleTheme" :aria-label="t('nav.toggleTheme', 'Toggle theme')" :title="t('nav.toggleTheme', 'Toggle theme')">
            <svg v-if="!isDark" class="w-5 h-5" viewBox="0 0 20 20" fill="currentColor"><path d="M10 2a1 1 0 011 1v1a1 1 0 11-2 0V3a1 1 0 011-1zm0 12a1 1 0 011 1v1a1 1 0 11-2 0v-1a1 1 0 011-1zm-7-4a1 1 0 011-1h1a1 1 0 110 2H4a1 1 0 01-1-1zm12 0a1 1 0 011-1h1a1 1 0 110 2h-1a1 1 0 01-1-1zM5.05 4.05a1 1 0 011.41 0l.71.71a1 1 0 11-1.41 1.41l-.71-.71a1 1 0 010-1.41zm9.19 9.19a1 1 0 011.41 0l.71.71a1 1 0 11-1.41 1.41l-.71-.71a1 1 0 010-1.41zM5.05 15.95a1 1 0 010-1.41l.71-.71a1 1 0 011.41 1.41l-.71.71a1 1 0 01-1.41 0zm9.19-9.19a1 1 0 010-1.41l.71-.71a1 1 0 111.41 1.41l-.71.71a1 1 0 01-1.41 0zM10 6a4 4 0 100 8 4 4 0 000-8z"/></svg>
            <svg v-else class="w-5 h-5" viewBox="0 0 20 20" fill="currentColor"><path d="M17.293 13.293A8 8 0 016.707 2.707a8.001 8.001 0 1010.586 10.586z"/></svg>
          </button>
          <button class="btn-ghost !p-2" @click="settingsOpen = true" :aria-label="t('nav.settings', 'Settings')" :title="t('nav.settings', 'Settings')">
            <svg class="w-5 h-5" viewBox="0 0 20 20" fill="currentColor"><path fill-rule="evenodd" d="M11.49 3.17c-.38-1.56-2.6-1.56-2.98 0a1.53 1.53 0 01-2.286.948c-1.372-.836-2.943.734-2.107 2.107a1.53 1.53 0 01-.947 2.287c-1.561.379-1.561 2.6 0 2.98a1.53 1.53 0 01.947 2.287c-.836 1.372.734 2.943 2.107 2.107a1.53 1.53 0 012.287.947c.379 1.561 2.6 1.561 2.98 0a1.53 1.53 0 012.286-.947c1.372.836 2.943-.735 2.107-2.107a1.53 1.53 0 01.947-2.287c1.561-.379 1.561-2.6 0-2.98a1.53 1.53 0 01-.947-2.287c.836-1.372-.735-2.943-2.107-2.107a1.53 1.53 0 01-2.287-.947zM10 13a3 3 0 100-6 3 3 0 000 6z" clip-rule="evenodd"/></svg>
          </button>
        </div>
      </div>
    </header>

    <main class="flex-1 max-w-7xl mx-auto w-full px-4 sm:px-6 py-6">
      <router-view />
    </main>

    <footer class="border-t border-zinc-200 dark:border-zinc-800 py-4">
      <div class="max-w-7xl mx-auto px-4 sm:px-6 text-xs text-zinc-500 dark:text-zinc-400 flex items-center justify-between">
        <span>{{ footerText }}</span>
        <a href="https://discord.com/developers/docs/resources/webhook" target="_blank" rel="noopener" class="hover:text-accent">Discord API ↗</a>
      </div>
    </footer>

    <SettingsDrawer v-model:open="settingsOpen" />
    <ToastStack />
  </div>
</template>

<script lang="ts">
import { computed, defineComponent, inject, ref } from "vue";
import SettingsDrawer from "@/components/SettingsDrawer.vue";
import ToastStack from "@/components/ToastStack.vue";
import { StoreKey, UiKey } from "@/lib/store";

export default defineComponent({
  name: "App",
  components: { SettingsDrawer, ToastStack },
  setup() {
    const store = inject(StoreKey)!;
    const ui = inject(UiKey, {} as Record<string, any>);

    const t = (key: string, fallback: string) => {
      const v = key
        .split(".")
        .reduce<any>((acc, k) => (acc ? acc[k] : undefined), ui);
      return v != null && v !== "" ? String(v) : fallback;
    };

    const appTitle = computed(() => t("appTitle", "Discord Webhook Tool"));
    const footerText = computed(() =>
      t("footerText", "Discord Webhook Tool")
    );

    const settingsOpen = ref(false);
    const isDark = computed(() =>
      typeof document !== "undefined"
        ? document.documentElement.classList.contains("dark")
        : false
    );
    const toggleTheme = () => {
      const cur = store.theme.value;
      store.setTheme(cur === "dark" ? "light" : "dark");
    };

    return { appTitle, footerText, settingsOpen, isDark, toggleTheme, t };
  },
});
</script>
