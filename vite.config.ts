import { defineConfig } from "vite";
import vue from "@vitejs/plugin-vue";
import { fileURLToPath, URL } from "node:url";

// SOURCE_ALIAS 常量定义项目中用于替换物理路径的别名，方便统一维护。
const SOURCE_ALIAS: string = "@";
// SOURCE_DIRECTORY 常量定义别名对应的目标目录路径，保持路径映射的一致性。
const SOURCE_DIRECTORY: string = "./src";

// https://vite.dev/config/
export default defineConfig({
  plugins: [vue()],
  resolve: {
    alias: {
      // 将 @ 指向 src 目录，确保 Vite 在构建与运行时能正确解析相关模块。
      [SOURCE_ALIAS]: fileURLToPath(new URL(SOURCE_DIRECTORY, import.meta.url)),
    },
  },
});
