import { reactive, ref, watch, type InjectionKey, type Ref } from "vue";
import {
  BUTTON_STYLES,
  buildPayload,
  type ButtonStyle,
  type FormAttachment,
  type FormButton,
  type FormComponent,
  type FormEmbed,
  type FormState,
} from "./discord";

// ---- Storage keys ----
const SETTINGS_KEY = "dc-webhook-ui:settings";
const FORM_KEY = "dc-webhook-ui:form";
const THEME_KEY = "dc-webhook-ui:theme";

// ---- Settings (webhook URL + defaults) ----

export interface SettingsState {
  webhookUrl: string;
  defaultUsername: string;
  defaultAvatar: string;
}

// ---- Theme ----

export type ThemeMode = "light" | "dark" | "system";

function applyTheme(mode: ThemeMode) {
  const prefersDark =
    typeof window !== "undefined" &&
    window.matchMedia &&
    window.matchMedia("(prefers-color-scheme: dark)").matches;
  const isDark = mode === "dark" || (mode === "system" && prefersDark);
  if (typeof document !== "undefined") {
    document.documentElement.classList.toggle("dark", isDark);
  }
}

// ---- Toast ----

export interface ToastItem {
  id: number;
  level: "success" | "error" | "warn" | "info";
  title: string;
  body?: string[];
  ttl?: number;
}

let toastSeq = 0;

// ---- Form factory ----

export function makeEmbed(): FormEmbed {
  return {
    id: `e_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    title: "",
    description: "",
    url: "",
    timestamp: "",
    color: "",
    footerText: "",
    footerIconUrl: "",
    authorName: "",
    authorUrl: "",
    authorIconUrl: "",
    imageUrl: "",
    thumbnailUrl: "",
    fields: [],
  };
}

export function makeForm(): FormState {
  return {
    content: "",
    usernameOverride: "",
    avatarOverride: "",
    tts: false,
    flagSuppressEmbeds: false,
    flagSuppressNotifications: false,
    threadName: "",
    threadId: "",
    allowedMentionsParseEveryone: true,
    allowedMentionsParseRoles: true,
    allowedMentionsParseUsers: true,
    allowedMentionsRoles: "",
    allowedMentionsUsers: "",
    embeds: [],
    poll: {
      enabled: false,
      question: "",
      answers: [{ text: "" }, { text: "" }],
      durationHours: 24,
      allowMultiselect: false,
    },
    components: [],
    componentsV2: false,
  };
}

const newId = (prefix: string) =>
  `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;

export function makeButton(): FormButton {
  return {
    id: newId("b"),
    style: "link",
    label: "",
    url: "",
    customId: "",
    disabled: false,
  };
}

export function makeActionRow(): FormComponent {
  return { kind: "action_row", id: newId("ar"), buttons: [makeButton()] };
}

export function makeTextDisplay(): FormComponent {
  return { kind: "text_display", id: newId("td"), content: "" };
}

export function makeSeparator(): FormComponent {
  return { kind: "separator", id: newId("sep"), divider: true, spacing: 1 };
}

export function makeAttachment(file: File): FormAttachment {
  return { id: newId("at"), file, description: "" };
}

// ---- Persistence helpers ----

function loadJson<T>(key: string): T | null {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return null;
    return JSON.parse(raw) as T;
  } catch {
    return null;
  }
}
function saveJson(key: string, value: unknown) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* ignore */
  }
}

// ---- Store ----

export interface AppStore {
  settings: SettingsState;
  defaults: SettingsState;
  form: FormState;
  attachments: Ref<FormAttachment[]>;
  theme: Ref<ThemeMode>;
  toasts: Ref<ToastItem[]>;
  showToast: (t: Omit<ToastItem, "id">) => number;
  dismissToast: (id: number) => void;
  resetSettingsToDefaults: () => void;
  resetFormToBlank: () => void;
  addAttachments: (files: FileList | File[]) => void;
  removeAttachment: (id: string) => void;
  clearAttachments: () => void;
  importPayloadJson: (raw: string) => { ok: boolean; error?: string };
  exportPayloadJson: () => string;
  setTheme: (m: ThemeMode) => void;
}

export const StoreKey: InjectionKey<AppStore> = Symbol("AppStore");
export const UiKey: InjectionKey<Record<string, any>> = Symbol("Ui");

export function createStore(config: {
  webhook?: { url?: string; username?: string; avatar?: string };
}): AppStore {
  const defaults: SettingsState = {
    webhookUrl: config.webhook?.url ?? "",
    defaultUsername: config.webhook?.username ?? "",
    defaultAvatar: config.webhook?.avatar ?? "",
  };

  const storedSettings = loadJson<Partial<SettingsState>>(SETTINGS_KEY) ?? {};
  const settings = reactive<SettingsState>({
    webhookUrl: storedSettings.webhookUrl ?? defaults.webhookUrl,
    defaultUsername: storedSettings.defaultUsername ?? defaults.defaultUsername,
    defaultAvatar: storedSettings.defaultAvatar ?? defaults.defaultAvatar,
  });

  const storedForm = loadJson<Partial<FormState>>(FORM_KEY);
  const form = reactive<FormState>({ ...makeForm(), ...(storedForm ?? {}) });
  // Ensure shape for fields added in newer versions
  if (!form.poll) form.poll = makeForm().poll;
  if (!Array.isArray(form.poll.answers) || form.poll.answers.length === 0) {
    form.poll.answers = [{ text: "" }, { text: "" }];
  }
  if (!Array.isArray(form.components)) form.components = [];
  if (typeof form.componentsV2 !== "boolean") form.componentsV2 = false;

  const attachments = ref<FormAttachment[]>([]);

  const theme = ref<ThemeMode>(
    (loadJson<ThemeMode>(THEME_KEY) as ThemeMode) || "system"
  );
  applyTheme(theme.value);

  // React to system theme changes when in "system" mode
  if (typeof window !== "undefined" && window.matchMedia) {
    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    mq.addEventListener?.("change", () => {
      if (theme.value === "system") applyTheme("system");
    });
  }

  const toasts = ref<ToastItem[]>([]);
  const showToast = (t: Omit<ToastItem, "id">): number => {
    const id = ++toastSeq;
    const item: ToastItem = { ttl: 5000, ...t, id };
    toasts.value.push(item);
    if (item.ttl && item.ttl > 0) {
      setTimeout(() => dismissToast(id), item.ttl);
    }
    return id;
  };
  const dismissToast = (id: number) => {
    toasts.value = toasts.value.filter((x) => x.id !== id);
  };

  // Persist
  watch(
    settings,
    (v) => saveJson(SETTINGS_KEY, v),
    { deep: true }
  );
  watch(form, (v) => saveJson(FORM_KEY, v), { deep: true });
  watch(theme, (v) => {
    saveJson(THEME_KEY, v);
    applyTheme(v);
  });

  const resetSettingsToDefaults = () => {
    settings.webhookUrl = defaults.webhookUrl;
    settings.defaultUsername = defaults.defaultUsername;
    settings.defaultAvatar = defaults.defaultAvatar;
    try {
      localStorage.removeItem(SETTINGS_KEY);
    } catch {
      /* ignore */
    }
  };

  const resetFormToBlank = () => {
    const blank = makeForm();
    Object.assign(form, blank);
    attachments.value = [];
    try {
      localStorage.removeItem(FORM_KEY);
    } catch {
      /* ignore */
    }
  };

  const addAttachments = (files: FileList | File[]) => {
    const arr = Array.from(files);
    for (const f of arr) {
      attachments.value.push(makeAttachment(f));
    }
  };
  const removeAttachment = (id: string) => {
    attachments.value = attachments.value.filter((a) => a.id !== id);
  };
  const clearAttachments = () => {
    attachments.value = [];
  };

  const importPayloadJson = (raw: string) => {
    let parsed: any;
    try {
      parsed = JSON.parse(raw);
    } catch (e: any) {
      return { ok: false, error: `Invalid JSON: ${e.message}` };
    }
    if (!parsed || typeof parsed !== "object")
      return { ok: false, error: "JSON must be an object." };

    const blank = makeForm();
    blank.content = String(parsed.content ?? "");
    blank.usernameOverride = String(parsed.username ?? "");
    blank.avatarOverride = String(parsed.avatar_url ?? "");
    blank.tts = !!parsed.tts;
    blank.threadName = String(parsed.thread_name ?? "");
    if (typeof parsed.flags === "number") {
      blank.flagSuppressEmbeds = !!(parsed.flags & 4);
      blank.flagSuppressNotifications = !!(parsed.flags & 4096);
    }
    if (parsed.allowed_mentions && typeof parsed.allowed_mentions === "object") {
      const am = parsed.allowed_mentions;
      const parse: string[] = Array.isArray(am.parse) ? am.parse : [];
      blank.allowedMentionsParseEveryone = parse.includes("everyone");
      blank.allowedMentionsParseRoles = parse.includes("roles");
      blank.allowedMentionsParseUsers = parse.includes("users");
      blank.allowedMentionsRoles = Array.isArray(am.roles)
        ? am.roles.join(",")
        : "";
      blank.allowedMentionsUsers = Array.isArray(am.users)
        ? am.users.join(",")
        : "";
    }
    if (Array.isArray(parsed.embeds)) {
      blank.embeds = parsed.embeds.slice(0, 10).map((e: any) => {
        const embed = makeEmbed();
        embed.title = String(e?.title ?? "");
        embed.description = String(e?.description ?? "");
        embed.url = String(e?.url ?? "");
        if (e?.timestamp) {
          // Convert ISO to datetime-local
          const d = new Date(e.timestamp);
          if (!isNaN(d.getTime())) {
            const pad = (n: number) => String(n).padStart(2, "0");
            embed.timestamp = `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
          }
        }
        if (typeof e?.color === "number") {
          embed.color = "#" + e.color.toString(16).padStart(6, "0");
        }
        embed.footerText = String(e?.footer?.text ?? "");
        embed.footerIconUrl = String(e?.footer?.icon_url ?? "");
        embed.authorName = String(e?.author?.name ?? "");
        embed.authorUrl = String(e?.author?.url ?? "");
        embed.authorIconUrl = String(e?.author?.icon_url ?? "");
        embed.imageUrl = String(e?.image?.url ?? "");
        embed.thumbnailUrl = String(e?.thumbnail?.url ?? "");
        embed.fields = Array.isArray(e?.fields)
          ? e.fields.slice(0, 25).map((f: any) => ({
              name: String(f?.name ?? ""),
              value: String(f?.value ?? ""),
              inline: !!f?.inline,
            }))
          : [];
        return embed;
      });
    }
    if (parsed.poll && typeof parsed.poll === "object") {
      blank.poll.enabled = true;
      blank.poll.question = String(parsed.poll.question?.text ?? "");
      blank.poll.answers = Array.isArray(parsed.poll.answers)
        ? parsed.poll.answers
            .slice(0, 10)
            .map((a: any) => ({ text: String(a?.poll_media?.text ?? "") }))
        : [{ text: "" }, { text: "" }];
      blank.poll.durationHours = Number(parsed.poll.duration ?? 24) || 24;
      blank.poll.allowMultiselect = !!parsed.poll.allow_multiselect;
    }
    if (typeof parsed.flags === "number") {
      blank.componentsV2 = !!(parsed.flags & 32768);
    }
    if (Array.isArray(parsed.components)) {
      const styleByCode: Record<number, ButtonStyle> = {};
      for (const k of Object.keys(BUTTON_STYLES) as ButtonStyle[]) {
        styleByCode[BUTTON_STYLES[k]] = k;
      }
      blank.components = parsed.components
        .slice(0, 40)
        .map((c: any) => {
          if (c?.type === 1) {
            const ar = makeActionRow();
            (ar as any).buttons = Array.isArray(c.components)
              ? c.components.slice(0, 5).map((b: any) => {
                  const btn = makeButton();
                  btn.style = styleByCode[Number(b?.style)] || "link";
                  btn.label = String(b?.label ?? "");
                  btn.url = String(b?.url ?? "");
                  btn.customId = String(b?.custom_id ?? "");
                  btn.disabled = !!b?.disabled;
                  return btn;
                })
              : [];
            return ar;
          }
          if (c?.type === 10) {
            const td = makeTextDisplay();
            (td as any).content = String(c?.content ?? "");
            return td;
          }
          if (c?.type === 14) {
            const sep = makeSeparator();
            (sep as any).divider = c?.divider !== false;
            (sep as any).spacing = c?.spacing === 2 ? 2 : 1;
            return sep;
          }
          return null;
        })
        .filter((x: any) => x != null);
    }
    Object.assign(form, blank);
    return { ok: true };
  };

  const exportPayloadJson = (): string =>
    JSON.stringify(buildPayload(form, attachments.value), null, 2);

  const setTheme = (m: ThemeMode) => {
    theme.value = m;
  };

  return {
    settings,
    defaults,
    form,
    attachments,
    theme,
    toasts,
    showToast,
    dismissToast,
    resetSettingsToDefaults,
    resetFormToBlank,
    addAttachments,
    removeAttachment,
    clearAttachments,
    importPayloadJson,
    exportPayloadJson,
    setTheme,
  };
}
