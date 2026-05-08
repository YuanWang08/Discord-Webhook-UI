<template>
  <Teleport to="body">
    <div class="fixed top-4 right-4 z-[60] flex flex-col gap-2 w-[min(360px,calc(100vw-2rem))]">
      <transition-group name="toast">
        <div
          v-for="t in toasts"
          :key="t.id"
          class="rounded-md shadow-lg border px-4 py-3 text-sm bg-white dark:bg-zinc-900 backdrop-blur"
          :class="borderClass(t.level)"
          role="status"
        >
          <div class="flex items-start gap-2">
            <span class="mt-0.5" :class="iconClass(t.level)">
              <svg v-if="t.level === 'success'" class="w-4 h-4" viewBox="0 0 20 20" fill="currentColor"><path fill-rule="evenodd" d="M16.7 5.3a1 1 0 010 1.4l-7.5 7.5a1 1 0 01-1.4 0l-3.5-3.5a1 1 0 011.4-1.4L8.5 12.1l6.8-6.8a1 1 0 011.4 0z" clip-rule="evenodd"/></svg>
              <svg v-else-if="t.level === 'error'" class="w-4 h-4" viewBox="0 0 20 20" fill="currentColor"><path fill-rule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.7 7.3a1 1 0 011.4 0L10 7.59l.3-.29a1 1 0 011.4 1.42L11.41 9l.29.3a1 1 0 11-1.4 1.4L10 10.41l-.3.29a1 1 0 11-1.4-1.4L8.59 9l-.29-.3a1 1 0 010-1.4z" clip-rule="evenodd"/></svg>
              <svg v-else-if="t.level === 'warn'" class="w-4 h-4" viewBox="0 0 20 20" fill="currentColor"><path fill-rule="evenodd" d="M8.485 2.495c.673-1.167 2.357-1.167 3.03 0l6.28 10.875c.673 1.167-.17 2.625-1.516 2.625H3.72c-1.347 0-2.189-1.458-1.515-2.625L8.485 2.495zM10 6a1 1 0 011 1v3a1 1 0 11-2 0V7a1 1 0 011-1zm0 8a1 1 0 100-2 1 1 0 000 2z" clip-rule="evenodd"/></svg>
              <svg v-else class="w-4 h-4" viewBox="0 0 20 20" fill="currentColor"><path fill-rule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-8-4a1 1 0 011 1v3a1 1 0 11-2 0V7a1 1 0 011-1zm0 8a1 1 0 100-2 1 1 0 000 2z" clip-rule="evenodd"/></svg>
            </span>
            <div class="flex-1 min-w-0">
              <p class="font-medium text-zinc-900 dark:text-zinc-100">{{ t.title }}</p>
              <ul v-if="t.body && t.body.length" class="mt-1 space-y-0.5 text-xs text-zinc-600 dark:text-zinc-400">
                <li v-for="(line, i) in t.body" :key="i" class="break-words">{{ line }}</li>
              </ul>
            </div>
            <button class="text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200 -mt-0.5" @click="dismiss(t.id)" aria-label="Dismiss">
              <svg class="w-4 h-4" viewBox="0 0 20 20" fill="currentColor"><path fill-rule="evenodd" d="M4.7 4.7a1 1 0 011.4 0L10 8.59l3.9-3.9a1 1 0 111.4 1.42L11.41 10l3.9 3.9a1 1 0 11-1.42 1.4L10 11.41l-3.9 3.9a1 1 0 11-1.4-1.42L8.59 10l-3.9-3.9a1 1 0 010-1.4z" clip-rule="evenodd"/></svg>
            </button>
          </div>
        </div>
      </transition-group>
    </div>
  </Teleport>
</template>

<script lang="ts">
import { computed, defineComponent, inject } from "vue";
import { StoreKey } from "@/lib/store";

export default defineComponent({
  name: "ToastStack",
  setup() {
    const store = inject(StoreKey)!;
    const toasts = computed(() => store.toasts.value);
    const dismiss = (id: number) => store.dismissToast(id);
    const borderClass = (level: string) => {
      switch (level) {
        case "success":
          return "border-emerald-200 dark:border-emerald-900/60";
        case "error":
          return "border-red-200 dark:border-red-900/60";
        case "warn":
          return "border-amber-200 dark:border-amber-900/60";
        default:
          return "border-zinc-200 dark:border-zinc-800";
      }
    };
    const iconClass = (level: string) => {
      switch (level) {
        case "success":
          return "text-emerald-500";
        case "error":
          return "text-red-500";
        case "warn":
          return "text-amber-500";
        default:
          return "text-zinc-400";
      }
    };
    return { toasts, dismiss, borderClass, iconClass };
  },
});
</script>

<style scoped>
.toast-enter-active,
.toast-leave-active {
  transition: all 200ms ease;
}
.toast-enter-from {
  opacity: 0;
  transform: translateX(20px);
}
.toast-leave-to {
  opacity: 0;
  transform: translateX(20px);
}
</style>
