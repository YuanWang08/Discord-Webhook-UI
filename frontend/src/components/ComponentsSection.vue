<template>
  <section class="card p-4 space-y-3">
    <div class="flex items-center justify-between">
      <h3 class="text-sm font-semibold">
        {{ t("section.components", "Components") }}
        <span class="text-xs font-normal text-zinc-500">({{ form.components.length }})</span>
      </h3>
      <label class="inline-flex items-center gap-2 text-xs">
        <input type="checkbox" v-model="form.componentsV2" class="rounded" />
        <span :title="t('components.v2Help', 'Components V2: send only components (no content/embeds/poll). Sets IS_COMPONENTS_V2 flag.')">{{ t("components.v2", "Components V2") }}</span>
      </label>
    </div>

    <p v-if="form.componentsV2" class="text-xs text-amber-600 dark:text-amber-400">
      {{ t("components.v2Warning", "V2 mode: content / embeds / poll will be omitted. Recipient client must support Components V2.") }}
    </p>

    <div class="space-y-3">
      <div v-for="(c, i) in form.components" :key="c.id" class="rounded-md border border-zinc-200 dark:border-zinc-800 p-3">
        <!-- Action Row -->
        <template v-if="c.kind === 'action_row'">
          <div class="flex items-center justify-between mb-2">
            <span class="text-xs font-semibold uppercase tracking-wide text-zinc-500">{{ t("components.actionRow", "Action Row") }}</span>
            <button class="btn-ghost !p-1.5 text-zinc-400 hover:text-red-500" @click="remove(i)" :title="t('components.remove', 'Remove')">
              <svg class="w-4 h-4" viewBox="0 0 20 20" fill="currentColor"><path d="M5 9.25a.75.75 0 01.75-.75h8.5a.75.75 0 010 1.5h-8.5A.75.75 0 015 9.25z"/></svg>
            </button>
          </div>
          <div class="space-y-2">
            <div v-for="(b, j) in c.buttons" :key="b.id" class="rounded border border-zinc-200 dark:border-zinc-800 p-2.5 space-y-2">
              <div class="flex items-center gap-2">
                <select class="field-input !w-auto !py-1 !px-2 text-xs" v-model="b.style">
                  <option value="link">🔗 Link</option>
                  <option value="primary">Primary</option>
                  <option value="secondary">Secondary</option>
                  <option value="success">Success</option>
                  <option value="danger">Danger</option>
                </select>
                <input class="field-input !py-1 text-xs flex-1" v-model="b.label" :placeholder="t('components.buttonLabel', 'Button label')" :class="{ 'is-invalid': len(b.label) > LIMITS.buttonLabel }" />
                <span class="counter">{{ len(b.label) }}/{{ LIMITS.buttonLabel }}</span>
                <button class="btn-ghost !p-1.5 text-zinc-400 hover:text-red-500" @click="removeButton(c, j)" :title="t('components.removeButton', 'Remove button')">
                  <svg class="w-4 h-4" viewBox="0 0 20 20" fill="currentColor"><path d="M5 9.25a.75.75 0 01.75-.75h8.5a.75.75 0 010 1.5h-8.5A.75.75 0 015 9.25z"/></svg>
                </button>
              </div>
              <div v-if="b.style === 'link'">
                <input class="field-input !py-1 text-xs" v-model="b.url" placeholder="https://" />
              </div>
              <div v-else class="space-y-1">
                <input class="field-input !py-1 text-xs" v-model="b.customId" :placeholder="t('components.customId', 'custom_id (your app handles this)')" :class="{ 'is-invalid': len(b.customId) > LIMITS.buttonCustomId }" />
                <p class="text-[11px] text-amber-600 dark:text-amber-400">⚠ {{ t("components.appOnlyWarning", "Non-link buttons require an application-owned webhook to handle clicks.") }}</p>
              </div>
              <label class="inline-flex items-center gap-1.5 text-xs">
                <input type="checkbox" v-model="b.disabled" class="rounded" /> {{ t("components.disabled", "Disabled") }}
              </label>
            </div>
            <button class="btn-outline !py-1 !px-2 text-xs" @click="addButton(c)" :disabled="c.buttons.length >= LIMITS.buttonsPerActionRow">
              + {{ t("components.addButton", "Add button") }} ({{ c.buttons.length }}/{{ LIMITS.buttonsPerActionRow }})
            </button>
          </div>
        </template>

        <!-- Text Display (CV2) -->
        <template v-else-if="c.kind === 'text_display'">
          <div class="flex items-center justify-between mb-2">
            <span class="text-xs font-semibold uppercase tracking-wide text-zinc-500">{{ t("components.textDisplay", "Text Display") }} <span class="text-amber-500">V2</span></span>
            <div class="flex items-center gap-2">
              <span class="counter" :class="counterClass(c.content, LIMITS.textDisplayContent)">{{ len(c.content) }}/{{ LIMITS.textDisplayContent }}</span>
              <button class="btn-ghost !p-1.5 text-zinc-400 hover:text-red-500" @click="remove(i)">
                <svg class="w-4 h-4" viewBox="0 0 20 20" fill="currentColor"><path d="M5 9.25a.75.75 0 01.75-.75h8.5a.75.75 0 010 1.5h-8.5A.75.75 0 015 9.25z"/></svg>
              </button>
            </div>
          </div>
          <textarea class="field-input min-h-[80px] resize-y" v-model="c.content" :placeholder="t('components.textDisplayPh', 'Markdown text…')" :class="{ 'is-invalid': len(c.content) > LIMITS.textDisplayContent }"></textarea>
        </template>

        <!-- Separator (CV2) -->
        <template v-else-if="c.kind === 'separator'">
          <div class="flex items-center justify-between">
            <span class="text-xs font-semibold uppercase tracking-wide text-zinc-500">{{ t("components.separator", "Separator") }} <span class="text-amber-500">V2</span></span>
            <div class="flex items-center gap-3 text-xs">
              <label class="inline-flex items-center gap-1.5"><input type="checkbox" v-model="c.divider" class="rounded" /> {{ t("components.divider", "Show line") }}</label>
              <select v-model.number="c.spacing" class="field-input !w-auto !py-1 !px-2 text-xs">
                <option :value="1">{{ t("components.spacingSmall", "Small spacing") }}</option>
                <option :value="2">{{ t("components.spacingLarge", "Large spacing") }}</option>
              </select>
              <button class="btn-ghost !p-1.5 text-zinc-400 hover:text-red-500" @click="remove(i)">
                <svg class="w-4 h-4" viewBox="0 0 20 20" fill="currentColor"><path d="M5 9.25a.75.75 0 01.75-.75h8.5a.75.75 0 010 1.5h-8.5A.75.75 0 015 9.25z"/></svg>
              </button>
            </div>
          </div>
        </template>
      </div>
    </div>

    <div class="flex flex-wrap gap-2">
      <button class="btn-outline !py-1.5 !px-3 text-xs" @click="addRow">+ {{ t("components.addActionRow", "Action Row") }}</button>
      <button v-if="form.componentsV2" class="btn-outline !py-1.5 !px-3 text-xs" @click="addText">+ {{ t("components.addTextDisplay", "Text Display") }}</button>
      <button v-if="form.componentsV2" class="btn-outline !py-1.5 !px-3 text-xs" @click="addSep">+ {{ t("components.addSeparator", "Separator") }}</button>
    </div>
  </section>
</template>

<script lang="ts">
import { defineComponent, inject } from "vue";
import {
  LIMITS,
  type FormComponent,
} from "@/lib/discord";
import {
  StoreKey,
  UiKey,
  makeActionRow,
  makeButton,
  makeSeparator,
  makeTextDisplay,
} from "@/lib/store";

export default defineComponent({
  name: "ComponentsSection",
  setup() {
    const store = inject(StoreKey)!;
    const ui = inject(UiKey, {} as Record<string, any>);
    const form = store.form;

    const t = (key: string, fallback: string) => {
      const v = key
        .split(".")
        .reduce<any>((acc, k) => (acc ? acc[k] : undefined), ui);
      return v != null && v !== "" ? String(v) : fallback;
    };

    const len = (s: string) => (s ? s.length : 0);
    const counterClass = (s: string, max: number) => {
      const n = len(s);
      if (n > max) return "is-error";
      if (n > max * 0.9) return "is-warn";
      return "";
    };

    const addRow = () => form.components.push(makeActionRow());
    const addText = () => form.components.push(makeTextDisplay());
    const addSep = () => form.components.push(makeSeparator());
    const remove = (i: number) => form.components.splice(i, 1);
    const addButton = (c: FormComponent) => {
      if (c.kind !== "action_row") return;
      if (c.buttons.length >= LIMITS.buttonsPerActionRow) return;
      c.buttons.push(makeButton());
    };
    const removeButton = (c: FormComponent, j: number) => {
      if (c.kind !== "action_row") return;
      c.buttons.splice(j, 1);
    };

    return {
      form,
      LIMITS,
      t,
      len,
      counterClass,
      addRow,
      addText,
      addSep,
      remove,
      addButton,
      removeButton,
    };
  },
});
</script>
