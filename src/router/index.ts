import MapDemo from "@/views/MapDemo.vue";
import TreeDemo from "@/views/TreeDemo.vue";
import { createRouter, createWebHashHistory } from "vue-router";

/**
 * 应用路由配置
 * 提供地图测试页与虚拟树测试页两个入口
 */
const routes = [
  {
    path: "/",
    redirect: "/map-demo",
  },
  {
    path: "/map-demo",
    component: MapDemo,
    meta: {
      title: "MapView 地图能力测试",
    },
  },
  {
    path: "/tree-demo",
    component: TreeDemo,
    meta: {
      title: "虚拟树组件测试",
    },
  },
];

const router = createRouter({
  history: createWebHashHistory(),
  routes,
});

export default router;
