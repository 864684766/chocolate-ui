<script setup lang="ts">
import { computed } from "vue";
import { useRoute } from "vue-router";
import "./utils/index.js";
import {
  NAV_ITEMS,
  NAV_STYLE_CONFIG,
  NAV_COLOR_CONFIG,
} from "@/config/navigation";

/**
 * 获取当前激活的路由路径
 * @returns 当前路由路径的计算属性
 */
const route = useRoute();
const activePath = computed(() => route.path);

/**
 * 侧边栏宽度样式值
 * @returns 侧边栏宽度的 CSS 值
 */
const sidebarWidth = computed(() => `${NAV_STYLE_CONFIG.SIDEBAR_WIDTH}px`);

/**
 * 标题字体大小样式值
 * @returns 标题字体大小的 CSS 值
 */
const titleFontSize = computed(() => `${NAV_STYLE_CONFIG.TITLE_FONT_SIZE}px`);

/**
 * 导航项字体大小样式值
 * @returns 导航项字体大小的 CSS 值
 */
const itemFontSize = computed(() => `${NAV_STYLE_CONFIG.ITEM_FONT_SIZE}px`);

/**
 * 导航项内边距样式值
 * @returns 导航项内边距的 CSS 值
 */
const itemPadding = computed(
  () =>
    `${NAV_STYLE_CONFIG.ITEM_PADDING_VERTICAL}px ${NAV_STYLE_CONFIG.ITEM_PADDING_HORIZONTAL}px`
);

/**
 * 导航项间距样式值
 * @returns 导航项间距的 CSS 值
 */
const itemGap = computed(() => `${NAV_STYLE_CONFIG.ITEM_GAP}px`);
</script>

<template>
  <div class="app-layout">
    <!-- 左侧导航栏 -->
    <aside class="app-sidebar">
      <h1 class="app-title">组件测试工作台</h1>
      <nav class="app-nav">
        <RouterLink
          v-for="item in NAV_ITEMS"
          :key="item.path"
          :to="item.path"
          class="nav-link"
          :class="{ active: activePath === item.path }"
        >
          {{ item.label }}
        </RouterLink>
      </nav>
    </aside>

    <!-- 主内容区 -->
    <main class="app-content">
      <RouterView />
    </main>
  </div>
</template>

<style scoped>
.app-layout {
  display: flex;
  flex-direction: row;
  height: 100vh;
  background: v-bind("NAV_COLOR_CONFIG.CONTENT_BACKGROUND");
}

.app-sidebar {
  display: flex;
  flex-direction: column;
  width: v-bind("sidebarWidth");
  height: 100vh;
  background: v-bind("NAV_COLOR_CONFIG.BACKGROUND");
  border-right: 1px solid v-bind("NAV_COLOR_CONFIG.BORDER");
  box-shadow: 2px 0 8px rgba(31, 35, 41, 0.05);
  padding: 24px 16px;
  box-sizing: border-box;
}

.app-title {
  margin: 0 0 24px 0;
  font-size: v-bind("titleFontSize");
  color: v-bind("NAV_COLOR_CONFIG.TITLE_TEXT");
  font-weight: 600;
}

.app-nav {
  display: flex;
  flex-direction: column;
  gap: v-bind("itemGap");
}

.nav-link {
  padding: v-bind("itemPadding");
  border-radius: 6px;
  font-size: v-bind("itemFontSize");
  color: v-bind("NAV_COLOR_CONFIG.ITEM_TEXT_DEFAULT");
  text-decoration: none;
  transition: all 0.2s ease-in-out;
  text-align: left;
}

.nav-link:hover {
  color: v-bind("NAV_COLOR_CONFIG.ITEM_TEXT_HOVER");
  background: v-bind("NAV_COLOR_CONFIG.ITEM_BG_HOVER");
}

.nav-link.active {
  color: v-bind("NAV_COLOR_CONFIG.ITEM_TEXT_ACTIVE");
  background: v-bind("NAV_COLOR_CONFIG.ITEM_BG_ACTIVE");
  box-shadow: 0 4px 10px v-bind("NAV_COLOR_CONFIG.ITEM_SHADOW_ACTIVE");
}

.app-content {
  flex: 1;
  overflow: auto;
  padding: 0;
  width: calc(100vw - v-bind("sidebarWidth"));
}
</style>
