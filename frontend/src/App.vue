<template>
  <nav class="fixed w-full h-12 bg-blue-500 flex justify-between">
    <div class="ml-4 flex items-center justify-center">
      <h1 class="text-white text-xl">{{ appTitle }}</h1>
    </div>

    <div class="flex mr-4 justify-center items-center">
      <router-link to="/" class="text-white bg-purple-700 rounded-md"
        ><span class="p-2">{{ navHome }}</span></router-link
      >
      <router-link
        to="/setting"
        class="ml-4 text-white bg-purple-700 rounded-md"
        ><span class="p-2">{{ navSetting }}</span></router-link
      >
    </div>
  </nav>

  <div class="pt-16 px-4 md:px-64 mb-16">
    <div class="pt-2"></div>
    <router-view />
  </div>

  <footer class="fixed bottom-0 w-full bg-blue-500 text-white text-center p-2">
    <p class="text-sm">{{ footerText }}</p>
  </footer>
</template>

<script>
import { computed, inject } from "vue";

export default {
  setup() {
    const ui = inject("ui", {});
    const pick = (val, fallback) =>
      val != null && val !== "" ? val : fallback;

    const appTitle = computed(() =>
      pick(ui.appTitle, "Discord Webhook Message Tool")
    );
    const footerText = computed(() =>
      pick(ui.footerText, "© 2024 Yuan -- Customize for GDSC NCU version.")
    );
    const navHome = computed(() => pick(ui.nav && ui.nav.home, "Home"));
    const navSetting = computed(() =>
      pick(ui.nav && ui.nav.setting, "Setting")
    );

    return { appTitle, footerText, navHome, navSetting };
  },
};
</script>

<style></style>
