import { createRouter, createWebHashHistory } from "vue-router";

export const router = createRouter({
	history: createWebHashHistory(import.meta.env.BASE_URL), // hash 模式，base 见 vite.config.ts
	routes: [
		{
			path: "/",
			name: "browse",
			component: () => import("../views/BrowseView.vue"),
		},
		{
			path: "/settings",
			name: "settings",
			component: () => import("../views/SettingsView.vue"),
		},
		{ path: "/:pathMatch(.*)*", redirect: "/" },
	],
});
