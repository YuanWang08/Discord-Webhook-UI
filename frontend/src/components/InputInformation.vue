<template>
  <div class="p-4 bg-white rounded-lg shadow">
    <label for="content" class="block text-gray-700 font-semibold mb-2">{{
      t("contentLabel", "訊息內容 Content")
    }}</label>
    <textarea
      id="content"
      rows="4"
      class="w-full px-3 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
      v-model="content"
    ></textarea>

    <!-- Embeds Section -->
    <div
      v-for="(embed, index) in embeds"
      :key="index"
      class="mb-4 p-4 bg-gray-100 rounded-lg"
    >
      <!-- Image and Video at the top -->
      <div class="mb-2">
        <input
          type="text"
          v-model="embed.image.url"
          :placeholder="t('imagePlaceholder', '圖片 URL')"
          class="w-full px-3 py-2 border rounded-md mb-2"
        />
        <input
          type="text"
          v-model="embed.video.url"
          :placeholder="t('videoPlaceholder', '影片 URL')"
          class="w-full px-3 py-2 border rounded-md mb-2"
        />
      </div>
      <button
        @click="embed.isExpanded = !embed.isExpanded"
        class="text-blue-500"
      >
        {{ embed.isExpanded ? t("expandHide", "收起") : t("expandShow", "展開")
        }}{{ t("expandSuffix", "不常用的欄位") }}
      </button>
      <div v-if="embed.isExpanded">
        <input
          type="text"
          v-model="embed.title"
          :placeholder="t('embedTitlePlaceholder', '嵌入標題')"
          class="w-full px-3 py-2 border rounded-md mb-2"
        />
        <textarea
          v-model="embed.description"
          :placeholder="t('embedDescriptionPlaceholder', '嵌入描述內容')"
          class="w-full px-3 py-2 border rounded-md mb-2"
        ></textarea>
        <input
          type="text"
          v-model="embed.url"
          :placeholder="t('embedUrlPlaceholder', '標題點擊後的鏈接')"
          class="w-full px-3 py-2 border rounded-md mb-2"
        />
        <input
          type="text"
          v-model="embed.color"
          :placeholder="t('embedColorPlaceholder', '顏色 (十六進制)')"
          class="w-full px-3 py-2 border rounded-md mb-2"
        />
        <input
          type="text"
          v-model="embed.footer.text"
          :placeholder="t('footerTextPlaceholder', '頁腳文字')"
          class="w-full px-3 py-2 border rounded-md mb-2"
        />
        <input
          type="text"
          v-model="embed.footer.icon_url"
          :placeholder="t('footerIconPlaceholder', '頁腳圖示 URL')"
          class="w-full px-3 py-2 border rounded-md mb-2"
        />
        <input
          type="text"
          v-model="embed.thumbnail.url"
          :placeholder="t('thumbnailPlaceholder', '縮略圖 URL')"
          class="w-full px-3 py-2 border rounded-md mb-2"
        />
        <input
          type="text"
          v-model="embed.author.name"
          :placeholder="t('authorNamePlaceholder', '作者名稱')"
          class="w-full px-3 py-2 border rounded-md mb-2"
        />
        <input
          type="text"
          v-model="embed.author.url"
          :placeholder="t('authorUrlPlaceholder', '作者鏈接')"
          class="w-full px-3 py-2 border rounded-md mb-2"
        />
        <input
          type="text"
          v-model="embed.author.icon_url"
          :placeholder="t('authorIconPlaceholder', '作者頭像 URL')"
          class="w-full px-3 py-2 border rounded-md mb-2"
        />

        <div
          v-for="(field, fieldIndex) in embed.fields"
          :key="fieldIndex"
          class="mb-4"
        >
          <input
            type="text"
            v-model="field.name"
            :placeholder="t('fieldNamePlaceholder', '字段名稱')"
            class="w-full px-3 py-2 border rounded-md mb-2"
          />
          <input
            type="text"
            v-model="field.value"
            :placeholder="t('fieldValuePlaceholder', '字段值')"
            class="w-full px-3 py-2 border rounded-md mb-2"
          />
          <input type="checkbox" v-model="field.inline" /> Inline
        </div>
      </div>
      <div class="flex justify-between mt-4">
        <button
          @click="addField(index)"
          class="text-blue-500 hover:text-blue-600 px-4 py-2 rounded-md bg-blue-100"
        >
          {{ t("addFieldButton", "新增字段(請展開欄位)") }}
        </button>
        <button
          @click="removeEmbed(index)"
          class="text-red-500 hover:text-red-600 px-4 py-2 rounded-md bg-red-100"
        >
          {{ t("removeButton", "Remove") }}
        </button>
      </div>
    </div>

    <button
      id="add-embed"
      class="w-full bg-green-500 text-white px-3 py-2 rounded-md hover:bg-green-600 mt-4"
      @click="addEmbed"
    >
      {{ t("addEmbedButton", "新增 Embed") }}
    </button>

    <button
      id="submit"
      class="w-full mt-4 bg-blue-500 text-white px-3 py-2 rounded-md hover:bg-blue-600"
      @click="sendWebhook"
    >
      {{ t("submitButton", "發送 Webhook") }}
    </button>
  </div>
</template>

<script>
import { defineComponent, ref, inject } from "vue";

export default defineComponent({
  name: "InputInformation",
  setup() {
    const content = ref("");
    const embeds = ref([]);

    const state = inject("state");
    const ui = inject("ui", {});

    const t = (key, fallback) => {
      const home = (ui && ui.home) || {};
      return home[key] != null && home[key] !== "" ? home[key] : fallback;
    };

    const addEmbed = () => {
      embeds.value.push({
        title: "",
        description: "",
        url: "",
        color: "",
        footer: { text: "", icon_url: "" },
        image: { url: "" },
        thumbnail: { url: "" },
        video: { url: "" },
        author: { name: "", url: "", icon_url: "" },
        fields: [],
        isExpanded: false,
      });
    };

    const removeEmbed = (index) => {
      embeds.value.splice(index, 1);
    };

    const addField = (index) => {
      embeds.value[index].fields.push({ name: "", value: "", inline: false });
    };

    const sendWebhook = async () => {
      const webhookUrl = state.discordWebhookUrl;
      if (!webhookUrl) {
        alert(
          t(
            "missingWebhookAlert",
            "Webhook URL is empty. Please set it in Settings."
          )
        );
        return;
      }
      const payload = {
        content: content.value,
        ...(state.discordWebhookUsername
          ? { username: state.discordWebhookUsername }
          : {}),
        ...(state.discordWebhookAvatar
          ? { avatar_url: state.discordWebhookAvatar }
          : {}),
        embeds: embeds.value
          .map((embed) => {
            const embedData = {
              title: embed.title || undefined,
              description: embed.description || undefined,
              url: embed.url || undefined,
              color: embed.color || undefined,
              fields: embed.fields.filter((field) => field.name || field.value),
            };
            if (embed.footer.text || embed.footer.icon_url) {
              embedData.footer = {
                text: embed.footer.text || undefined,
                icon_url: embed.footer.icon_url || undefined,
              };
            }
            if (embed.image.url) {
              embedData.image = { url: embed.image.url || undefined };
            }
            if (embed.video.url) {
              embedData.video = { url: embed.video.url || undefined };
            }
            if (
              embed.author.name ||
              embed.author.url ||
              embed.author.icon_url
            ) {
              embedData.author = {
                name: embed.author.name || undefined,
                url: embed.author.url || undefined,
                icon_url: embed.author.icon_url || undefined,
              };
            }
            return embedData;
          })
          .filter((embed) =>
            Object.values(embed).some((value) => value !== undefined)
          ),
      };

      try {
        const response = await fetch(webhookUrl, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify(payload),
        });

        if (!response.ok) {
          throw new Error("Failed to send webhook");
        }

        console.log("Webhook sent successfully");
      } catch (error) {
        console.error("Error sending webhook:", error);
      }
    };

    return {
      content,
      embeds,
      addEmbed,
      removeEmbed,
      addField,
      sendWebhook,
      t,
    };
  },
});
</script>
