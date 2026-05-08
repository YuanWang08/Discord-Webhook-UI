<template>
  <div class="">
    <h1 class="text-3xl font-bold">{{ t("title", "Setting") }}</h1>
    <div class="pt-4">
      <p class="bg-blue-300 p-2 rounded">
        {{ t("webhookUrlLabel", "Discord Webhook URL") }}
      </p>
      <input
        type="text"
        v-model="state.discordWebhookUrl"
        :placeholder="t('webhookUrlPlaceholder', 'Enter Discord Webhook URL')"
        class="border-2 border-black w-full p-2 rounded mt-2"
      />
    </div>
    <div class="pt-4">
      <p class="bg-blue-300 p-2 rounded">
        {{ t("webhookUsernameLabel", "Discord Webhook Username") }}
      </p>
      <input
        type="text"
        v-model="state.discordWebhookUsername"
        :placeholder="
          t('webhookUsernamePlaceholder', 'Enter Discord Webhook Username')
        "
        class="border-2 border-black w-full p-2 rounded mt-2"
      />
    </div>
    <div class="pt-4">
      <p class="bg-blue-300 p-2 rounded">
        {{ t("webhookAvatarLabel", "Discord Webhook Avatar") }}
      </p>
      <input
        type="text"
        v-model="state.discordWebhookAvatar"
        :placeholder="
          t('webhookAvatarPlaceholder', 'Enter Discord Webhook Avatar URL')
        "
        class="border-2 border-black w-full p-2 rounded mt-2"
      />
    </div>
    <div class="mt-4 flex gap-2">
      <button
        @click="checkSettings"
        class="bg-blue-500 text-white p-2 rounded"
      >
        {{ t("checkButton", "Check Settings") }}
      </button>
      <button
        @click="onResetDefaults"
        class="bg-gray-500 text-white p-2 rounded"
      >
        {{ t("resetButton", "恢復默認 Restore Defaults") }}
      </button>
    </div>
  </div>
</template>

<script>
import { inject } from "vue";

export default {
  setup() {
    const state = inject("state");
    const ui = inject("ui", {});
    const resetToDefaults = inject("resetToDefaults", () => {});

    const t = (key, fallback) => {
      const setting = (ui && ui.setting) || {};
      return setting[key] != null && setting[key] !== ""
        ? setting[key]
        : fallback;
    };

    const checkSettings = () => {
      if (!state.discordWebhookUrl) {
        alert(
          t(
            "emptyAlert",
            "Your discordWebhookUrl is empty, please ensure you input valid url."
          )
        );
      } else {
        alert(t("validAlert", "Settings are valid."));
      }
    };

    const onResetDefaults = () => {
      const confirmMsg = t(
        "resetConfirm",
        "確定要恢復為 config.json 的預設值嗎？目前儲存的設定將被清除。"
      );
      if (!confirm(confirmMsg)) return;
      resetToDefaults();
      alert(t("resetDoneAlert", "已恢復為預設值。"));
    };

    return {
      state,
      checkSettings,
      onResetDefaults,
      t,
    };
  },
};
</script>

<style scoped></style>
