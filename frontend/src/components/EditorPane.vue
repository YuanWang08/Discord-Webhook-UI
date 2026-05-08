<template>
  <div class="space-y-5">
    <!-- Section: Content -->
    <section class="card p-4 space-y-3">
      <div class="flex items-center justify-between">
        <h3 class="text-sm font-semibold">{{ t("section.message", "Message") }}</h3>
        <span class="counter" :class="contentClass">
          {{ contentLen }}/{{ LIMITS.content }}
        </span>
      </div>
      <textarea
        v-model="form.content"
        :placeholder="t('content.placeholder', 'What do you want to say?')"
        class="field-input min-h-[100px] resize-y"
        :class="{ 'is-invalid': contentLen > LIMITS.content }"
      ></textarea>
      <div class="grid sm:grid-cols-2 gap-3">
        <div>
          <label class="field-label">{{ t("username.label", "Username override") }}</label>
          <input class="field-input" v-model="form.usernameOverride" :placeholder="settings.defaultUsername || ''" />
        </div>
        <div>
          <label class="field-label">{{ t("avatar.label", "Avatar URL override") }}</label>
          <input class="field-input" v-model="form.avatarOverride" :placeholder="settings.defaultAvatar || 'https://'" />
        </div>
      </div>
      <label class="inline-flex items-center gap-2 text-xs text-zinc-600 dark:text-zinc-400">
        <input type="checkbox" v-model="form.tts" class="rounded" />
        {{ t("tts.label", "TTS (text-to-speech)") }}
      </label>
    </section>

    <!-- Section: Embeds -->
    <section class="card p-4 space-y-3">
      <div class="flex items-center justify-between">
        <h3 class="text-sm font-semibold">
          {{ t("section.embeds", "Embeds") }}
          <span class="text-xs font-normal text-zinc-500">({{ form.embeds.length }}/{{ LIMITS.embedsPerMessage }})</span>
        </h3>
        <span class="counter" :class="embedsTotalClass">
          {{ embedsTotal }}/{{ LIMITS.embedTotalChars }}
        </span>
      </div>
      <div class="space-y-3">
        <EmbedCard
          v-for="(embed, i) in form.embeds"
          :key="embed.id"
          :embed="embed"
          :index="i"
          :t="embedTexts"
          @remove="removeEmbed(i)"
        />
      </div>
      <button
        class="btn-outline w-full justify-center"
        :disabled="form.embeds.length >= LIMITS.embedsPerMessage"
        @click="addEmbed"
      >
        + {{ t("addEmbed", "Add embed") }}
      </button>
    </section>

    <!-- Section: Mentions -->
    <section class="card p-4 space-y-3">
      <h3 class="text-sm font-semibold">{{ t("section.mentions", "Allowed Mentions") }}</h3>
      <p class="text-xs text-zinc-500 dark:text-zinc-400">
        {{ t("mentions.help", "Controls who/what gets pinged. Uncheck a category to silently mention it. Specific role/user IDs further narrow the allowlist.") }}
      </p>
      <div class="flex gap-4 flex-wrap text-xs">
        <label class="inline-flex items-center gap-2"><input type="checkbox" v-model="form.allowedMentionsParseEveryone" class="rounded" /> @everyone / @here</label>
        <label class="inline-flex items-center gap-2"><input type="checkbox" v-model="form.allowedMentionsParseRoles" class="rounded" /> Roles</label>
        <label class="inline-flex items-center gap-2"><input type="checkbox" v-model="form.allowedMentionsParseUsers" class="rounded" /> Users</label>
      </div>
      <div class="grid sm:grid-cols-2 gap-3">
        <div>
          <label class="field-label">{{ t("mentions.roleIds", "Role IDs (comma-separated)") }}</label>
          <input class="field-input" v-model="form.allowedMentionsRoles" placeholder="123456789012345678, ..." />
        </div>
        <div>
          <label class="field-label">{{ t("mentions.userIds", "User IDs (comma-separated)") }}</label>
          <input class="field-input" v-model="form.allowedMentionsUsers" placeholder="123456789012345678, ..." />
        </div>
      </div>
    </section>

    <!-- Section: Advanced -->
    <section class="card p-4 space-y-3">
      <h3 class="text-sm font-semibold">{{ t("section.advanced", "Advanced") }}</h3>
      <div class="grid sm:grid-cols-2 gap-3">
        <div>
          <label class="field-label">{{ t("threadId.label", "Thread ID (post into existing thread)") }}</label>
          <input class="field-input" v-model="form.threadId" placeholder="123456789012345678" :class="{ 'is-invalid': form.threadId && !isSnowflake(form.threadId) }" />
        </div>
        <div>
          <label class="field-label">{{ t("threadName.label", "Thread name (create new thread in forum)") }}</label>
          <input class="field-input" v-model="form.threadName" />
        </div>
      </div>
      <div class="flex gap-4 flex-wrap text-xs">
        <label class="inline-flex items-center gap-2"><input type="checkbox" v-model="form.flagSuppressEmbeds" class="rounded" /> {{ t("flag.suppressEmbeds", "Suppress embeds in linked URLs") }}</label>
        <label class="inline-flex items-center gap-2"><input type="checkbox" v-model="form.flagSuppressNotifications" class="rounded" /> {{ t("flag.silent", "Silent (no notifications)") }}</label>
      </div>
    </section>

    <!-- Section: Components -->
    <ComponentsSection />

    <!-- Section: Attachments -->
    <AttachmentsSection />

    <!-- Section: Poll -->
    <section class="card p-4 space-y-3">
      <div class="flex items-center justify-between">
        <h3 class="text-sm font-semibold">{{ t("section.poll", "Poll") }}</h3>
        <label class="inline-flex items-center gap-2 text-xs">
          <input type="checkbox" v-model="form.poll.enabled" class="rounded" />
          {{ form.poll.enabled ? t("poll.on", "Enabled") : t("poll.off", "Disabled") }}
        </label>
      </div>
      <div v-if="form.poll.enabled" class="space-y-3">
        <div>
          <div class="flex justify-between">
            <label class="field-label">{{ t("poll.question", "Question") }}</label>
            <span class="counter" :class="counterClass(form.poll.question, LIMITS.pollQuestion)">{{ len(form.poll.question) }}/{{ LIMITS.pollQuestion }}</span>
          </div>
          <input class="field-input" v-model="form.poll.question" :class="{ 'is-invalid': len(form.poll.question) > LIMITS.pollQuestion }" />
        </div>
        <div>
          <h4 class="text-xs font-semibold uppercase tracking-wide text-zinc-500 dark:text-zinc-400 mb-2">{{ t("poll.answers", "Answers") }} ({{ form.poll.answers.length }}/{{ LIMITS.pollAnswers }})</h4>
          <div class="space-y-2">
            <div v-for="(a, i) in form.poll.answers" :key="i" class="flex gap-2 items-start">
              <input class="field-input flex-1" v-model="a.text" :placeholder="`Answer ${i + 1}`" :class="{ 'is-invalid': len(a.text) > LIMITS.pollAnswer }" />
              <span class="counter mt-2.5 w-16 text-right" :class="counterClass(a.text, LIMITS.pollAnswer)">{{ len(a.text) }}/{{ LIMITS.pollAnswer }}</span>
              <button class="btn-ghost !p-1.5 text-zinc-400 hover:text-red-500" @click="form.poll.answers.splice(i, 1)" :disabled="form.poll.answers.length <= 1">
                <svg class="w-4 h-4" viewBox="0 0 20 20" fill="currentColor"><path d="M5 9.25a.75.75 0 01.75-.75h8.5a.75.75 0 010 1.5h-8.5A.75.75 0 015 9.25z"/></svg>
              </button>
            </div>
          </div>
          <button class="btn-outline mt-2 !py-1 !px-2 text-xs" @click="addAnswer" :disabled="form.poll.answers.length >= LIMITS.pollAnswers">+ {{ t("poll.addAnswer", "Add answer") }}</button>
        </div>
        <div class="grid sm:grid-cols-2 gap-3">
          <div>
            <label class="field-label">{{ t("poll.duration", "Duration (hours, max 768 = 32d)") }}</label>
            <input type="number" min="1" :max="LIMITS.pollDurationHours" class="field-input" v-model.number="form.poll.durationHours" />
          </div>
          <label class="inline-flex items-center gap-2 text-xs mt-5">
            <input type="checkbox" v-model="form.poll.allowMultiselect" class="rounded" />
            {{ t("poll.multiselect", "Allow multiple selections") }}
          </label>
        </div>
      </div>
    </section>

    <!-- Validation summary -->
    <section v-if="issues.length" class="card p-4 border-red-200 dark:border-red-900/60 bg-red-50/50 dark:bg-red-950/30">
      <h3 class="text-sm font-semibold text-red-700 dark:text-red-300 mb-2">
        {{ t("validation.title", "Issues") }} ({{ issues.length }})
      </h3>
      <ul class="text-xs space-y-1 text-red-700 dark:text-red-300">
        <li v-for="(it, i) in issues" :key="i" class="flex gap-2">
          <span class="font-mono shrink-0" :class="it.level === 'warn' ? 'text-amber-600 dark:text-amber-400' : 'text-red-700 dark:text-red-400'">
            {{ it.level === "warn" ? "WARN" : "ERR" }}
          </span>
          <span class="text-zinc-700 dark:text-zinc-300">
            <span class="font-mono text-zinc-500">{{ it.path }}</span> — {{ it.message }}
          </span>
        </li>
      </ul>
    </section>
  </div>
</template>

<script lang="ts">
import { computed, defineComponent, inject } from "vue";
import EmbedCard from "./EmbedCard.vue";
import ComponentsSection from "./ComponentsSection.vue";
import AttachmentsSection from "./AttachmentsSection.vue";
import {
  LIMITS,
  isSnowflake,
  validate,
  validateAttachments,
  embedsTotalCharCount,
} from "@/lib/discord";
import { StoreKey, UiKey, makeEmbed } from "@/lib/store";

export default defineComponent({
  name: "EditorPane",
  components: { EmbedCard, ComponentsSection, AttachmentsSection },
  setup() {
    const store = inject(StoreKey)!;
    const ui = inject(UiKey, {} as Record<string, any>);

    const form = store.form;
    const settings = store.settings;

    const t = (key: string, fallback: string): string => {
      const editor = (ui && (ui as any).editor) || {};
      const v = key
        .split(".")
        .reduce<any>((acc, k) => (acc ? acc[k] : undefined), editor);
      return v != null && v !== "" ? String(v) : fallback;
    };

    const embedTexts = computed<Record<string, string>>(() => ({
      embed: t("embed.label", "Embed"),
      removeEmbed: t("embed.remove", "Remove embed"),
      title: t("embed.title", "Title"),
      description: t("embed.description", "Description"),
      url: t("embed.url", "Title URL"),
      color: t("embed.color", "Color"),
      clearColor: t("embed.clearColor", "Clear color"),
      timestamp: t("embed.timestamp", "Timestamp"),
      author: t("embed.author", "Author"),
      authorName: t("embed.authorName", "Author name"),
      authorUrl: t("embed.authorUrl", "Author URL"),
      authorIconUrl: t("embed.authorIconUrl", "Author icon URL"),
      footer: t("embed.footer", "Footer"),
      footerText: t("embed.footerText", "Footer text"),
      footerIconUrl: t("embed.footerIconUrl", "Footer icon URL"),
      imageUrl: t("embed.imageUrl", "Image URL"),
      thumbnailUrl: t("embed.thumbnailUrl", "Thumbnail URL"),
      fields: t("embed.fields", "Fields"),
      addField: t("embed.addField", "Add field"),
      removeField: t("embed.removeField", "Remove field"),
      fieldName: t("embed.fieldName", "Name"),
      fieldValue: t("embed.fieldValue", "Value"),
    }));

    const len = (s: string) => (s ? s.length : 0);
    const counterClass = (s: string, max: number) => {
      const n = len(s);
      if (n > max) return "is-error";
      if (n > max * 0.9) return "is-warn";
      return "";
    };

    const contentLen = computed(() => len(form.content));
    const contentClass = computed(() => counterClass(form.content, LIMITS.content));
    const embedsTotal = computed(() => embedsTotalCharCount(form.embeds));
    const embedsTotalClass = computed(() => {
      const n = embedsTotal.value;
      if (n > LIMITS.embedTotalChars) return "is-error";
      if (n > LIMITS.embedTotalChars * 0.9) return "is-warn";
      return "";
    });

    const issues = computed(() => [
      ...validate(form),
      ...validateAttachments(store.attachments.value),
    ]);

    const addEmbed = () => {
      if (form.embeds.length >= LIMITS.embedsPerMessage) return;
      form.embeds.push(makeEmbed());
    };
    const removeEmbed = (i: number) => {
      form.embeds.splice(i, 1);
    };
    const addAnswer = () => {
      if (form.poll.answers.length >= LIMITS.pollAnswers) return;
      form.poll.answers.push({ text: "" });
    };

    return {
      form,
      settings,
      LIMITS,
      t,
      embedTexts,
      len,
      counterClass,
      contentLen,
      contentClass,
      embedsTotal,
      embedsTotalClass,
      issues,
      isSnowflake,
      addEmbed,
      removeEmbed,
      addAnswer,
    };
  },
});
</script>
