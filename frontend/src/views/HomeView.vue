<template>
  <div class="grid lg:grid-cols-[minmax(0,1fr)_minmax(0,420px)] gap-5 lg:gap-6">
    <!-- Editor column -->
    <div class="space-y-4 min-w-0">
      <EditorPane />

      <!-- Action bar -->
      <div class="card p-4 flex flex-col sm:flex-row gap-3 sm:items-center sticky bottom-4 backdrop-blur bg-white/85 dark:bg-zinc-900/85 z-30">
        <div class="flex-1 min-w-0">
          <p class="text-xs text-zinc-500 dark:text-zinc-400">
            <span v-if="!hasWebhookUrl" class="text-amber-600 dark:text-amber-400">
              {{ t("send.noWebhook", "No webhook URL set — open Settings to add one.") }}
            </span>
            <span v-else-if="errorIssues.length" class="text-red-600 dark:text-red-400">
              {{ errorIssues.length }} {{ t("send.errors", "validation error(s) — fix before sending.") }}
            </span>
            <span v-else>
              {{ t("send.ready", "Ready to send.") }}
            </span>
          </p>
        </div>
        <button
          class="btn-primary min-w-[140px] justify-center"
          :disabled="sending || !canSend"
          :title="canSend ? `${t('send.button', 'Send Webhook')} (${shortcutLabel})` : ''"
          @click="onSend"
        >
          <svg v-if="sending" class="w-4 h-4 animate-spin" viewBox="0 0 24 24" fill="none">
            <circle cx="12" cy="12" r="10" stroke="currentColor" stroke-width="3" class="opacity-25"></circle>
            <path d="M22 12a10 10 0 01-10 10" stroke="currentColor" stroke-width="3" class="opacity-75"></path>
          </svg>
          {{ sending ? t("send.sending", "Sending…") : t("send.button", "Send Webhook") }}
          <kbd v-if="!sending && canSend" class="ml-1 hidden sm:inline-flex text-[10px] font-mono px-1.5 py-0.5 rounded bg-white/15 border border-white/20">{{ shortcutLabel }}</kbd>
        </button>
      </div>
    </div>

    <!-- Preview column -->
    <div class="lg:sticky lg:top-20 lg:self-start lg:max-h-[calc(100vh-7rem)]">
      <PreviewPane class="h-[600px] lg:h-[calc(100vh-7rem)]" />
    </div>
  </div>
</template>

<script lang="ts">
import { computed, defineComponent, inject, onBeforeUnmount, onMounted, ref } from "vue";
import EditorPane from "@/components/EditorPane.vue";
import PreviewPane from "@/components/PreviewPane.vue";
import { StoreKey, UiKey } from "@/lib/store";
import {
  buildMultipart,
  buildPayload,
  formatDiscordError,
  isSnowflake,
  parseWebhookUrl,
  validate,
  validateAttachments,
} from "@/lib/discord";

export default defineComponent({
  name: "HomeView",
  components: { EditorPane, PreviewPane },
  setup() {
    const store = inject(StoreKey)!;
    const ui = inject(UiKey, {} as Record<string, any>);

    const t = (key: string, fallback: string) => {
      const v = key
        .split(".")
        .reduce<any>((acc, k) => (acc ? acc[k] : undefined), ui);
      return v != null && v !== "" ? String(v) : fallback;
    };

    const sending = ref(false);
    const issues = computed(() => [
      ...validate(store.form),
      ...validateAttachments(store.attachments.value),
    ]);
    const errorIssues = computed(() =>
      issues.value.filter((i) => i.level === "error")
    );
    const hasWebhookUrl = computed(
      () => !!parseWebhookUrl(store.settings.webhookUrl)
    );
    const canSend = computed(
      () => hasWebhookUrl.value && errorIssues.value.length === 0 && !sending.value
    );

    const onSend = async () => {
      const parsed = parseWebhookUrl(store.settings.webhookUrl);
      if (!parsed) {
        store.showToast({
          level: "error",
          title: t("toast.noWebhook", "Webhook URL missing or invalid"),
          body: [
            t(
              "toast.noWebhookBody",
              "Open Settings → Discord Webhook URL and paste a valid webhook URL."
            ),
          ],
        });
        return;
      }
      const errs = [
        ...validate(store.form),
        ...validateAttachments(store.attachments.value),
      ].filter((i) => i.level === "error");
      if (errs.length) {
        store.showToast({
          level: "error",
          title: t("toast.fixErrors", "Fix validation errors first"),
          body: errs.slice(0, 5).map((e) => `${e.path}: ${e.message}`),
        });
        return;
      }

      const payload = buildPayload(store.form, store.attachments.value);
      const url = new URL(store.settings.webhookUrl);
      url.searchParams.set("wait", "true");
      if (store.form.threadId && isSnowflake(store.form.threadId)) {
        url.searchParams.set("thread_id", store.form.threadId);
      }
      if (store.form.components.length > 0) {
        url.searchParams.set("with_components", "true");
      }

      const hasFiles = store.attachments.value.length > 0;
      const init: RequestInit = hasFiles
        ? {
            method: "POST",
            body: buildMultipart(payload, store.attachments.value),
          }
        : {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(payload),
          };

      sending.value = true;
      try {
        const res = await fetch(url.toString(), init);
        if (res.ok) {
          store.showToast({
            level: "success",
            title: t("toast.sendOk", "Message sent"),
          });
          // Files are one-shot — clear after successful upload
          if (hasFiles) store.clearAttachments();
        } else {
          let body: string[] = [];
          try {
            const j = await res.json();
            body = formatDiscordError(j, res.status);
          } catch {
            body = [`HTTP ${res.status} ${res.statusText}`];
          }
          store.showToast({
            level: "error",
            title: t("toast.sendFail", "Discord rejected the message"),
            body,
            ttl: 12000,
          });
        }
      } catch (e: any) {
        store.showToast({
          level: "error",
          title: t("toast.networkFail", "Network error"),
          body: [
            e?.message ||
              t("toast.networkBody", "Request failed before reaching Discord."),
          ],
          ttl: 10000,
        });
      } finally {
        sending.value = false;
      }
    };

    const isMac =
      typeof navigator !== "undefined" &&
      /Mac|iPhone|iPad|iPod/.test(navigator.platform);
    const shortcutLabel = isMac ? "⌘+Enter" : "Ctrl+Enter";

    const onKeydown = (e: KeyboardEvent) => {
      if (e.key !== "Enter") return;
      if (!(e.ctrlKey || e.metaKey)) return;
      if (!canSend.value) return;
      e.preventDefault();
      onSend();
    };
    onMounted(() => window.addEventListener("keydown", onKeydown));
    onBeforeUnmount(() => window.removeEventListener("keydown", onKeydown));

    return {
      t,
      sending,
      errorIssues,
      hasWebhookUrl,
      canSend,
      onSend,
      shortcutLabel,
    };
  },
});
</script>
