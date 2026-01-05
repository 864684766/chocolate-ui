# MapView 地图组件

一个功能强大的 Vue 3 地图组件，支持 OpenLayers 2D 和 Cesium 3D 双模式，提供丰富的地图功能和交互能力。

## 功能特性

- ✅ **2D/3D 双模式支持** - 支持 OpenLayers 2D 和 Cesium 3D 地图，可动态切换
- ✅ **底图切换** - 支持矢量、影像、地形等多种底图类型
- ✅ **图层管理** - 支持矢量图层、MVT 图层、倾斜摄影等多种图层类型
- ✅ **标记点管理** - 支持添加、删除、自定义样式的标记点
- ✅ **区域显示** - 支持显示和隐藏多边形区域
- ✅ **轨迹显示** - 支持显示 GPS 轨迹和行驶路线
- ✅ **测量工具** - 支持距离、面积、圆形测量
- ✅ **飞行导航** - 支持飞行到指定位置和重置视角
- ✅ **地图滤镜** - 支持正常和怀旧两种滤镜效果（2D 模式）

## 快速开始

### 安装

```bash
npm install
```

### 基本使用

```vue
<template>
  <MapView
    :center="[103.577482, 29.451605]"
    :zoom="15"
    :enable-three-d="true"
    :show-three-d-button="true"
    @map-ready="handleMapReady"
    @map-click="handleMapClick"
  />
</template>

<script setup>
import MapView from "@/components/map-view/index.vue";

const handleMapReady = (data) => {
  console.log("地图准备完成:", data);
};

const handleMapClick = (clickData) => {
  console.log("地图点击:", clickData);
};
</script>
```

## 组件属性 (Props)

详细属性说明请参考 [类型定义文件](./type.ts) 中的 `IProps` 接口。

### 基础配置

- `center` - 地图中心点坐标 `[经度, 纬度]`
- `zoom` - 地图缩放级别 (默认: 15)
- `minZoom` - 最小缩放级别 (默认: 2)
- `maxZoom` - 最大缩放级别 (默认: 24)
- `zoomControl` - 是否显示缩放控件 (默认: true)
- `containerId` - 地图容器 ID (可选)

### 3D 模式配置

- `enableThreeD` - 是否启用 3D 功能 (默认: false)
- `showThreeDButton` - 是否显示 3D 切换按钮 (默认: false)
- `enableTerrain` - 是否默认启用地形 (默认: false)
- `heading` - 相机方向角度（弧度）
- `pitch` - 相机俯仰角度（弧度）
- `roll` - 相机翻滚角度（弧度）

### 其他配置

- `tooltipTexts` - 测量工具提示文字配置
- `mapFilter` - 地图滤镜类型 ("normal" | "sepia")
- `showFilterControl` - 是否显示滤镜控制按钮 (默认: true)
- `showResetButton` - 是否显示重置视角按钮 (默认: true)

## 组件方法

通过 `ref` 获取组件实例后，可以调用以下方法：

### 导航相关

- `flyTo(center, zoom, cameraOptions?)` - 飞行到指定位置
- `resetToHome()` - 重置视角到初始位置

### 地图类型切换

- `switchMapType(type)` - 切换地图类型 ("2d" | "3d")

### 底图管理

- `switchBaseMapUrl(url)` - 切换底图 URL
- `toggleMapAnnotation(visible, labelsUrl?)` - 切换地图标注图层

### 标记点管理

- `addMarkers(markers)` - 添加标记点
- `clearAllMarkers()` - 清除所有标记点

### 区域管理

- `showArea(areaId, coordinates, style?, flyToArea?)` - 显示区域
- `hideArea(areaId?)` - 隐藏区域（不传参数则隐藏所有）

### 轨迹管理

- `showTrack(trackId, trackPoints, style?, flyToTrack?)` - 显示轨迹
- `hideTrack(trackId?)` - 隐藏轨迹（不传参数则隐藏所有）

### 图层管理

- `loadVectorLayer(layerUrl, layerId, style?)` - 加载矢量图层
- `removeVectorLayer(layerId)` - 移除矢量图层
- `loadMvtLayer(layerUrl, layerId)` - 加载 MVT 图层
- `removeMvtLayer(layerId)` - 移除 MVT 图层
- `loadTiltPhotographyLayer(baseUrl, modelId?)` - 加载倾斜摄影图层
- `removeTiltPhotographyLayerById(modelId)` - 移除倾斜摄影图层（按 ID）
- `clearTiltPhotographyLayer()` - 清除所有倾斜摄影图层

### 测量工具

- `startDistanceMeasurement()` - 开始距离测量
- `startAreaMeasurement()` - 开始面积测量
- `startCircleMeasurement()` - 开始圆形测量
- `finishMeasurement()` - 完成当前测量
- `clearAllMeasurements()` - 清除所有测量结果

### 地图滤镜（仅 2D 模式）

- `toggleMapFilter()` - 切换滤镜
- `applyMapFilter(filterType)` - 应用指定滤镜

## 事件

- `@map-ready` - 地图初始化完成
- `@map-click` - 地图点击事件
- `@marker-click` - 标记点点击事件
- `@area-click` - 区域点击事件
- `@measurement-complete` - 测量完成事件

## 功能文档

所有功能的使用文档已整理到 `doc` 文件夹中：

### 基础功能

- [点位操作功能使用文档](./doc/点位操作功能使用文档.md) - 标记点的添加、删除、自定义样式
- [底图切换功能使用文档](./doc/底图切换功能使用文档.md) - 底图的切换和标注图层管理
- [飞行功能使用文档](./doc/飞行功能使用文档.md) - 飞行到指定位置
- [重置视角功能使用文档](./doc/重置视角功能使用文档.md) - 重置视角到初始位置

### 图层功能

- [矢量图层功能使用文档](./doc/矢量图层功能使用文档.md) - GeoJSON 矢量图层的加载和管理
- [MVT 图层加载功能使用文档](./doc/MVT图层加载功能使用文档.md) - MVT 矢量瓦片图层的加载和管理
- [倾斜摄影功能使用文档](./doc/倾斜摄影功能使用文档.md) - 倾斜摄影和 3D Tiles 的加载和管理

### 数据展示

- [区域功能使用文档](./doc/区域功能使用文档.md) - 多边形区域的显示和隐藏
- [轨迹功能使用文档](./doc/轨迹功能使用文档.md) - GPS 轨迹和行驶路线的显示

### 工具功能

- [测量工具功能使用文档](./doc/测量工具功能使用文档.md) - 距离、面积、圆形测量工具

### 开发文档

- [重构指南](./doc/重构指南.md) - 组件重构说明
- [重构进度总结](./doc/重构进度总结.md) - 重构进度记录
- [模块拆分完成总结](./doc/模块拆分完成总结.md) - 模块拆分说明
- [管网建模与倾斜摄影技术分析](./doc/管网建模与倾斜摄影技术分析.md) - 技术分析文档

## 项目结构

```
src/components/map-view/
├── doc/                          # 功能文档目录
│   ├── 点位操作功能使用文档.md
│   ├── 底图切换功能使用文档.md
│   ├── 飞行功能使用文档.md
│   ├── 重置视角功能使用文档.md
│   ├── 矢量图层功能使用文档.md
│   ├── MVT图层加载功能使用文档.md
│   ├── 倾斜摄影功能使用文档.md
│   ├── 区域功能使用文档.md
│   ├── 轨迹功能使用文档.md
│   ├── 测量工具功能使用文档.md
│   └── ...
├── managers/                     # 功能管理模块
│   ├── navigation.ts            # 导航管理
│   ├── base-map-labels.ts      # 底图和标注管理
│   ├── measurement-manager.ts  # 测量工具管理
│   ├── areas.ts                # 区域管理
│   ├── tracks.ts               # 轨迹管理
│   ├── mvt-layer.ts            # MVT图层管理
│   └── vector-layer.ts         # 矢量图层管理
├── openlayers/                   # OpenLayers 2D 地图模块
├── cesium/                       # Cesium 3D 地图模块
├── measurement/                  # 2D 测量工具模块
├── measurement3d/                # 3D 测量工具模块
├── utils/                        # 工具函数
├── type.ts                       # 类型定义
├── config.ts                     # 配置文件
└── index.vue                     # 主组件
```

## 技术栈

- **Vue 3** - 前端框架
- **OpenLayers** - 2D 地图引擎
- **Cesium** - 3D 地图引擎
- **TypeScript** - 类型支持

## 浏览器支持

- Chrome 60+
- Firefox 55+
- Safari 12+
- Edge 79+

## 开发说明

### 运行项目

```bash
# 安装依赖
npm install

# 启动开发服务器
npm run dev

# 构建生产版本
npm run build
```

### 代码规范

- 所有方法和函数必须添加注释
- 方法体最多不超过 20 行
- 每个文件保持单一职责
- 所有字面量应提取为变量或配置

## 更新日志

### v1.0.0

- 初始版本发布
- 支持 2D/3D 双模式
- 完整的图层管理功能
- 测量工具支持
- 完整的文档体系

## 许可证

MIT
