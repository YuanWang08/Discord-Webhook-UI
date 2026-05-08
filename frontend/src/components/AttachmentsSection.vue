<template>
  <section class="card p-4 space-y-3">
    <div class="flex items-center justify-between">
      <h3 class="text-sm font-semibold">
        {{ t("section.attachments", "Attachments") }}
        <span class="text-xs font-normal text-zinc-500">({{ attachments.length }}/{{ LIMITS.attachmentsMax }})</span>
      </h3>
      <span class="counter" :class="totalClass">
        {{ formatBytes(totalBytes) }} / {{ formatBytes(LIMITS.attachmentTotalBytes) }}
      </span>
    </div>

    <!-- Drop zone -->
    <label
      class="block rounded-md border-2 border-dashed transition-colors cursor-pointer"
      :class="dragOver
        ? 'border-accent bg-accent/5'
        : 'border-zinc-300 dark:border-zinc-700 hover:border-zinc-400 dark:hover:border-zinc-600'"
      @dragover.prevent="dragOver = true"
      @dragleave.prevent="dragOver = false"
      @drop.prevent="onDrop"
    >
      <input
        type="file"
        class="sr-only"
        multiple
        @change="onPick"
        ref="picker"
      />
      <div class="px-4 py-6 text-center text-sm text-zinc-500 dark:text-zinc-400">
        <svg class="w-8 h-8 mx-auto mb-2 text-zinc-400" viewBox="0 0 20 20" fill="currentColor"><path d="M5.5 2A1.5 1.5 0 004 3.5v13A1.5 1.5 0 005.5 18h9a1.5 1.5 0 001.5-1.5V8.621a1.5 1.5 0 00-.44-1.06l-4.62-4.621A1.5 1.5 0 009.879 2H5.5z"/></svg>
        <span class="font-medium">{{ t("attachments.cta", "Drop files here or click to upload") }}</span>
        <span class="block text-xs mt-1">{{ t("attachments.hint", "Max 10 files, 25 MB total. Names referenced as attachment://filename.") }}</span>
      </div>
    </label>

    <!-- File list -->
    <div v-if="attachments.length" class="space-y-2">
      <div
        v-for="a in attachments"
        :key="a.id"
        class="rounded-md border border-zinc-200 dark:border-zinc-800 p-3 flex gap-3 items-start"
      >
        <!-- Thumbnail or icon -->
        <div class="shrink-0 w-12 h-12 rounded bg-zinc-100 dark:bg-zinc-800 grid place-items-center overflow-hidden">
          <img
            v-if="isImage(a.file)"
            :src="urlFor(a.id, a.file)"
            class="w-full h-full object-cover"
            alt=""
          />
          <svg v-else class="w-6 h-6 text-zinc-400" viewBox="0 0 20 20" fill="currentColor">
            <path d="M9 2a2 2 0 00-2 2v12a2 2 0 002 2h6a2 2 0 002-2V7.414A2 2 0 0016.414 6L13 2.586A2 2 0 0011.586 2H9z"/>
          </svg>
        </div>
        <div class="flex-1 min-w-0">
          <div class="flex items-baseline justify-between gap-2">
            <span class="text-sm font-medium truncate" :title="a.file.name">{{ a.file.name }}</span>
            <span class="text-xs text-zinc-500 shrink-0" :title="`${a.file.size.toLocaleString()} bytes`">{{ formatBytes(a.file.size) }}</span>
          </div>
          <input
            class="field-input mt-1.5 text-xs"
            :placeholder="t('attachments.descriptionPh', 'Alt text / description (optional)')"
            v-model="a.description"
          />
        </div>
        <button class="btn-ghost !p-1.5 text-zinc-400 hover:text-red-500 -mt-0.5" @click="store.removeAttachment(a.id)" :title="t('attachments.remove', 'Remove file')">
          <svg class="w-4 h-4" viewBox="0 0 20 20" fill="currentColor"><path fill-rule="evenodd" d="M9 2a1 1 0 00-1 1v1H5a1 1 0 100 2h.5l.61 9.16A2 2 0 008.1 17h3.8a2 2 0 001.99-1.84L14.5 6H15a1 1 0 100-2h-3V3a1 1 0 00-1-1H9zm1 5a.75.75 0 01.75.75v6a.75.75 0 01-1.5 0v-6A.75.75 0 0110 7zm-3 .75a.75.75 0 011.5 0v6a.75.75 0 01-1.5 0v-6zm5.5 0a.75.75 0 011.5 0v6a.75.75 0 01-1.5 0v-6z" clip-rule="evenodd"/></svg>
        </button>
      </div>
    </div>
  </section>
</template>

<script lang="ts">
import { computed, defineComponent, inject, onBeforeUnmount, ref } from "vue";
import { LIMITS } from "@/lib/discord";
import { StoreKey, UiKey } from "@/lib/store";

export default defineComponent({
  name: "AttachmentsSection",
  setup() {
    const store = inject(StoreKey)!;
    const ui = inject(UiKey, {} as Record<string, any>);
    const dragOver = ref(false);
    const objectUrls = new Map<string, string>();

    const t = (key: string, fallback: string) => {
      const v = key
        .split(".")
        .reduce<any>((acc, k) => (acc ? acc[k] : undefined), ui);
      return v != null && v !== "" ? String(v) : fallback;
    };

    const attachments = computed(() => store.attachments.value);
    const totalBytes = computed(() =>
      attachments.value.reduce((s, a) => s + a.file.size, 0)
    );
    const totalClass = computed(() => {
      const n = totalBytes.value;
      const max = LIMITS.attachmentTotalBytes;
      if (n > max) return "is-error";
      if (n > max * 0.9) return "is-warn";
      return "";
    });

    const formatBytes = (n: number) => {
      if (n < 1024) return `${n} B`;
      if (n < 1024 * 1024) return `${(n / 1024).toFixed(1)} KB`;
      return `${(n / 1024 / 1024).toFixed(2)} MB`;
    };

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

    const onPick = (e: Event) => {
      const input = e.target as HTMLInputElement;
      if (input.files && input.files.length) {
        store.addAttachments(input.files);
        input.value = "";
      }
    };
    const onDrop = (e: DragEvent) => {
      dragOver.value = false;
      if (e.dataTransfer?.files?.length) {
        store.addAttachments(e.dataTransfer.files);
      }
    };

    return {
      store,
      LIMITS,
      attachments,
      totalBytes,
      totalClass,
      dragOver,
      formatBytes,
      isImage,
      urlFor,
      onPick,
      onDrop,
      t,
    };
  },
});
</script>
