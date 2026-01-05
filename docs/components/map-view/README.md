# MapView 地图组件

## 概述

MapView 是一个功能强大的 Vue 3 地图组件，支持 OpenLayers 2D 和 Cesium 3D 双模式，提供丰富的地图功能和交互能力。组件支持底图切换、图层管理、标记点管理、区域显示、轨迹显示、测量工具、飞行导航等功能，适用于各种地理信息展示和交互场景。

### 主要特性

- ✅ **2D/3D 双模式支持** - 支持 OpenLayers 2D 和 Cesium 3D 地图，可动态切换
- ✅ **底图切换** - 支持矢量、影像、地形等多种底图类型
- ✅ **图层管理** - 支持矢量图层、MVT 图层、倾斜摄影等多种图层类型
- ✅ **标记点管理** - 支持添加、删除、自定义样式的标记点
- ✅ **区域显示** - 支持显示和隐藏多边形区域
- ✅ **轨迹显示** - 支持显示 GPS 轨迹和行驶路线
- ✅ **测量工具** - 支持距离、面积、圆形测量
- ✅ **飞行导航** - 支持飞行到指定位置和重置视角
- ✅ **地图滤镜** - 支持正常和怀旧两种滤镜效果（2D 模式）

## 基础用法

最简单的用法，只需要传入中心点和缩放级别。

```vue
<template>
  <MapView
    :center="[103.577482, 29.451605]"
    :zoom="15"
    @map-ready="handleMapReady"
  />
</template>

<script setup lang="ts">
import { ref } from "vue";
import MapView from "@/components/map-view/index.vue";

const mapRef = ref();

const handleMapReady = (data: { map: any; type: "2d" | "3d" }) => {
  console.log("地图准备完成:", data);
};
</script>
```

## Attributes（属性）

| 参数              | 说明                                                                  | 类型                     | 可选值             | 默认值                               |
| ----------------- | --------------------------------------------------------------------- | ------------------------ | ------------------ | ------------------------------------ |
| center            | 地图中心点坐标 [经度, 纬度]，使用 WGS84 地理坐标系统                  | Number[]                 | —                  | MAP_CONFIG.defaultCenter             |
| zoom              | 地图缩放级别，数值越大显示越详细，通常范围在 8-18 之间                | Number                   | —                  | 15                                   |
| minZoom           | 最小缩放级别，限制用户可以缩小的最小程度                              | Number                   | —                  | 2                                    |
| maxZoom           | 最大缩放级别，限制用户可以放大的最大程度                              | Number                   | —                  | 24                                   |
| zoomControl       | 是否启用缩放控件，控制是否显示+/-缩放按钮                             | Boolean                  | true/false         | true                                 |
| containerId       | 地图容器 ID，如果提供则使用指定 ID，否则自动生成                      | String                   | —                  | ""                                   |
| enableThreeD      | 是否启用 3D 功能，设置为 true 时允许切换到 3D 模式（Cesium）          | Boolean                  | true/false         | false                                |
| showThreeDButton  | 是否显示 3D 切换按钮，控制是否在工具栏显示 2D/3D 切换按钮             | Boolean                  | true/false         | false                                |
| enableTerrain     | 是否默认启用地形，在 3D 模式下控制是否显示立体地形效果                | Boolean                  | true/false         | false                                |
| tooltipTexts      | 测量工具提示文字配置，自定义测量工具中显示的单位文字和标签文字        | IMeasurementTooltipTexts | —                  | { radius: "半径", diameter: "直径" } |
| heading           | 相机方向角度（3D 模式），方向角度（弧度），0 = 北向，Math.PI/2 = 东向 | Number                   | —                  | 0                                    |
| pitch             | 相机俯仰角度（3D 模式），-Math.PI/2 = 垂直向下，0 = 水平视角          | Number                   | —                  | -Math.PI/2                           |
| roll              | 相机翻滚角度（3D 模式），通常保持为 0，表示相机不翻滚                 | Number                   | —                  | 0                                    |
| mapFilter         | 地图滤镜类型，控制 2D 地图的滤镜效果                                  | String                   | "normal" / "sepia" | "normal"                             |
| showFilterControl | 是否显示滤镜控制按钮，控制是否在工具栏显示滤镜切换按钮（仅 2D 模式）  | Boolean                  | true/false         | true                                 |
| showResetButton   | 是否显示重置视角按钮，控制是否在工具栏显示重置视角按钮                | Boolean                  | true/false         | true                                 |

### tooltipTexts 配置说明

```typescript
interface IMeasurementTooltipTexts {
  distance?: string; // 距离单位文字，默认："m" | "km"
  area?: string; // 面积单位文字，默认："m²" | "km²"
  radius?: string; // 半径文字，默认："半径"
  diameter?: string; // 直径文字，默认："直径"
}
```

## Events（事件）

| 事件名               | 说明               | 回调参数                                                             |
| -------------------- | ------------------ | -------------------------------------------------------------------- |
| map-click            | 地图点击事件       | (clickData: MapClickData) - 点击数据，包含坐标等信息                 |
| map-ready            | 地图初始化完成事件 | (data: { map: any; type: '2d' \| '3d' }) - 地图实例和类型            |
| marker-click         | 标记点点击事件     | (marker: IMarker) - 被点击的标记点数据                               |
| area-click           | 区域点击事件       | (area: { id: string; name?: string; data?: any }) - 被点击的区域数据 |
| measurement-complete | 测量完成事件       | (result: MeasurementResult) - 测量结果数据                           |

### MapClickData 数据结构

```typescript
interface MapClickData {
  coordinate: [number, number]; // 点击坐标 [经度, 纬度]
  // 其他属性根据地图类型可能有所不同
}
```

### IMarker 数据结构

```typescript
interface IMarker {
  id: string | number;
  position: [number, number]; // [经度, 纬度]
  type?: string;
  icon?: string;
  size?: [number, number]; // [宽度, 高度] 图标尺寸（像素）
  scale?: number; // 图标缩放比例，优先级高于size
  popupContent?: string;
  data?: any; // 自定义数据
}
```

### MeasurementResult 数据结构

```typescript
interface MeasurementResult {
  type: "distance" | "area" | "circle";
  value: number; // 测量值
  unit: string; // 单位
  // 其他属性根据测量类型可能有所不同
}
```

## Methods（方法）

组件通过 `ref` 暴露以下方法，需要在模板中设置 `ref` 属性才能调用。

```vue
<template>
  <MapView ref="mapRef" />
</template>

<script setup>
const mapRef = ref();
// 调用方法
mapRef.value?.flyTo([103.577482, 29.451605], 15);
</script>
```

| 方法名                         | 说明                                     | 参数                                                                                                          | 返回值          |
| ------------------------------ | ---------------------------------------- | ------------------------------------------------------------------------------------------------------------- | --------------- |
| flyTo                          | 飞行到指定位置                           | (center: [number, number], zoom: number, cameraOptions?: { heading?: number; pitch?: number; roll?: number }) | Promise\<void\> |
| resetToHome                    | 重置视角到初始位置                       | ()                                                                                                            | Promise\<void\> |
| switchMapType                  | 切换地图类型（2D/3D）                    | (type: '2d' \| '3d')                                                                                          | Promise\<void\> |
| switchBaseMapUrl               | 切换底图                                 | (baseMapUrl: string)                                                                                          | Promise\<void\> |
| toggleMapAnnotation            | 切换地图标注图层                         | (visible: boolean, labelsUrl?: string)                                                                        | Promise\<void\> |
| loadMvtLayer                   | 加载 MVT 图层                            | (layerUrl: string, layerId: string)                                                                           | Promise\<void\> |
| removeMvtLayer                 | 移除 MVT 图层                            | (layerId: string)                                                                                             | Promise\<void\> |
| loadVectorLayer                | 加载矢量图层                             | (layerUrl: string, layerId: string, style?: IVectorLayerStyle)                                                | Promise\<void\> |
| removeVectorLayer              | 移除矢量图层                             | (layerId: string)                                                                                             | Promise\<void\> |
| loadTiltPhotographyLayer       | 加载倾斜摄影图层（仅 3D 模式）           | (baseUrl: string, modelId?: string)                                                                           | Promise\<void\> |
| removeTiltPhotographyLayerById | 根据 ID 移除倾斜摄影图层（仅 3D 模式）   | (modelId: string)                                                                                             | Promise\<void\> |
| clearTiltPhotographyLayer      | 清除所有倾斜摄影图层（仅 3D 模式）       | ()                                                                                                            | Promise\<void\> |
| addMarkers                     | 添加标记点                               | (markers: IMarker[])                                                                                          | Promise\<void\> |
| clearAllMarkers                | 清除所有标记点                           | ()                                                                                                            | Promise\<void\> |
| showArea                       | 显示区域                                 | (areaId: string, coordinates: Array<[number, number]>, style?: IAreaStyle, flyTo?: boolean)                   | Promise\<void\> |
| hideArea                       | 隐藏区域                                 | (areaId: string)                                                                                              | Promise\<void\> |
| showTrack                      | 显示轨迹                                 | (trackId: string \| number, trackPoints: ITrackPoint[], style?: ITrackStyle, flyTo?: boolean)                 | Promise\<void\> |
| hideTrack                      | 隐藏轨迹                                 | (trackId: string \| number)                                                                                   | Promise\<void\> |
| startDistanceMeasurement       | 开始距离测量                             | ()                                                                                                            | Promise\<void\> |
| startAreaMeasurement           | 开始面积测量                             | ()                                                                                                            | Promise\<void\> |
| startCircleMeasurement         | 开始圆形测量                             | ()                                                                                                            | Promise\<void\> |
| finishMeasurement              | 完成当前测量（手动结束，适合移动端）     | ()                                                                                                            | Promise\<void\> |
| clearAllMeasurements           | 清除所有测量结果                         | ()                                                                                                            | Promise\<void\> |
| toggleMapFilter                | 切换 2D 地图滤镜（在正常和怀旧之间切换） | ()                                                                                                            | Promise\<void\> |
| applyMapFilter                 | 应用指定的滤镜                           | (filterType: FilterType)                                                                                      | Promise\<void\> |

### 方法详细说明

#### flyTo

飞行到指定位置，支持 2D 和 3D 模式。

```typescript
// 2D模式
mapRef.value?.flyTo([103.577482, 29.451605], 15);

// 3D模式，带相机参数
mapRef.value?.flyTo([103.577482, 29.451605], 15, {
  heading: 0,
  pitch: -Math.PI / 2,
  roll: 0,
});
```

#### switchBaseMapUrl

切换底图，支持 XYZ 瓦片格式，支持 `{z}/{x}/{y}` 参数替换。

```typescript
mapRef.value?.switchBaseMapUrl(
  "https://map.lshywater.cn/bcserver/services/swq_tdt_image/rest/xyz/{z}/{x}/{y}/tile.png"
);
```

#### loadVectorLayer

加载矢量图层，支持 GeoJSON 格式的 WFS 服务。

```typescript
mapRef.value?.loadVectorLayer(
  "https://example.com/wfs?service=WFS&request=GetFeature&version=1.0&typename=region:LAYER&outputFormat=application/json",
  "my-layer-id",
  {
    fillColor: "#ff0000",
    strokeColor: "#000000",
    fillOpacity: 0.5,
    strokeWidth: 2,
  }
);
```

#### showArea

显示区域，支持自定义样式。

```typescript
mapRef.value?.showArea(
  "area-1",
  [
    [103.5, 29.4],
    [103.6, 29.4],
    [103.6, 29.5],
    [103.5, 29.5],
  ],
  {
    fillColor: "#ff0000",
    borderColor: "#000000",
    fillOpacity: 0.5,
    borderWidth: 2,
    name: "区域名称",
    showLabel: true,
  },
  true // 是否飞行到区域
);
```

#### showTrack

显示轨迹，支持自定义样式。

```typescript
mapRef.value?.showTrack(
  "track-1",
  [
    { position: [29.4, 103.5], timestamp: Date.now() },
    { position: [29.5, 103.6], timestamp: Date.now() + 1000 },
  ],
  {
    lineColor: "#ff0000",
    lineWidth: 3,
    lineOpacity: 0.8,
    endPointIcon: "https://example.com/icon.png",
    endPointIconScale: 1.5,
  },
  true // 是否飞行到轨迹
);
```

## Slots（插槽）

MapView 组件当前不提供插槽。

## 高级用法

### 2D/3D 模式切换

启用 3D 功能并显示切换按钮。

```vue
<template>
  <MapView
    :center="[103.577482, 29.451605]"
    :zoom="15"
    :enable-three-d="true"
    :show-three-d-button="true"
    @map-ready="handleMapReady"
  />
</template>

<script setup lang="ts">
import { ref } from "vue";
import MapView from "@/components/map-view/index.vue";

const mapRef = ref();

const handleMapReady = (data: { map: any; type: "2d" | "3d" }) => {
  console.log("当前地图类型:", data.type);
};

// 手动切换地图类型
const switchTo3D = () => {
  mapRef.value?.switchMapType("3d");
};
</script>
```

### 加载多种图层

同时加载矢量图层、MVT 图层和倾斜摄影。

```vue
<template>
  <MapView ref="mapRef" :enable-three-d="true" @map-ready="handleMapReady" />
</template>

<script setup lang="ts">
import { ref } from "vue";
import MapView from "@/components/map-view/index.vue";

const mapRef = ref();

const handleMapReady = async () => {
  // 加载矢量图层
  await mapRef.value?.loadVectorLayer(
    "https://example.com/wfs?service=WFS&request=GetFeature&version=1.0&typename=region:LAYER&outputFormat=application/json",
    "vector-layer-1"
  );

  // 加载MVT图层
  await mapRef.value?.loadMvtLayer(
    "https://example.com/mvt/{z}/{x}/{y}.mvt",
    "mvt-layer-1"
  );

  // 切换到3D模式并加载倾斜摄影
  await mapRef.value?.switchMapType("3d");
  await mapRef.value?.loadTiltPhotographyLayer(
    "https://example.com/tileset.json",
    "tilt-photography-1"
  );
};
</script>
```

### 测量工具使用

使用测量工具进行距离、面积和圆形测量。

```vue
<template>
  <MapView ref="mapRef" @measurement-complete="handleMeasurementComplete" />
  <div>
    <button @click="startDistance">距离测量</button>
    <button @click="startArea">面积测量</button>
    <button @click="startCircle">圆形测量</button>
    <button @click="finishMeasurement">完成测量</button>
    <button @click="clearMeasurements">清除测量</button>
  </div>
</template>

<script setup lang="ts">
import { ref } from "vue";
import MapView from "@/components/map-view/index.vue";

const mapRef = ref();

const startDistance = () => {
  mapRef.value?.startDistanceMeasurement();
};

const startArea = () => {
  mapRef.value?.startAreaMeasurement();
};

const startCircle = () => {
  mapRef.value?.startCircleMeasurement();
};

const finishMeasurement = () => {
  mapRef.value?.finishMeasurement();
};

const clearMeasurements = () => {
  mapRef.value?.clearAllMeasurements();
};

const handleMeasurementComplete = (result: any) => {
  console.log("测量结果:", result);
};
</script>
```

### 标记点管理

添加和清除标记点。

```vue
<template>
  <MapView ref="mapRef" @marker-click="handleMarkerClick" />
  <div>
    <button @click="addMarkers">添加标记点</button>
    <button @click="clearMarkers">清除标记点</button>
  </div>
</template>

<script setup lang="ts">
import { ref } from "vue";
import MapView from "@/components/map-view/index.vue";
import type { IMarker } from "@/components/map-view/type";

const mapRef = ref();

const addMarkers = () => {
  const markers: IMarker[] = [
    {
      id: 1,
      position: [103.577482, 29.451605],
      type: "default",
      icon: "https://example.com/icon.png",
      popupContent: "标记点1",
    },
    {
      id: 2,
      position: [103.6, 29.5],
      type: "custom",
      scale: 1.5,
      data: { name: "自定义标记点" },
    },
  ];
  mapRef.value?.addMarkers(markers);
};

const clearMarkers = () => {
  mapRef.value?.clearAllMarkers();
};

const handleMarkerClick = (marker: IMarker) => {
  console.log("点击标记点:", marker);
};
</script>
```

### 区域和轨迹显示

显示区域和轨迹，支持自定义样式。

```vue
<template>
  <MapView ref="mapRef" @area-click="handleAreaClick" />
  <div>
    <button @click="showArea">显示区域</button>
    <button @click="hideArea">隐藏区域</button>
    <button @click="showTrack">显示轨迹</button>
    <button @click="hideTrack">隐藏轨迹</button>
  </div>
</template>

<script setup lang="ts">
import { ref } from "vue";
import MapView from "@/components/map-view/index.vue";
import type {
  IAreaStyle,
  ITrackPoint,
  ITrackStyle,
} from "@/components/map-view/type";

const mapRef = ref();

const showArea = () => {
  const coordinates: Array<[number, number]> = [
    [103.5, 29.4],
    [103.6, 29.4],
    [103.6, 29.5],
    [103.5, 29.5],
  ];
  const style: IAreaStyle = {
    fillColor: "#ff0000",
    borderColor: "#000000",
    fillOpacity: 0.5,
    borderWidth: 2,
    name: "测试区域",
    showLabel: true,
  };
  mapRef.value?.showArea("area-1", coordinates, style, true);
};

const hideArea = () => {
  mapRef.value?.hideArea("area-1");
};

const showTrack = () => {
  const trackPoints: ITrackPoint[] = [
    { position: [29.4, 103.5], timestamp: Date.now() },
    { position: [29.5, 103.6], timestamp: Date.now() + 1000 },
    { position: [29.6, 103.7], timestamp: Date.now() + 2000 },
  ];
  const style: ITrackStyle = {
    lineColor: "#ff0000",
    lineWidth: 3,
    lineOpacity: 0.8,
    endPointIcon: "https://example.com/icon.png",
    endPointIconScale: 1.5,
  };
  mapRef.value?.showTrack("track-1", trackPoints, style, true);
};

const hideTrack = () => {
  mapRef.value?.hideTrack("track-1");
};

const handleAreaClick = (area: any) => {
  console.log("点击区域:", area);
};
</script>
```

### 底图切换和标注控制

切换底图和标注图层。

```vue
<template>
  <MapView ref="mapRef" />
  <div>
    <button @click="switchToImage">切换到影像底图</button>
    <button @click="switchToTerrain">切换到地形底图</button>
    <button @click="toggleLabels">切换标注</button>
  </div>
</template>

<script setup lang="ts">
import { ref } from "vue";
import MapView from "@/components/map-view/index.vue";

const mapRef = ref();
const labelsVisible = ref(true);

const switchToImage = () => {
  mapRef.value?.switchBaseMapUrl(
    "https://map.lshywater.cn/bcserver/services/swq_tdt_image/rest/xyz/{z}/{x}/{y}/tile.png"
  );
};

const switchToTerrain = () => {
  mapRef.value?.switchBaseMapUrl(
    "https://map.lshywater.cn/bcserver/services/swq_tdt_terrain/rest/xyz/{z}/{x}/{y}/tile.png"
  );
};

const toggleLabels = () => {
  labelsVisible.value = !labelsVisible.value;
  mapRef.value?.toggleMapAnnotation(
    labelsVisible.value,
    "https://map.lshywater.cn/bcserver/services/swq_tdt_label/rest/xyz/{z}/{x}/{y}/tile.png"
  );
};
</script>
```

### 2D 地图滤镜

在 2D 模式下使用滤镜效果。

```vue
<template>
  <MapView ref="mapRef" :map-filter="filterType" />
  <div>
    <button @click="toggleFilter">切换滤镜</button>
    <button @click="applyNormalFilter">正常滤镜</button>
    <button @click="applySepiaFilter">怀旧滤镜</button>
  </div>
</template>

<script setup lang="ts">
import { ref } from "vue";
import MapView from "@/components/map-view/index.vue";
import { FilterType } from "@/components/map-view/openlayers";

const mapRef = ref();
const filterType = ref<"normal" | "sepia">("normal");

const toggleFilter = () => {
  mapRef.value?.toggleMapFilter();
};

const applyNormalFilter = () => {
  mapRef.value?.applyMapFilter(FilterType.NORMAL);
  filterType.value = "normal";
};

const applySepiaFilter = () => {
  mapRef.value?.applyMapFilter(FilterType.SEPIA);
  filterType.value = "sepia";
};
</script>
```

## 常见问题

### Q: 地图加载失败怎么办？

A: 检查以下几点：

1. 确认网络连接正常
2. 检查瓦片服务地址是否可访问
3. 检查 CORS 配置（如果使用跨域服务）
4. 查看浏览器控制台的错误信息

### Q: 3D 地图无法显示？

A: 确认以下几点：

1. 已正确安装 Cesium 依赖
2. 浏览器支持 WebGL
3. 已启用 `enableThreeD` 属性
4. 查看浏览器控制台错误信息

### Q: 如何在地图初始化完成后再调用方法？

A: 监听 `map-ready` 事件，在地图初始化完成后再调用方法。

```vue
<template>
  <MapView ref="mapRef" @map-ready="handleMapReady" />
</template>

<script setup>
const mapRef = ref();

const handleMapReady = async () => {
  // 地图初始化完成，可以安全调用方法
  await mapRef.value?.flyTo([103.577482, 29.451605], 15);
};
</script>
```

### Q: 倾斜摄影图层只能在 3D 模式下使用吗？

A: 是的，倾斜摄影图层仅支持 3D 模式。在 2D 模式下调用相关方法会显示警告信息。

### Q: 如何自定义测量工具的文字？

A: 通过 `tooltipTexts` 属性自定义。

```vue
<MapView
  :tooltip-texts="{
    distance: '距离',
    area: '面积',
    radius: '半径',
    diameter: '直径',
  }"
/>
```

### Q: 地图切换时数据会丢失吗？

A: 不会。组件会自动保存和恢复区域、轨迹、标记点等数据，在地图切换时会自动恢复。

### Q: 如何控制地图的初始视角？

A: 通过 `center`、`zoom`、`heading`、`pitch`、`roll` 等属性控制初始视角。

```vue
<MapView
  :center="[103.577482, 29.451605]"
  :zoom="15"
  :heading="0"
  :pitch="-Math.PI / 2"
  :roll="0"
/>
```
