<template>
  <div class="card overflow-hidden">
    <!-- Header: collapse + remove + color stripe -->
    <header class="flex items-center gap-2 px-4 py-3 border-b border-zinc-200 dark:border-zinc-800">
      <button
        class="flex-1 text-left flex items-center gap-2 text-sm font-medium"
        @click="collapsed = !collapsed"
      >
        <span
          class="inline-block w-1 h-4 rounded"
          :style="{ background: embed.color || '#71717a' }"
          aria-hidden="true"
        />
        <span class="truncate">
          {{ embed.title || `${t.embed} ${index + 1}` }}
        </span>
        <span class="counter ml-auto" :class="totalClass">
          {{ totalChars }}/{{ LIMITS.embedTotalChars }}*
        </span>
        <svg
          class="w-4 h-4 text-zinc-400 transition-transform"
          :class="collapsed ? '' : 'rotate-180'"
          viewBox="0 0 20 20"
          fill="currentColor"
        >
          <path fill-rule="evenodd" d="M5.23 7.21a.75.75 0 011.06.02L10 11.06l3.71-3.83a.75.75 0 111.08 1.04l-4.24 4.38a.75.75 0 01-1.08 0L5.21 8.27a.75.75 0 01.02-1.06z" clip-rule="evenodd" />
        </svg>
      </button>
      <button
        class="btn-ghost !p-1.5 text-zinc-400 hover:text-red-500"
        @click="$emit('remove')"
        :aria-label="t.removeEmbed"
        :title="t.removeEmbed"
      >
        <svg class="w-4 h-4" viewBox="0 0 20 20" fill="currentColor">
          <path fill-rule="evenodd" d="M9 2a1 1 0 00-1 1v1H5a1 1 0 100 2h.5l.61 9.16A2 2 0 008.1 17h3.8a2 2 0 001.99-1.84L14.5 6H15a1 1 0 100-2h-3V3a1 1 0 00-1-1H9zm1 5a.75.75 0 01.75.75v6a.75.75 0 01-1.5 0v-6A.75.75 0 0110 7zm-3 .75a.75.75 0 011.5 0v6a.75.75 0 01-1.5 0v-6zm5.5 0a.75.75 0 011.5 0v6a.75.75 0 01-1.5 0v-6z" clip-rule="evenodd" />
        </svg>
      </button>
    </header>

    <div v-if="!collapsed" class="p-4 space-y-4">
      <!-- Author -->
      <details class="group">
        <summary class="cursor-pointer text-xs font-medium text-zinc-500 dark:text-zinc-400 select-none flex items-center gap-1">
          <svg class="w-3 h-3 group-open:rotate-90 transition-transform" viewBox="0 0 20 20" fill="currentColor"><path fill-rule="evenodd" d="M7.21 5.23a.75.75 0 01 1.06.02l4.24 4.38a.75.75 0 010 1.04l-4.24 4.38a.75.75 0 11-1.08-1.04L10.94 10 7.23 6.27a.75.75 0 01-.02-1.04z"/></svg>
          {{ t.author }}
        </summary>
        <div class="mt-3 grid sm:grid-cols-2 gap-3">
          <div>
            <div class="flex justify-between"><label class="field-label">{{ t.authorName }}</label><span class="counter" :class="counterClass(embed.authorName, LIMITS.embedAuthorName)">{{ len(embed.authorName) }}/{{ LIMITS.embedAuthorName }}</span></div>
            <input class="field-input" v-model="embed.authorName" :class="{ 'is-invalid': len(embed.authorName) > LIMITS.embedAuthorName }" />
          </div>
          <div>
            <label class="field-label">{{ t.authorUrl }}</label>
            <input class="field-input" v-model="embed.authorUrl" placeholder="https://" />
          </div>
          <div class="sm:col-span-2">
            <label class="field-label">{{ t.authorIconUrl }}</label>
            <input class="field-input" v-model="embed.authorIconUrl" placeholder="https://" />
          </div>
        </div>
      </details>

      <!-- Title / URL -->
      <div class="grid sm:grid-cols-[1fr_auto] gap-3 items-end">
        <div>
          <div class="flex justify-between"><label class="field-label">{{ t.title }}</label><span class="counter" :class="counterClass(embed.title, LIMITS.embedTitle)">{{ len(embed.title) }}/{{ LIMITS.embedTitle }}</span></div>
          <input class="field-input" v-model="embed.title" :class="{ 'is-invalid': len(embed.title) > LIMITS.embedTitle }" />
        </div>
        <div class="flex items-end gap-2">
          <div>
            <label class="field-label">{{ t.color }}</label>
            <input
              type="color"
              class="h-9 w-12 rounded cursor-pointer border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900"
              :value="embed.color || '#5865f2'"
              @input="onColor(($event.target as HTMLInputElement).value)"
            />
          </div>
          <button v-if="embed.color" class="btn-ghost !px-2 !py-1.5 text-xs" @click="embed.color = ''" :title="t.clearColor">×</button>
        </div>
      </div>
      <div>
        <label class="field-label">{{ t.url }}</label>
        <input class="field-input" v-model="embed.url" placeholder="https://" />
      </div>

      <!-- Description -->
      <div>
        <div class="flex justify-between"><label class="field-label">{{ t.description }}</label><span class="counter" :class="counterClass(embed.description, LIMITS.embedDescription)">{{ len(embed.description) }}/{{ LIMITS.embedDescription }}</span></div>
        <textarea class="field-input min-h-[100px] resize-y" v-model="embed.description" :class="{ 'is-invalid': len(embed.description) > LIMITS.embedDescription }"></textarea>
      </div>

      <!-- Media + timestamp -->
      <div class="grid sm:grid-cols-2 gap-3">
        <div>
          <label class="field-label">{{ t.imageUrl }}</label>
          <input class="field-input" v-model="embed.imageUrl" placeholder="https://" />
        </div>
        <div>
          <label class="field-label">{{ t.thumbnailUrl }}</label>
          <input class="field-input" v-model="embed.thumbnailUrl" placeholder="https://" />
        </div>
        <div class="sm:col-span-2">
          <label class="field-label">{{ t.timestamp }}</label>
          <input type="datetime-local" class="field-input" v-model="embed.timestamp" />
        </div>
      </div>

      <!-- Footer -->
      <details class="group">
        <summary class="cursor-pointer text-xs font-medium text-zinc-500 dark:text-zinc-400 select-none flex items-center gap-1">
          <svg class="w-3 h-3 group-open:rotate-90 transition-transform" viewBox="0 0 20 20" fill="currentColor"><path fill-rule="evenodd" d="M7.21 5.23a.75.75 0 011.06.02l4.24 4.38a.75.75 0 010 1.04l-4.24 4.38a.75.75 0 11-1.08-1.04L10.94 10 7.23 6.27a.75.75 0 01-.02-1.04z"/></svg>
          {{ t.footer }}
        </summary>
        <div class="mt-3 grid sm:grid-cols-2 gap-3">
          <div class="sm:col-span-2">
            <div class="flex justify-between"><label class="field-label">{{ t.footerText }}</label><span class="counter" :class="counterClass(embed.footerText, LIMITS.embedFooterText)">{{ len(embed.footerText) }}/{{ LIMITS.embedFooterText }}</span></div>
            <input class="field-input" v-model="embed.footerText" :class="{ 'is-invalid': len(embed.footerText) > LIMITS.embedFooterText }" />
          </div>
          <div class="sm:col-span-2">
            <label class="field-label">{{ t.footerIconUrl }}</label>
            <input class="field-input" v-model="embed.footerIconUrl" placeholder="https://" />
          </div>
        </div>
      </details>

      <!-- Fields -->
      <div>
        <div class="flex items-center justify-between mb-2">
          <h4 class="text-xs font-semibold uppercase tracking-wide text-zinc-500 dark:text-zinc-400">{{ t.fields }} ({{ embed.fields.length }}/{{ LIMITS.fieldsPerEmbed }})</h4>
          <button class="btn-outline !py-1 !px-2 text-xs" @click="addField" :disabled="embed.fields.length >= LIMITS.fieldsPerEmbed">+ {{ t.addField }}</button>
        </div>
        <div class="space-y-2">
          <div v-for="(f, i) in embed.fields" :key="i" class="rounded-md border border-zinc-200 dark:border-zinc-800 p-3 grid sm:grid-cols-[1fr_2fr_auto_auto] gap-2 items-start">
            <div>
              <div class="flex justify-between"><label class="field-label">{{ t.fieldName }}</label><span class="counter" :class="counterClass(f.name, LIMITS.fieldName)">{{ len(f.name) }}/{{ LIMITS.fieldName }}</span></div>
              <input class="field-input" v-model="f.name" :class="{ 'is-invalid': len(f.name) > LIMITS.fieldName }" />
            </div>
            <div>
              <div class="flex justify-between"><label class="field-label">{{ t.fieldValue }}</label><span class="counter" :class="counterClass(f.value, LIMITS.fieldValue)">{{ len(f.value) }}/{{ LIMITS.fieldValue }}</span></div>
              <input class="field-input" v-model="f.value" :class="{ 'is-invalid': len(f.value) > LIMITS.fieldValue }" />
            </div>
            <label class="flex items-center gap-1.5 text-xs text-zinc-600 dark:text-zinc-400 mt-5">
              <input type="checkbox" v-model="f.inline" class="rounded" /> Inline
            </label>
            <button class="btn-ghost !p-1.5 text-zinc-400 hover:text-red-500 mt-4" @click="removeField(i)" :title="t.removeField">
              <svg class="w-4 h-4" viewBox="0 0 20 20" fill="currentColor"><path d="M5 9.25a.75.75 0 01.75-.75h8.5a.75.75 0 010 1.5h-8.5A.75.75 0 015 9.25z"/></svg>
            </button>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script lang="ts">
import { computed, defineComponent, ref, type PropType } from "vue";
import { LIMITS, embedCharCount, type FormEmbed } from "@/lib/discord";

export default defineComponent({
  name: "EmbedCard",
  props: {
    embed: { type: Object as PropType<FormEmbed>, required: true },
    index: { type: Number, required: true },
    t: { type: Object as PropType<Record<string, string>>, required: true },
  },
  emits: ["remove"],
  setup(props) {
    const collapsed = ref(false);
    const len = (s: string) => (s ? s.length : 0);
    const counterClass = (s: string, max: number) => {
      const n = len(s);
      if (n > max) return "is-error";
      if (n > max * 0.9) return "is-warn";
      return "";
    };
    const totalChars = computed(() => embedCharCount(props.embed));
    const totalClass = computed(() => {
      const n = totalChars.value;
      if (n > LIMITS.embedTotalChars) return "is-error";
      if (n > LIMITS.embedTotalChars * 0.9) return "is-warn";
      return "";
    });

    const addField = () => {
      if (props.embed.fields.length >= LIMITS.fieldsPerEmbed) return;
      props.embed.fields.push({ name: "", value: "", inline: false });
    };
    const removeField = (i: number) => {
      props.embed.fields.splice(i, 1);
    };
    const onColor = (v: string) => {
      props.embed.color = v;
    };

    return {
      collapsed,
      LIMITS,
      len,
      counterClass,
      totalChars,
      totalClass,
      addField,
      removeField,
      onColor,
    };
  },
});
</script>
