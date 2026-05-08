import { createRouter, createWebHashHistory, RouteRecordRaw } from "vue-router";
import HomeView from "../views/HomeView.vue";
import SettingView from "../views/SettingView.vue";

const routes: Array<RouteRecordRaw> = [
  {
    path: "/",
    name: "home",
    component: HomeView,
  },
  {
    path: "/setting",
    name: "setting",
    component: SettingView,
  },
];

const router = createRouter({
  history: createWebHashHistory(),
  routes,
});

export default router;
