<template>
  <div class="home">
    <InputInformation />
  </div>
</template>

<script lang="ts">
import { defineComponent } from "vue";
import InputInformation from "@/components/InputInformation.vue";

export default defineComponent({
  name: "HomeView",
  components: {
    InputInformation,
  },
});
</script>
