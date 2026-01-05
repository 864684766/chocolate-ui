# Vue Demo App

一个基于 Vue 3 + TypeScript + Vite 的演示应用，包含 MapView 地图组件和 VirtualTree 虚拟树组件等功能演示。

## 项目简介

本项目是一个功能演示应用，主要展示了以下组件和功能：

- **MapView 地图组件** - 支持 OpenLayers 2D 和 Cesium 3D 双模式的地图组件
- **VirtualTree 虚拟树组件** - 高性能的虚拟滚动树组件

## 技术栈

- **框架**: Vue 3.5.18
- **构建工具**: Vite 7.1.2
- **语言**: TypeScript 5.8.3
- **UI 框架**: Arco Design Vue 2.57.0
- **样式**: Tailwind CSS 3.4.18
- **地图引擎**:
  - OpenLayers 10.6.1 (2D 地图)
  - Cesium 1.134.1 (3D 地图)
- **图标**: Icon Park Vue Next 1.4.2
- **路由**: Vue Router 4.6.3

## 功能特性

### MapView 地图组件

- ✅ **2D/3D 双模式支持** - 支持 OpenLayers 2D 和 Cesium 3D 地图，可动态切换
- ✅ **底图切换** - 支持矢量、影像、地形等多种底图类型
- ✅ **图层管理** - 支持矢量图层、MVT 图层、倾斜摄影等多种图层类型
- ✅ **标记点管理** - 支持添加、删除、自定义样式的标记点
- ✅ **区域显示** - 支持显示和隐藏多边形区域
- ✅ **轨迹显示** - 支持显示 GPS 轨迹和行驶路线
- ✅ **测量工具** - 支持距离、面积、圆形测量
- ✅ **飞行导航** - 支持飞行到指定位置和重置视角
- ✅ **地图滤镜** - 支持正常和怀旧两种滤镜效果（2D 模式）

### VirtualTree 虚拟树组件

- ✅ **虚拟滚动** - 只渲染可视区域内的节点，支持百万级数据
- ✅ **展开/折叠** - 点击节点前的图标展开或折叠子节点
- ✅ **懒加载** - 支持动态加载子节点，减少初始加载时间
- ✅ **层级缩进** - 不同层级的节点有不同的缩进显示
- ✅ **性能优化** - 使用缓存机制和 GPU 加速的 transform 定位
- ✅ **智能展开全部** - 先展开第一屏可见节点，滚动时动态展开后续节点

## 快速开始

### 环境要求

- Node.js >= 18.0.0
- pnpm >= 8.0.0 (推荐) 或 npm >= 9.0.0

### 安装依赖

```bash
# 使用 pnpm (推荐)
pnpm install

# 或使用 npm
npm install
```

### 启动开发服务器

```bash
# 使用 pnpm
pnpm run dev

# 或使用 npm
npm run dev
```

开发服务器将在 `http://localhost:5173/` 启动。

### 构建生产版本

```bash
# 使用 pnpm
pnpm run build

# 或使用 npm
npm run build
```

### 预览生产构建

```bash
# 使用 pnpm
pnpm run preview

# 或使用 npm
npm run preview
```

## 项目结构

```
my-vue-demo-app/
├── src/
│   ├── components/              # 组件目录
│   │   ├── map-view/            # MapView 地图组件
│   │   │   ├── doc/            # 功能文档
│   │   │   ├── managers/       # 功能管理模块
│   │   │   ├── openlayers/     # OpenLayers 2D 模块
│   │   │   ├── cesium/         # Cesium 3D 模块
│   │   │   ├── measurement/    # 2D 测量工具
│   │   │   ├── measurement3d/  # 3D 测量工具
│   │   │   └── index.vue       # 主组件
│   │   └── VirtualTree.vue     # VirtualTree 组件
│   ├── views/                   # 页面视图
│   │   ├── MapDemo.vue         # 地图功能演示页面
│   │   └── TreeDemo.vue        # 虚拟树演示页面
│   ├── router/                  # 路由配置
│   ├── assets/                  # 静态资源
│   ├── utils/                   # 工具函数
│   ├── App.vue                  # 根组件
│   └── main.ts                  # 入口文件
├── public/                      # 公共静态资源
├── package.json                 # 项目配置
├── vite.config.ts              # Vite 配置
├── tailwind.config.js          # Tailwind CSS 配置
├── tsconfig.json               # TypeScript 配置
└── README.md                   # 项目说明文档
```

## 组件文档

### 组件索引

📚 **[组件索引文档](./docs/README.md)** - 所有组件的统一索引目录，按功能分组，提供快速导航和查找

### 完整组件文档

项目提供了完整的组件文档，参考 ElementUI 文档风格，包含完整的 API 说明和使用示例：

- **[MapView 地图组件文档](./docs/components/map-view/README.md)** - 完整的地图组件 API 文档
- **[VirtualTree 虚拟树组件文档](./docs/components/virtual-tree/README.md)** - 完整的虚拟树组件 API 文档
- **[组件文档模板](./docs/template.md)** - 组件文档编写模板

### MapView 地图组件

#### 完整文档

详细文档请参考：[MapView 组件完整文档](./docs/components/map-view/README.md)

#### 功能文档

所有功能的使用文档位于 `src/components/map-view/doc/` 目录：

- [点位操作功能使用文档](./src/components/map-view/doc/点位操作功能使用文档.md)
- [底图切换功能使用文档](./src/components/map-view/doc/底图切换功能使用文档.md)
- [飞行功能使用文档](./src/components/map-view/doc/飞行功能使用文档.md)
- [重置视角功能使用文档](./src/components/map-view/doc/重置视角功能使用文档.md)
- [矢量图层功能使用文档](./src/components/map-view/doc/矢量图层功能使用文档.md)
- [MVT 图层加载功能使用文档](./src/components/map-view/doc/MVT图层加载功能使用文档.md)
- [倾斜摄影功能使用文档](./src/components/map-view/doc/倾斜摄影功能使用文档.md)
- [区域功能使用文档](./src/components/map-view/doc/区域功能使用文档.md)
- [轨迹功能使用文档](./src/components/map-view/doc/轨迹功能使用文档.md)
- [测量工具功能使用文档](./src/components/map-view/doc/测量工具功能使用文档.md)

#### 快速使用示例

```vue
<template>
  <MapView
    ref="mapRef"
    :center="[103.577482, 29.451605]"
    :zoom="15"
    :enable-three-d="true"
    :show-three-d-button="true"
    @map-ready="handleMapReady"
    @map-click="handleMapClick"
  />
</template>

<script setup lang="ts">
import { ref } from "vue";
import MapView from "@/components/map-view/index.vue";

const mapRef = ref();

const handleMapReady = (data: { map: any; type: "2d" | "3d" }) => {
  console.log("地图准备完成:", data);
};

const handleMapClick = (clickData: any) => {
  console.log("地图点击:", clickData);
};

// 使用地图方法
const loadVectorLayer = async () => {
  await mapRef.value?.loadVectorLayer(
    "https://example.com/wfs?service=WFS&request=GetFeature&version=1.0&typename=region:LAYER&outputFormat=application/json",
    "my-layer-id"
  );
};
</script>
```

### VirtualTree 虚拟树组件

#### 组件属性

```typescript
interface Props {
  data: TreeNode[]; // 树形数据
  itemHeight?: number; // 每个节点的高度 (默认: 32px)
  containerHeight?: number; // 容器高度 (默认: 400px)
  indent?: number; // 缩进像素 (默认: 20px)
  expandAll?: boolean; // 是否启用智能展开全部 (默认: false)
  getChildren?: (node: TreeNode) => TreeNode[]; // 懒加载子节点生成器
}
```

#### 数据结构

```typescript
interface TreeNode {
  id: string | number;
  label: string;
  children?: TreeNode[];
  hasChildren?: boolean; // 用于懒加载标记
  [key: string]: any;
}
```

#### 使用示例

```vue
<template>
  <VirtualTree
    :data="treeData"
    :item-height="32"
    :container-height="400"
    :expand-all="true"
    :get-children="getChildren"
  />
</template>

<script setup>
import VirtualTree from "@/components/VirtualTree.vue";

// 懒加载函数
function getChildren(node) {
  // 根据节点ID动态返回子节点
  return fetchChildren(node.id);
}
</script>
```

## 开发说明

### 代码规范

- 所有方法和函数必须添加注释，包括函数用处、参数含义、返回值含义
- 代码字面量根据上下文全部做成变量或者配置
- 每个代码文件的辅助方法需要单独放在一个新的文件，保证文件的单一职责
- 方法体每个最多不可超过 20 行
- 所有功能按照功能的单一性来开发，不得所有代码全部写到一个方法里

### 开发流程

1. 执行任务时，先查找所有相关文档进行更新，然后再更新代码
2. 必须经过确认才可以进行代码的修改和开发
3. 多任务时需要列出 todolist 依次执行

## 浏览器支持

- Chrome 60+
- Firefox 55+
- Safari 12+
- Edge 79+

需要支持以下特性：

- ES6+ 语法
- `requestAnimationFrame` API
- `transform` CSS 属性
- WebGL (3D 地图模式需要)

## 常见问题

### 1. 地图加载失败

- 检查网络连接
- 确认瓦片服务地址可访问
- 检查 CORS 配置（如果使用跨域服务）

### 2. 3D 地图无法显示

- 确认已正确安装 Cesium 依赖
- 检查浏览器是否支持 WebGL
- 查看浏览器控制台错误信息

### 3. Tailwind CSS 样式不生效

- 确认 `tailwind.config.js` 配置正确
- 检查 `style.css` 中是否导入了 Tailwind 指令
- 确认构建工具配置正确

## 许可证

MIT

## 贡献

欢迎提交 Issue 和 Pull Request！
