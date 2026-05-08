// Pure helpers for Discord Webhook payload building, validation, and error formatting.
// No Vue dependencies — kept framework-free so it's easy to test or reuse.

export const LIMITS = {
  content: 2000,
  embedTitle: 256,
  embedDescription: 4096,
  embedFooterText: 2048,
  embedAuthorName: 256,
  fieldName: 256,
  fieldValue: 1024,
  fieldsPerEmbed: 25,
  embedsPerMessage: 10,
  embedTotalChars: 6000,
  username: 80,
  pollQuestion: 300,
  pollAnswer: 55,
  pollAnswers: 10,
  pollDurationHours: 32 * 24, // 32 days
  // Attachments (Discord default: 25 MB total, 10 files)
  attachmentsMax: 10,
  attachmentTotalBytes: 25 * 1024 * 1024,
  attachmentDescription: 1024,
  // Components
  actionRowsPerMessage: 5,
  buttonsPerActionRow: 5,
  buttonLabel: 80,
  buttonCustomId: 100,
  textDisplayContent: 4000,
  componentsV2Total: 40,
} as const;

export const FLAGS = {
  SUPPRESS_EMBEDS: 1 << 2,
  SUPPRESS_NOTIFICATIONS: 1 << 12,
  IS_COMPONENTS_V2: 1 << 15,
} as const;

export const COMPONENT_TYPES = {
  ACTION_ROW: 1,
  BUTTON: 2,
  TEXT_DISPLAY: 10,
  SEPARATOR: 14,
} as const;

export const BUTTON_STYLES = {
  primary: 1,
  secondary: 2,
  success: 3,
  danger: 4,
  link: 5,
} as const;

export type ButtonStyle = keyof typeof BUTTON_STYLES;

export interface FormButton {
  id: string;
  style: ButtonStyle;
  label: string;
  url: string;
  customId: string;
  disabled: boolean;
}

export type FormComponent =
  | {
      kind: "action_row";
      id: string;
      buttons: FormButton[];
    }
  | {
      kind: "text_display";
      id: string;
      content: string;
    }
  | {
      kind: "separator";
      id: string;
      divider: boolean;
      spacing: 1 | 2;
    };

export interface FormAttachment {
  id: string;
  file: File;
  description: string;
}

export interface FormField {
  name: string;
  value: string;
  inline: boolean;
}

export interface FormEmbed {
  id: string; // local-only key for v-for
  title: string;
  description: string;
  url: string;
  timestamp: string; // datetime-local string from input; "" means none
  color: string; // hex string "#rrggbb" or ""
  footerText: string;
  footerIconUrl: string;
  authorName: string;
  authorUrl: string;
  authorIconUrl: string;
  imageUrl: string;
  thumbnailUrl: string;
  fields: FormField[];
}

export interface FormPollAnswer {
  text: string;
}

export interface FormPoll {
  enabled: boolean;
  question: string;
  answers: FormPollAnswer[];
  durationHours: number;
  allowMultiselect: boolean;
}

export interface FormState {
  content: string;
  usernameOverride: string;
  avatarOverride: string;
  tts: boolean;
  flagSuppressEmbeds: boolean;
  flagSuppressNotifications: boolean;
  threadName: string;
  threadId: string;
  allowedMentionsParseEveryone: boolean;
  allowedMentionsParseRoles: boolean;
  allowedMentionsParseUsers: boolean;
  allowedMentionsRoles: string;
  allowedMentionsUsers: string;
  embeds: FormEmbed[];
  poll: FormPoll;
  components: FormComponent[];
  componentsV2: boolean;
}

// ---- URL / parsing ----

export function parseWebhookUrl(
  url: string
): { id: string; token: string } | null {
  if (!url) return null;
  const m = url
    .trim()
    .match(
      /^https?:\/\/(?:canary\.|ptb\.)?discord(?:app)?\.com\/api\/webhooks\/(\d{17,20})\/([\w-]+)\/?$/
    );
  if (!m) return null;
  return { id: m[1], token: m[2] };
}

export function isLikelyHttpUrl(s: string): boolean {
  if (!s) return false;
  try {
    const u = new URL(s);
    return u.protocol === "http:" || u.protocol === "https:";
  } catch {
    return false;
  }
}

export function isSnowflake(s: string): boolean {
  return /^\d{17,20}$/.test(s);
}

export function parseSnowflakeList(s: string): {
  valid: string[];
  invalid: string[];
} {
  const valid: string[] = [];
  const invalid: string[] = [];
  for (const raw of (s || "").split(/[\s,]+/)) {
    const t = raw.trim();
    if (!t) continue;
    if (isSnowflake(t)) valid.push(t);
    else invalid.push(t);
  }
  return { valid, invalid };
}

// ---- Color ----

export function hexToInt(hex: string): number | null {
  if (!hex) return null;
  const m = hex.trim().match(/^#?([0-9a-fA-F]{6})$/);
  if (!m) return null;
  return parseInt(m[1], 16);
}

export function intToHex(n: number | null | undefined): string {
  if (n == null) return "";
  return "#" + n.toString(16).padStart(6, "0");
}

// ---- Timestamp ----

export function localDatetimeToIso(local: string): string | null {
  if (!local) return null;
  const d = new Date(local);
  if (isNaN(d.getTime())) return null;
  return d.toISOString();
}

// ---- Counting ----

function len(s: string | undefined | null): number {
  return s ? s.length : 0;
}

export function embedCharCount(e: FormEmbed): number {
  let n = 0;
  n += len(e.title);
  n += len(e.description);
  n += len(e.footerText);
  n += len(e.authorName);
  for (const f of e.fields) {
    n += len(f.name);
    n += len(f.value);
  }
  return n;
}

export function embedsTotalCharCount(embeds: FormEmbed[]): number {
  return embeds.reduce((sum, e) => sum + embedCharCount(e), 0);
}

// ---- Validation ----

export interface ValidationIssue {
  level: "error" | "warn";
  path: string;
  message: string;
}

export function validate(form: FormState): ValidationIssue[] {
  const issues: ValidationIssue[] = [];
  const push = (
    level: ValidationIssue["level"],
    path: string,
    message: string
  ) => issues.push({ level, path, message });

  // Must have something to send
  const hasContent = form.content.trim().length > 0;
  const hasEmbeds = form.embeds.length > 0;
  const hasPoll =
    form.poll.enabled &&
    form.poll.question.trim().length > 0 &&
    form.poll.answers.some((a) => a.text.trim().length > 0);
  const hasComponents = form.components.length > 0;
  if (!hasContent && !hasEmbeds && !hasPoll && !hasComponents) {
    push(
      "error",
      "message",
      "Message must contain content, an embed, a poll, or components."
    );
  }
  if (form.componentsV2 && (hasContent || hasEmbeds || hasPoll)) {
    push(
      "error",
      "components",
      "Components V2 messages cannot contain content, embeds, or polls."
    );
  }

  if (len(form.content) > LIMITS.content) {
    push(
      "error",
      "content",
      `Content is ${len(form.content)}/${LIMITS.content} characters.`
    );
  }
  if (len(form.usernameOverride) > LIMITS.username) {
    push(
      "error",
      "username",
      `Username override is ${len(form.usernameOverride)}/${LIMITS.username}.`
    );
  }
  if (form.avatarOverride && !isLikelyHttpUrl(form.avatarOverride)) {
    push("warn", "avatar_url", "Avatar URL doesn't look like a valid http(s) URL.");
  }
  if (form.threadId && !isSnowflake(form.threadId)) {
    push("error", "thread_id", "Thread ID must be a 17-20 digit snowflake.");
  }

  if (form.embeds.length > LIMITS.embedsPerMessage) {
    push(
      "error",
      "embeds",
      `Too many embeds: ${form.embeds.length}/${LIMITS.embedsPerMessage}.`
    );
  }

  const totalChars = embedsTotalCharCount(form.embeds);
  if (totalChars > LIMITS.embedTotalChars) {
    push(
      "error",
      "embeds",
      `Total embed text is ${totalChars}/${LIMITS.embedTotalChars} characters.`
    );
  }

  form.embeds.forEach((e, i) => {
    const p = `embeds[${i}]`;
    if (len(e.title) > LIMITS.embedTitle)
      push("error", `${p}.title`, `Title ${len(e.title)}/${LIMITS.embedTitle}.`);
    if (len(e.description) > LIMITS.embedDescription)
      push(
        "error",
        `${p}.description`,
        `Description ${len(e.description)}/${LIMITS.embedDescription}.`
      );
    if (len(e.footerText) > LIMITS.embedFooterText)
      push(
        "error",
        `${p}.footer.text`,
        `Footer ${len(e.footerText)}/${LIMITS.embedFooterText}.`
      );
    if (len(e.authorName) > LIMITS.embedAuthorName)
      push(
        "error",
        `${p}.author.name`,
        `Author name ${len(e.authorName)}/${LIMITS.embedAuthorName}.`
      );
    if (e.color && hexToInt(e.color) == null)
      push("error", `${p}.color`, `Color must be a 6-digit hex like #5865F2.`);
    if (e.timestamp && localDatetimeToIso(e.timestamp) == null)
      push("error", `${p}.timestamp`, `Timestamp is not a valid date.`);
    for (const [field, url] of [
      ["url", e.url],
      ["image.url", e.imageUrl],
      ["thumbnail.url", e.thumbnailUrl],
      ["footer.icon_url", e.footerIconUrl],
      ["author.url", e.authorUrl],
      ["author.icon_url", e.authorIconUrl],
    ] as const) {
      if (url && !isLikelyHttpUrl(url))
        push("warn", `${p}.${field}`, `${field} isn't a valid http(s) URL.`);
    }
    if (e.fields.length > LIMITS.fieldsPerEmbed) {
      push(
        "error",
        `${p}.fields`,
        `Too many fields: ${e.fields.length}/${LIMITS.fieldsPerEmbed}.`
      );
    }
    e.fields.forEach((f, j) => {
      const fp = `${p}.fields[${j}]`;
      const filledOne = (f.name && !f.value) || (!f.name && f.value);
      if (filledOne)
        push("warn", fp, "Field has only name or only value — both are required.");
      if (len(f.name) > LIMITS.fieldName)
        push("error", `${fp}.name`, `Name ${len(f.name)}/${LIMITS.fieldName}.`);
      if (len(f.value) > LIMITS.fieldValue)
        push(
          "error",
          `${fp}.value`,
          `Value ${len(f.value)}/${LIMITS.fieldValue}.`
        );
    });
  });

  // allowed mentions snowflakes
  const rolesParse = parseSnowflakeList(form.allowedMentionsRoles);
  if (rolesParse.invalid.length)
    push(
      "error",
      "allowed_mentions.roles",
      `Not snowflakes: ${rolesParse.invalid.join(", ")}.`
    );
  const usersParse = parseSnowflakeList(form.allowedMentionsUsers);
  if (usersParse.invalid.length)
    push(
      "error",
      "allowed_mentions.users",
      `Not snowflakes: ${usersParse.invalid.join(", ")}.`
    );

  if (form.poll.enabled) {
    if (!form.poll.question.trim())
      push("error", "poll.question", "Poll question is required.");
    if (len(form.poll.question) > LIMITS.pollQuestion)
      push(
        "error",
        "poll.question",
        `Question ${len(form.poll.question)}/${LIMITS.pollQuestion}.`
      );
    const filled = form.poll.answers.filter((a) => a.text.trim());
    if (filled.length < 1)
      push("error", "poll.answers", "Poll needs at least one answer.");
    if (form.poll.answers.length > LIMITS.pollAnswers)
      push(
        "error",
        "poll.answers",
        `Too many answers: ${form.poll.answers.length}/${LIMITS.pollAnswers}.`
      );
    form.poll.answers.forEach((a, i) => {
      if (len(a.text) > LIMITS.pollAnswer)
        push(
          "error",
          `poll.answers[${i}]`,
          `Answer ${len(a.text)}/${LIMITS.pollAnswer}.`
        );
    });
    if (
      form.poll.durationHours <= 0 ||
      form.poll.durationHours > LIMITS.pollDurationHours
    )
      push(
        "error",
        "poll.duration",
        `Duration must be 1–${LIMITS.pollDurationHours} hours.`
      );
  }

  // Components
  const actionRows = form.components.filter((c) => c.kind === "action_row");
  if (actionRows.length > LIMITS.actionRowsPerMessage) {
    push(
      "error",
      "components",
      `Too many action rows: ${actionRows.length}/${LIMITS.actionRowsPerMessage}.`
    );
  }
  const cv2Components = form.components.filter(
    (c) => c.kind === "text_display" || c.kind === "separator"
  );
  if (cv2Components.length > 0 && !form.componentsV2) {
    push(
      "error",
      "components",
      "Text Display / Separator components require the Components V2 toggle."
    );
  }
  if (form.components.length > LIMITS.componentsV2Total) {
    push(
      "error",
      "components",
      `Too many components: ${form.components.length}/${LIMITS.componentsV2Total}.`
    );
  }

  form.components.forEach((c, i) => {
    const p = `components[${i}]`;
    if (c.kind === "action_row") {
      if (c.buttons.length === 0)
        push("warn", p, "Action row has no buttons.");
      if (c.buttons.length > LIMITS.buttonsPerActionRow)
        push(
          "error",
          p,
          `Too many buttons: ${c.buttons.length}/${LIMITS.buttonsPerActionRow}.`
        );
      c.buttons.forEach((b, j) => {
        const bp = `${p}.buttons[${j}]`;
        if (!b.label && b.style !== "link")
          push("warn", `${bp}.label`, "Button label is required.");
        if (len(b.label) > LIMITS.buttonLabel)
          push(
            "error",
            `${bp}.label`,
            `Label ${len(b.label)}/${LIMITS.buttonLabel}.`
          );
        if (b.style === "link") {
          if (!b.url)
            push("error", `${bp}.url`, "Link button requires a URL.");
          else if (!isLikelyHttpUrl(b.url))
            push("warn", `${bp}.url`, "URL doesn't look valid.");
        } else {
          if (!b.customId)
            push(
              "error",
              `${bp}.custom_id`,
              "Non-link buttons require a custom_id."
            );
          if (len(b.customId) > LIMITS.buttonCustomId)
            push(
              "error",
              `${bp}.custom_id`,
              `custom_id ${len(b.customId)}/${LIMITS.buttonCustomId}.`
            );
          push(
            "warn",
            bp,
            "Non-link buttons need an application-owned webhook to handle interactions."
          );
        }
      });
    }
    if (c.kind === "text_display") {
      if (!c.content.trim())
        push("error", `${p}.content`, "Text Display cannot be empty.");
      if (len(c.content) > LIMITS.textDisplayContent)
        push(
          "error",
          `${p}.content`,
          `Content ${len(c.content)}/${LIMITS.textDisplayContent}.`
        );
    }
  });

  return issues;
}

export interface AttachmentValidationIssue extends ValidationIssue {}

export function validateAttachments(
  attachments: FormAttachment[]
): ValidationIssue[] {
  const issues: ValidationIssue[] = [];
  if (attachments.length > LIMITS.attachmentsMax)
    issues.push({
      level: "error",
      path: "attachments",
      message: `Too many files: ${attachments.length}/${LIMITS.attachmentsMax}.`,
    });
  const totalBytes = attachments.reduce((s, a) => s + a.file.size, 0);
  if (totalBytes > LIMITS.attachmentTotalBytes)
    issues.push({
      level: "error",
      path: "attachments",
      message: `Total size ${(totalBytes / 1024 / 1024).toFixed(1)}MB exceeds 25MB.`,
    });
  attachments.forEach((a, i) => {
    if (len(a.description) > LIMITS.attachmentDescription)
      issues.push({
        level: "error",
        path: `attachments[${i}].description`,
        message: `Description ${len(a.description)}/${LIMITS.attachmentDescription}.`,
      });
  });
  return issues;
}

// ---- Payload builder ----

function clean<T extends Record<string, unknown>>(o: T): Partial<T> {
  const r: Record<string, unknown> = {};
  for (const k in o) {
    const v = o[k];
    if (v == null) continue;
    if (typeof v === "string" && v === "") continue;
    if (Array.isArray(v) && v.length === 0) continue;
    if (typeof v === "object" && !Array.isArray(v)) {
      const cleaned = clean(v as Record<string, unknown>);
      if (Object.keys(cleaned).length > 0) r[k] = cleaned;
      continue;
    }
    r[k] = v;
  }
  return r as Partial<T>;
}

function buildComponents(form: FormState): unknown[] {
  return form.components
    .map((c) => {
      if (c.kind === "action_row") {
        const buttons = c.buttons.map((b) => {
          const obj: Record<string, unknown> = {
            type: COMPONENT_TYPES.BUTTON,
            style: BUTTON_STYLES[b.style],
            label: b.label || undefined,
            disabled: b.disabled || undefined,
          };
          if (b.style === "link") obj.url = b.url || undefined;
          else obj.custom_id = b.customId || undefined;
          return clean(obj);
        });
        return { type: COMPONENT_TYPES.ACTION_ROW, components: buttons };
      }
      if (c.kind === "text_display") {
        return { type: COMPONENT_TYPES.TEXT_DISPLAY, content: c.content };
      }
      if (c.kind === "separator") {
        return {
          type: COMPONENT_TYPES.SEPARATOR,
          divider: c.divider,
          spacing: c.spacing,
        };
      }
      return null;
    })
    .filter((x) => x != null);
}

export function buildPayload(
  form: FormState,
  attachments: FormAttachment[] = []
): Record<string, unknown> {
  const flags =
    (form.flagSuppressEmbeds ? FLAGS.SUPPRESS_EMBEDS : 0) |
    (form.flagSuppressNotifications ? FLAGS.SUPPRESS_NOTIFICATIONS : 0) |
    (form.componentsV2 ? FLAGS.IS_COMPONENTS_V2 : 0);

  const embeds = form.embeds.map((e) => {
    const colorInt = hexToInt(e.color);
    const ts = localDatetimeToIso(e.timestamp);
    const fields = e.fields
      .filter((f) => f.name && f.value)
      .map((f) => ({ name: f.name, value: f.value, inline: !!f.inline }));
    const obj = clean({
      title: e.title,
      description: e.description,
      url: e.url,
      timestamp: ts ?? "",
      color: colorInt ?? undefined,
      footer: clean({ text: e.footerText, icon_url: e.footerIconUrl }),
      author: clean({
        name: e.authorName,
        url: e.authorUrl,
        icon_url: e.authorIconUrl,
      }),
      image: e.imageUrl ? { url: e.imageUrl } : undefined,
      thumbnail: e.thumbnailUrl ? { url: e.thumbnailUrl } : undefined,
      fields,
    });
    return obj;
  });

  const parse: string[] = [];
  if (form.allowedMentionsParseEveryone) parse.push("everyone");
  if (form.allowedMentionsParseRoles) parse.push("roles");
  if (form.allowedMentionsParseUsers) parse.push("users");

  const allowedMentions = clean({
    parse,
    roles: parseSnowflakeList(form.allowedMentionsRoles).valid,
    users: parseSnowflakeList(form.allowedMentionsUsers).valid,
  });

  let poll: Record<string, unknown> | undefined;
  if (form.poll.enabled && form.poll.question.trim()) {
    poll = {
      question: { text: form.poll.question },
      answers: form.poll.answers
        .filter((a) => a.text.trim())
        .map((a) => ({ poll_media: { text: a.text } })),
      duration: form.poll.durationHours,
      allow_multiselect: !!form.poll.allowMultiselect,
      layout_type: 1,
    };
  }

  const components = buildComponents(form);

  const attachmentsMeta = attachments.map((a, i) => ({
    id: i,
    filename: a.file.name,
    description: a.description || undefined,
  }));

  const payload = clean({
    content: form.componentsV2 ? "" : form.content,
    username: form.usernameOverride,
    avatar_url: form.avatarOverride,
    tts: form.tts || undefined,
    flags: flags || undefined,
    thread_name: form.threadName,
    embeds: !form.componentsV2 && embeds.length ? embeds : undefined,
    allowed_mentions:
      Object.keys(allowedMentions).length > 0 ? allowedMentions : undefined,
    poll: form.componentsV2 ? undefined : poll,
    components: components.length ? components : undefined,
    attachments: attachmentsMeta.length ? attachmentsMeta : undefined,
  });

  return payload;
}

export function buildMultipart(
  payload: Record<string, unknown>,
  attachments: FormAttachment[]
): FormData {
  const fd = new FormData();
  fd.append("payload_json", JSON.stringify(payload));
  attachments.forEach((a, i) => {
    fd.append(`files[${i}]`, a.file, a.file.name);
  });
  return fd;
}

// ---- Error formatting ----

export interface DiscordApiError {
  code?: number;
  message?: string;
  errors?: unknown;
  retry_after?: number;
  global?: boolean;
}

function walkErrors(node: unknown, path: string, out: string[]): void {
  if (!node || typeof node !== "object") return;
  const obj = node as Record<string, unknown>;
  if (Array.isArray(obj._errors)) {
    for (const e of obj._errors as Array<{ code?: string; message?: string }>) {
      out.push(`${path}: ${e.message ?? e.code ?? "unknown error"}`);
    }
    return;
  }
  for (const key of Object.keys(obj)) {
    const next = path ? `${path}.${key}` : key;
    walkErrors(obj[key], next, out);
  }
}

export function formatDiscordError(
  err: DiscordApiError,
  status: number
): string[] {
  const lines: string[] = [];
  if (err.message) lines.push(`${err.message}${err.code ? ` (code ${err.code})` : ""}`);
  if (err.retry_after != null)
    lines.push(`Rate limited — retry in ${err.retry_after}s.`);
  if (err.errors) {
    const detailed: string[] = [];
    walkErrors(err.errors, "", detailed);
    lines.push(...detailed);
  }
  if (lines.length === 0) lines.push(`Request failed with HTTP ${status}.`);
  return lines;
}
