// src/utils/provider.js

// 1. 这是一个“副作用” (Side Effect)
//    只要有任何文件 import 了这个 provider.js 文件，这行代码就会立即执行一次。
console.log("✅ [PROVIDER] provider.js 模块正在被加载和执行！");

// 2. 使用 `export` 导出一个命名函数 (Named Export)
export function greet(name) {
  const message = `你好, ${name}! 我来自 provider.js。`;
  console.log(message);
  return message;
}

// 3. 使用 `export` 导出一个命名常量 (Named Export)
export const VERSION = "1.0.0";

// 4. 使用 `export default` 导出一个默认函数 (Default Export)
//    一个文件只能有一个默认导出。
export default function getModuleInfo() {
  console.log("这是一个来自 provider.js 的默认导出函数。");
  return {
    name: "Provider Module",
    version: VERSION,
  };
}
