<template>
  <Teleport to="body">
    <div
      v-if="open"
      class="fixed inset-0 z-40 bg-black/30 backdrop-blur-sm"
      @click="$emit('update:open', false)"
    ></div>
    <aside
      class="fixed top-0 right-0 z-50 h-screen w-full sm:w-[400px] bg-white dark:bg-zinc-950 border-l border-zinc-200 dark:border-zinc-800 shadow-xl transition-transform duration-200"
      :class="open ? 'translate-x-0' : 'translate-x-full'"
      role="dialog"
      aria-modal="true"
    >
      <header class="flex items-center justify-between px-5 py-4 border-b border-zinc-200 dark:border-zinc-800">
        <h2 class="text-base font-semibold">{{ t("settings.title", "Settings") }}</h2>
        <button class="btn-ghost !p-1.5" @click="$emit('update:open', false)" aria-label="Close">
          <svg class="w-5 h-5" viewBox="0 0 20 20" fill="currentColor"><path fill-rule="evenodd" d="M4.7 4.7a1 1 0 011.4 0L10 8.59l3.9-3.9a1 1 0 111.4 1.42L11.41 10l3.9 3.9a1 1 0 11-1.42 1.4L10 11.41l-3.9 3.9a1 1 0 11-1.4-1.42L8.59 10l-3.9-3.9a1 1 0 010-1.4z" clip-rule="evenodd"/></svg>
        </button>
      </header>

      <div class="p-5 space-y-5 overflow-y-auto h-[calc(100vh-64px)] discord-scroll">
        <!-- Webhook URL -->
        <section class="space-y-2">
          <label class="field-label">{{ t("settings.webhookUrl", "Discord Webhook URL") }}</label>
          <input
            class="field-input font-mono text-xs"
            v-model="settings.webhookUrl"
            :placeholder="t('settings.webhookUrlPh', 'https://discord.com/api/webhooks/...')"
            :class="{ 'is-invalid': settings.webhookUrl && !parsed }"
          />
          <p v-if="settings.webhookUrl && !parsed" class="text-xs text-red-500">
            {{ t("settings.webhookUrlInvalid", "Doesn't look like a valid Discord webhook URL.") }}
          </p>
          <p v-else-if="parsed" class="text-xs text-emerald-600 dark:text-emerald-400">
            {{ t("settings.webhookUrlValid", "Webhook ID:") }} <span class="font-mono">{{ parsed.id }}</span>
          </p>
        </section>

        <!-- Defaults -->
        <section class="space-y-2">
          <label class="field-label">{{ t("settings.defaultUsername", "Default username") }}</label>
          <input class="field-input" v-model="settings.defaultUsername" />
        </section>
        <section class="space-y-2">
          <label class="field-label">{{ t("settings.defaultAvatar", "Default avatar URL") }}</label>
          <input class="field-input" v-model="settings.defaultAvatar" placeholder="https://" />
        </section>

        <!-- Theme -->
        <section class="space-y-2">
          <label class="field-label">{{ t("settings.theme", "Theme") }}</label>
          <div class="grid grid-cols-3 gap-2 text-xs">
            <button
              v-for="opt in [
                { v: 'light', label: t('settings.themeLight', 'Light') },
                { v: 'dark', label: t('settings.themeDark', 'Dark') },
                { v: 'system', label: t('settings.themeSystem', 'System') },
              ]"
              :key="opt.v"
              class="px-3 py-2 rounded-md border transition-colors"
              :class="theme === opt.v
                ? 'bg-accent text-white border-accent'
                : 'border-zinc-200 dark:border-zinc-800 hover:bg-zinc-100 dark:hover:bg-zinc-800'"
              @click="setTheme(opt.v as any)"
            >
              {{ opt.label }}
            </button>
          </div>
        </section>

        <!-- Import/Export -->
        <section class="space-y-2">
          <label class="field-label">{{ t("settings.importExport", "Import / Export payload") }}</label>
          <textarea
            v-model="payloadText"
            rows="6"
            class="field-input font-mono text-xs resize-y"
            :placeholder="t('settings.importPh', 'Paste a Discord webhook JSON payload to import…')"
          ></textarea>
          <div class="flex gap-2">
            <button class="btn-outline flex-1" @click="onImport">{{ t("settings.import", "Import") }}</button>
            <button class="btn-outline flex-1" @click="onExport">{{ t("settings.export", "Export current") }}</button>
            <button v-if="payloadText" class="btn-ghost" @click="copyPayload">{{ t("settings.copy", "Copy") }}</button>
          </div>
        </section>

        <!-- Danger zone -->
        <section class="pt-4 border-t border-zinc-200 dark:border-zinc-800 space-y-2">
          <button class="btn-outline w-full justify-center" @click="onResetSettings">{{ t("settings.resetSettings", "Restore default settings (from config.json)") }}</button>
          <button class="btn-danger w-full justify-center" @click="onResetForm">{{ t("settings.resetForm", "Clear current message") }}</button>
        </section>
      </div>
    </aside>
  </Teleport>
</template>

<script lang="ts">
import { computed, defineComponent, inject, ref, watch } from "vue";
import { StoreKey, UiKey, type ThemeMode } from "@/lib/store";
import { parseWebhookUrl } from "@/lib/discord";

export default defineComponent({
  name: "SettingsDrawer",
  props: { open: { type: Boolean, default: false } },
  emits: ["update:open"],
  setup(props) {
    const store = inject(StoreKey)!;
    const ui = inject(UiKey, {} as Record<string, any>);

    const settings = store.settings;
    const theme = computed(() => store.theme.value);
    const setTheme = (m: ThemeMode) => store.setTheme(m);

    const t = (key: string, fallback: string) => {
      const v = key
        .split(".")
        .reduce<any>((acc, k) => (acc ? acc[k] : undefined), ui);
      return v != null && v !== "" ? String(v) : fallback;
    };

    const parsed = computed(() => parseWebhookUrl(settings.webhookUrl));

    const payloadText = ref("");
    watch(
      () => props.open,
      (isOpen) => {
        if (isOpen) payloadText.value = "";
      }
    );

    const onImport = () => {
      const r = store.importPayloadJson(payloadText.value);
      if (r.ok) {
        store.showToast({
          level: "success",
          title: t("toast.importOk", "Imported payload"),
        });
        payloadText.value = "";
      } else {
        store.showToast({
          level: "error",
          title: t("toast.importFail", "Import failed"),
          body: [r.error || ""],
        });
      }
    };
    const onExport = () => {
      payloadText.value = store.exportPayloadJson();
    };
    const copyPayload = async () => {
      try {
        await navigator.clipboard.writeText(payloadText.value);
        store.showToast({
          level: "success",
          title: t("toast.copied", "Copied to clipboard"),
        });
      } catch {
        store.showToast({
          level: "error",
          title: t("toast.copyFail", "Copy failed"),
        });
      }
    };

    const onResetSettings = () => {
      if (
        !confirm(
          t(
            "settings.resetConfirm",
            "Restore webhook URL / defaults from config.json?"
          )
        )
      )
        return;
      store.resetSettingsToDefaults();
      store.showToast({
        level: "success",
        title: t("toast.settingsReset", "Settings restored"),
      });
    };
    const onResetForm = () => {
      if (
        !confirm(
          t(
            "settings.resetFormConfirm",
            "Clear the entire current message? This cannot be undone."
          )
        )
      )
        return;
      store.resetFormToBlank();
      store.showToast({
        level: "success",
        title: t("toast.formCleared", "Message cleared"),
      });
    };

    return {
      settings,
      theme,
      setTheme,
      t,
      parsed,
      payloadText,
      onImport,
      onExport,
      copyPayload,
      onResetSettings,
      onResetForm,
    };
  },
});
</script>
