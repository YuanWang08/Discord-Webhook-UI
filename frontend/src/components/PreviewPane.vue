<template>
  <div class="bg-zinc-100 dark:bg-[#313338] rounded-lg overflow-hidden border border-zinc-200 dark:border-zinc-800 flex flex-col h-full">
    <header class="px-4 py-2 text-xs uppercase tracking-wide text-zinc-500 dark:text-zinc-400 border-b border-zinc-200 dark:border-zinc-800 flex items-center gap-2">
      <span class="w-2 h-2 rounded-full bg-emerald-500"></span>
      {{ t("preview.title", "Preview") }}
      <span class="ml-auto text-[10px] normal-case text-zinc-400">{{ t("preview.note", "Approximate Discord rendering") }}</span>
    </header>

    <div class="flex-1 overflow-y-auto discord-scroll p-4 text-zinc-900 dark:text-[#dbdee1]">
      <div class="flex gap-3">
        <img
          :src="effectiveAvatar"
          @error="onAvatarError"
          alt=""
          class="w-10 h-10 rounded-full bg-zinc-300 dark:bg-zinc-700 object-cover shrink-0"
        />
        <div class="min-w-0 flex-1">
          <div class="flex items-baseline gap-2">
            <span class="font-semibold text-zinc-900 dark:text-white">{{ effectiveUsername }}</span>
            <span class="text-[10px] font-bold uppercase px-1 py-px rounded bg-accent text-white">App</span>
            <span class="text-[11px] text-zinc-500 dark:text-zinc-400">{{ nowText }}</span>
          </div>

          <!-- Content -->
          <p v-if="form.content" class="whitespace-pre-wrap break-words text-[15px] leading-snug mt-0.5">{{ form.content }}</p>

          <!-- Embeds -->
          <div class="mt-2 space-y-1.5">
            <article
              v-for="(e, i) in form.embeds"
              :key="e.id"
              class="rounded-r grid grid-cols-[3px_1fr] bg-zinc-200/50 dark:bg-[#2b2d31] max-w-[520px]"
            >
              <div class="rounded-l" :style="{ background: e.color || (i % 2 === 0 ? '#5865F2' : '#71717a') }"></div>
              <div class="p-3 grid gap-2" :class="e.thumbnailUrl ? 'grid-cols-[1fr_auto]' : ''">
                <div class="space-y-1">
                  <div v-if="e.authorName || e.authorIconUrl" class="flex items-center gap-1.5 text-[13px] font-medium">
                    <img v-if="e.authorIconUrl" :src="e.authorIconUrl" class="w-5 h-5 rounded-full" @error="hide($event)" />
                    <a v-if="e.authorUrl" :href="e.authorUrl" target="_blank" rel="noopener" class="hover:underline">{{ e.authorName }}</a>
                    <span v-else>{{ e.authorName }}</span>
                  </div>
                  <div v-if="e.title" class="text-[14px] font-semibold text-zinc-900 dark:text-white">
                    <a v-if="e.url" :href="e.url" target="_blank" rel="noopener" class="text-blue-600 dark:text-[#00a8fc] hover:underline">{{ e.title }}</a>
                    <span v-else>{{ e.title }}</span>
                  </div>
                  <div v-if="e.description" class="text-[14px] whitespace-pre-wrap break-words leading-snug">{{ e.description }}</div>
                  <div v-if="e.fields.length" class="grid gap-2 mt-1" :style="{ gridTemplateColumns: hasInlineFields(e) ? 'repeat(3, minmax(0, 1fr))' : '1fr' }">
                    <div
                      v-for="(f, j) in e.fields"
                      :key="j"
                      :class="f.inline ? 'col-span-1' : 'col-span-full'"
                    >
                      <div class="text-[14px] font-semibold leading-snug">{{ f.name }}</div>
                      <div class="text-[14px] whitespace-pre-wrap break-words leading-snug">{{ f.value }}</div>
                    </div>
                  </div>
                  <img v-if="e.imageUrl" :src="e.imageUrl" class="rounded mt-1 max-h-80 object-contain" @error="hide($event)" />
                  <div v-if="e.footerText || e.timestamp" class="flex items-center gap-1.5 text-[12px] text-zinc-500 dark:text-zinc-400 pt-1">
                    <img v-if="e.footerIconUrl" :src="e.footerIconUrl" class="w-4 h-4 rounded-full" @error="hide($event)" />
                    <span v-if="e.footerText">{{ e.footerText }}</span>
                    <span v-if="e.footerText && e.timestamp"> • </span>
                    <span v-if="e.timestamp">{{ formatTimestamp(e.timestamp) }}</span>
                  </div>
                </div>
                <img v-if="e.thumbnailUrl" :src="e.thumbnailUrl" class="w-20 h-20 rounded object-cover" @error="hide($event)" />
              </div>
            </article>
          </div>

          <!-- Poll -->
          <div v-if="form.poll.enabled && form.poll.question" class="mt-2 max-w-[520px] rounded border border-zinc-200 dark:border-zinc-700 p-3">
            <div class="text-[15px] font-semibold mb-2">📊 {{ form.poll.question }}</div>
            <div class="space-y-1.5">
              <div v-for="(a, i) in form.poll.answers.filter((x) => x.text)" :key="i" class="flex items-center gap-2 px-2 py-1.5 rounded border border-zinc-200 dark:border-zinc-700 text-[13px]">
                <span class="w-3 h-3 rounded-full border border-current"></span>
                {{ a.text }}
              </div>
            </div>
            <div class="text-[11px] text-zinc-500 mt-2">
              {{ form.poll.allowMultiselect ? "Multiple answers" : "Single answer" }} • Closes in {{ form.poll.durationHours }}h
            </div>
          </div>

          <!-- Attachments -->
          <div v-if="attachments.length" class="mt-2 grid grid-cols-2 gap-1.5 max-w-[520px]">
            <div
              v-for="a in attachments"
              :key="a.id"
              class="rounded border border-zinc-200 dark:border-zinc-700 overflow-hidden bg-zinc-50 dark:bg-[#2b2d31]"
            >
              <img v-if="isImage(a.file)" :src="urlFor(a.id, a.file)" class="w-full max-h-48 object-cover" alt="" />
              <div v-else class="p-3 flex items-center gap-2 text-[13px]" :title="a.file.name">
                <svg class="w-5 h-5 shrink-0 text-zinc-400" viewBox="0 0 20 20" fill="currentColor"><path d="M9 2a2 2 0 00-2 2v12a2 2 0 002 2h6a2 2 0 002-2V7.414A2 2 0 0016.414 6L13 2.586A2 2 0 0011.586 2H9z"/></svg>
                <div class="min-w-0">
                  <div class="truncate">{{ a.file.name }}</div>
                  <div class="text-[10px] text-zinc-500">{{ formatBytes(a.file.size) }}</div>
                </div>
              </div>
            </div>
          </div>

          <!-- Components -->
          <div v-if="form.components.length" class="mt-2 space-y-1.5 max-w-[520px]">
            <template v-for="c in form.components" :key="c.id">
              <!-- Action Row -->
              <div v-if="c.kind === 'action_row'" class="flex flex-wrap gap-1.5">
                <a
                  v-for="b in c.buttons"
                  :key="b.id"
                  :href="b.style === 'link' ? b.url || undefined : undefined"
                  target="_blank"
                  rel="noopener"
                  class="inline-flex items-center gap-1 px-3 py-1.5 rounded text-[13px] font-medium transition-colors"
                  :class="[
                    btnClass(b.style),
                    b.disabled ? 'opacity-50 pointer-events-none' : ''
                  ]"
                >
                  <svg v-if="b.style === 'link'" class="w-3 h-3" viewBox="0 0 20 20" fill="currentColor"><path d="M11 3a1 1 0 100 2h2.586l-6.293 6.293a1 1 0 101.414 1.414L15 6.414V9a1 1 0 102 0V4a1 1 0 00-1-1h-5z"/><path d="M5 5a2 2 0 00-2 2v8a2 2 0 002 2h8a2 2 0 002-2v-3a1 1 0 10-2 0v3H5V7h3a1 1 0 000-2H5z"/></svg>
                  {{ b.label || (b.style === 'link' ? 'Open link' : 'Button') }}
                </a>
              </div>
              <!-- Text Display (CV2) -->
              <div v-else-if="c.kind === 'text_display'" class="text-[14px] whitespace-pre-wrap break-words">{{ c.content }}</div>
              <!-- Separator (CV2) -->
              <div v-else-if="c.kind === 'separator'" :class="c.spacing === 2 ? 'py-2' : 'py-1'">
                <hr v-if="c.divider" class="border-zinc-300 dark:border-zinc-700" />
                <div v-else class="h-1"></div>
              </div>
            </template>
          </div>

          <!-- Empty state -->
          <p v-if="isEmpty" class="text-[13px] italic text-zinc-400 dark:text-zinc-500">{{ t("preview.empty", "No content yet — start typing on the left.") }}</p>
        </div>
      </div>
    </div>
  </div>
</template>

<script lang="ts">
import { computed, defineComponent, inject, onBeforeUnmount, ref } from "vue";
import { StoreKey, UiKey } from "@/lib/store";
import type { ButtonStyle, FormEmbed } from "@/lib/discord";

export default defineComponent({
  name: "PreviewPane",
  setup() {
    const store = inject(StoreKey)!;
    const ui = inject(UiKey, {} as Record<string, any>);

    const form = store.form;
    const settings = store.settings;
    const avatarFailed = ref(false);

    const t = (key: string, fallback: string) => {
      const v = key
        .split(".")
        .reduce<any>((acc, k) => (acc ? acc[k] : undefined), ui);
      return v != null && v !== "" ? String(v) : fallback;
    };

    const effectiveUsername = computed(
      () =>
        form.usernameOverride ||
        settings.defaultUsername ||
        "Webhook"
    );
    const effectiveAvatar = computed(() => {
      if (avatarFailed.value) return defaultAvatar();
      return (
        form.avatarOverride ||
        settings.defaultAvatar ||
        defaultAvatar()
      );
    });
    const onAvatarError = () => {
      avatarFailed.value = true;
    };
    const hide = (e: Event) => {
      (e.target as HTMLImageElement).style.display = "none";
    };

    const attachments = computed(() => store.attachments.value);
    const objectUrls = new Map<string, string>();
    const isImage = (f: File) => f.type.startsWith("image/");
    const urlFor = (id: string, f: File) => {
      let url = objectUrls.get(id);
      if (!url) {
        url = URL.createObjectURL(f);
        objectUrls.set(id, url);
      }
      return url;
    };
    onBeforeUnmount(() => {
      objectUrls.forEach((u) => URL.revokeObjectURL(u));
      objectUrls.clear();
    });
    const formatBytes = (n: number) => {
      if (n < 1024) return `${n} B`;
      if (n < 1024 * 1024) return `${(n / 1024).toFixed(1)} KB`;
      return `${(n / 1024 / 1024).toFixed(2)} MB`;
    };

    const btnClass = (style: ButtonStyle) => {
      switch (style) {
        case "link":
          return "bg-zinc-200 dark:bg-zinc-700 text-zinc-900 dark:text-zinc-100 hover:bg-zinc-300 dark:hover:bg-zinc-600";
        case "primary":
          return "bg-accent text-white hover:bg-accent-hover";
        case "secondary":
          return "bg-zinc-200 dark:bg-zinc-700 text-zinc-900 dark:text-zinc-100";
        case "success":
          return "bg-emerald-600 text-white";
        case "danger":
          return "bg-red-600 text-white";
      }
    };

    const isEmpty = computed(
      () =>
        !form.content &&
        form.embeds.length === 0 &&
        !(form.poll.enabled && form.poll.question) &&
        form.components.length === 0 &&
        attachments.value.length === 0
    );

    const nowText = computed(() => {
      const d = new Date();
      return `Today at ${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
    });

    const formatTimestamp = (local: string) => {
      const d = new Date(local);
      if (isNaN(d.getTime())) return local;
      return d.toLocaleString();
    };

    const hasInlineFields = (e: FormEmbed) => e.fields.some((f) => f.inline);

    return {
      form,
      attachments,
      isImage,
      urlFor,
      formatBytes,
      btnClass,
      effectiveUsername,
      effectiveAvatar,
      onAvatarError,
      hide,
      isEmpty,
      nowText,
      formatTimestamp,
      hasInlineFields,
      t,
    };
  },
});

function defaultAvatar(): string {
  // 1x1 transparent SVG; we just want the gray circle background to show
  return (
    "data:image/svg+xml;utf8," +
    encodeURIComponent(
      "<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 40 40'><circle cx='20' cy='20' r='20' fill='%23a1a1aa'/></svg>"
    )
  );
}
</script>
