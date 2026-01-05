import { createApp } from "vue";
import "./style.css";
import App from "./App.vue";
import router from "./router";
// @ts-ignore: JS utility without type declarations
import getModuleInfo, { greet, VERSION } from "./utils/provider.js";

// --- 实验代码开始 ---

console.log("🔵 [CONSUMER] main.ts 开始执行...");

// 1. 调用命名导出的函数
greet("Vue 开发者");

// 2. 使用命名导出的常量
console.log(`当前 provider.js 的版本是: ${VERSION}`);

// 3. 调用默认导出的函数
const info = getModuleInfo();
console.log("从默认导出获取的信息:", info);

console.log("--- 实验代码结束 ---");

createApp(App).use(router).mount("#app");
