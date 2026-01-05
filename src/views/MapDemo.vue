<script setup lang="ts">
import { reactive, ref, onMounted } from "vue";
import MapView from "@/components/map-view/index.vue";
// 注意：这些类型定义已移除，现在直接在组件内定义接口
import type { IMarker } from "@/components/map-view/type";
import vueIcon from "@/assets/vue.svg";

// 定义配置接口类型
interface MapTileServiceConfig {
  vectorBase?: string;
  imageBase?: string;
  terrainBase?: string;
  labels?: string;
  lineMvtTiles?: string; // MVT管线图层URL，由调用侧配置
  pointMvtTiles?: string; // MVT管点图层URL，由调用侧配置
  obliquePhotographyBaseUrl?: string;
  shawanAreaUrl?: string;
  shawanAreaLayerUrl?: string;
  pipeModel?: string; // 管网建模URL，由调用侧配置
}

interface MapCesiumConfig {
  ionToken?: string;
  staticAssetBaseUrl?: string;
  enableTerrainByDefault?: boolean;
  camera?: {
    heading?: number;
    pitch?: number;
    roll?: number;
  };
}

interface MapCommonConfig {
  projection?: string;
  layerSwitchZoom?: number;
  defaultMapType?: string;
  defaultCenter?: number[];
  defaultZoom?: number;
  minZoom?: number;
  maxZoom?: number;
  crossOrigin?: string;
  creditText?: string;
  enableZoomControl?: boolean;
  enableFullscreenControl?: boolean;
  defaultMarkerStyle?: {
    fillColor?: string;
    strokeColor?: string;
    strokeWidth?: number;
    radius?: number;
    fillOpacity?: number;
  };
}

interface MapMeasurementConfig {
  layerStyle?: {
    fill?: {
      color?: string;
    };
    stroke?: {
      color?: string;
      width?: number;
    };
    image?: {
      radius?: number;
      fillColor?: string;
      strokeColor?: string;
    };
    zIndex?: number;
  };
  tooltipStyle?: {
    background?: string;
    color?: string;
    fontSize?: string;
    padding?: string;
    borderRadius?: string;
    opacity?: number;
    whiteSpace?: string;
  };
  drawStyle?: {
    fill?: {
      color?: string;
    };
    stroke?: {
      color?: string;
      width?: number;
      lineDash?: number[];
    };
    image?: {
      radius?: number;
      strokeColor?: string;
      fillColor?: string;
    };
  };
  helpMessages?: {
    distance?: {
      start?: string;
      continue?: string;
    };
    area?: {
      start?: string;
      continue?: string;
    };
    circle?: {
      start?: string;
      continue?: string;
    };
  };
}

interface MapControlState {
  enableThreeD: boolean;
  enableTerrain: boolean;
  showThreeDButton: boolean;
  showFilterControl: boolean;
  enableZoomControl: boolean;
}

/** 地图中心点坐标 */
const MAP_CENTER: [number, number] = [103.761329, 29.209246];
/** 地图默认缩放级别 */
const DEFAULT_ZOOM = 14;
/** 底图服务基础地址 */
const BCSERVER_BASE_URL = "https://map.lshywater.cn/bcserver/";
/** 分析服务基础地址 */
const ANALYSE_BASE_URL = "https://gis.lshywater.cn/api/analyse/";

/** 瓦片服务配置 */
const tileServiceConfig: MapTileServiceConfig = {
  vectorBase: `${BCSERVER_BASE_URL}services/swq_tdt_digital/rest/xyz/{z}/{x}/{y}/tile.png`,
  imageBase: `${BCSERVER_BASE_URL}services/swq_tdt_image/rest/xyz/{z}/{x}/{y}/tile.png`,
  terrainBase: `${BCSERVER_BASE_URL}services/swq_tdt_terrain/rest/xyz/{z}/{x}/{y}/tile.png`,
  labels: `${BCSERVER_BASE_URL}services/swq_tdt_label/rest/xyz/{z}/{x}/{y}/tile.png`,
  lineMvtTiles: `${ANALYSE_BASE_URL}gs/ln/mvt/{z}/{x}/{y}.mvt`,
  pointMvtTiles: `${ANALYSE_BASE_URL}gs/pt/mvt/{z}/{x}/{y}.mvt`,
  pipeModel: `${BCSERVER_BASE_URL}services/swq_pipe_3dtiles/rest/3dtiles/tileset.json`,
  shawanAreaUrl: `${BCSERVER_BASE_URL}swq_region/swq_region/wfs?service=WFS&request=GetFeature&version=1.0&typename=swq_region:SWQ_REGION&outputFormat=application/json`,
  shawanAreaLayerUrl: `${BCSERVER_BASE_URL}swq_dma/swq_dma/wfs?service=WFS&request=GetFeature&version=1.0&typename=swq_dma:SWQ_DMA&outputFormat=application/json`,
};

/** Cesium 运行参数 */
const cesiumConfig: MapCesiumConfig = {
  ionToken:
    "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJqdGkiOiIwNjgzZDMzZi1mNGQ1LTQzZjItOTg0OC02OTU0NzNlZWVjZTYiLCJpZCI6Mjc5NjU2LCJpYXQiOjE3NDA3MTA3MjR9.ibywohFhqk7dJJk5F81Hc8ZSdxCmb1svxP8kTKmSPV4",
  staticAssetBaseUrl: "https://oss.lshywater.cn/static/cesium",
  enableTerrainByDefault: true,
  camera: {
    heading: 0,
    pitch: -Math.PI / 2,
    roll: 0,
  },
};

/** 地图通用配置 */
const commonConfig: MapCommonConfig = {
  projection: "EPSG:3857",
  layerSwitchZoom: 13,
  defaultMapType: "2d",
  defaultCenter: [103.577482, 29.451605],
  defaultZoom: 15,
  minZoom: 2,
  maxZoom: 24,
  crossOrigin: "anonymous",
  creditText: "乐山市沙湾区地图标注服务",
  enableZoomControl: true,
  enableFullscreenControl: true,
  defaultMarkerStyle: {
    fillColor: "#3080ff",
    strokeColor: "#ffffff",
    strokeWidth: 2,
    radius: 8,
    fillOpacity: 0.8,
  },
};

/** 测量工具配置 */
const measurementConfig: MapMeasurementConfig = {
  layerStyle: {
    fill: {
      color: "rgba(0, 123, 255, 0.3)",
    },
    stroke: {
      color: "#ff0000",
      width: 4,
    },
    image: {
      radius: 7,
      fillColor: "#ffcc33",
      strokeColor: "#ffffff",
    },
    zIndex: 16,
  },
  tooltipStyle: {
    background: "rgba(0, 0, 0, 0.5)",
    color: "#ffffff",
    fontSize: "12px",
    padding: "4px 8px",
    borderRadius: "4px",
    opacity: 0.7,
    whiteSpace: "nowrap",
  },
  drawStyle: {
    fill: {
      color: "rgba(221, 0, 0, 0.2)",
    },
    stroke: {
      color: "rgba(0, 200, 255, 0.5)",
      width: 2,
      lineDash: [10, 10],
    },
    image: {
      radius: 5,
      strokeColor: "rgba(0, 200, 255, 0.7)",
      fillColor: "rgba(255, 255, 255, 0.2)",
    },
  },
  helpMessages: {
    distance: {
      start: "请点击开始测距",
      continue: "继续点击测量距离，双击结束或点击完成按钮",
    },
    area: {
      start: "请点击开始测面",
      continue: "继续点击测量面积，双击结束或点击完成按钮",
    },
    circle: {
      start: "请点击开始测圆",
      continue: "继续点击确定圆形范围，双击结束或点击完成按钮",
    },
  },
};

/** 地图组件引用 */
const mapRef = ref();
/** 控制面板状态 */
const controls = reactive<MapControlState>({
  enableThreeD: true,
  enableTerrain: true,
  showThreeDButton: true,
  showFilterControl: true,
  enableZoomControl: true,
});

onMounted(async () => {
  await switchToVectorBaseMap();
  // 初始化底图后加载标注图层
  await loadMapLabels();
});

/**
 * 地图准备完成回调
 * @param payload 地图初始化信息
 */
function handleMapReady(payload: unknown) {
  console.log("Map ready:", payload);
}

/**
 * 地图点击事件处理
 * @param event 点击事件数据
 */
function handleMapClick(event: unknown) {
  console.log("Map click:", event);
}

/**
 * 测量完成回调
 * @param result 测量结果数据
 */
function handleMeasurementComplete(result: {
  type: "distance" | "area" | "circle";
  value: number;
  unit: string;
  formattedValue: string;
  coordinates?: Array<[number, number]>;
  clickedPoints?: Array<[number, number]>;
  radius?: number;
  center?: [number, number];
  diameter?: number;
}) {
  console.log("测量完成:", result);
  console.log("测量类型:", result.type);
  console.log("测量值:", result.formattedValue);
  if (result.clickedPoints) {
    console.log("测量点坐标:", result.clickedPoints);
  }
  if (result.coordinates) {
    console.log("区域坐标:", result.coordinates);
  }
  if (result.type === "circle") {
    if (result.center) {
      console.log("圆心坐标:", result.center);
    }
    if (result.radius) {
      console.log("半径:", result.radius, "米");
    }
    if (result.diameter) {
      console.log("直径:", result.diameter, "米");
    }
  }
}

/**
 * 测试添加点位功能
 * 使用 vue.svg 图标在地图中心附近添加测试标记点
 */
async function testAddMarkers() {
  if (!mapRef.value) {
    console.warn("地图组件未初始化");
    return;
  }

  try {
    // 在地图中心附近添加3个测试标记点
    const testMarkers: IMarker[] = [
      {
        id: "test-marker-1",
        position: [MAP_CENTER[0] - 0.005, MAP_CENTER[1] + 0.005],
        icon: vueIcon,
        scale: 1.0,
        popupContent:
          "<h3>测试标记点 1</h3><p>这是使用 vue.svg 图标的测试标记点</p>",
        data: { type: "test", index: 1 },
      },
      {
        id: "test-marker-2",
        position: [MAP_CENTER[0], MAP_CENTER[1]],
        icon: vueIcon,
        scale: 1.2,
        popupContent: "<h3>测试标记点 2</h3><p>地图中心位置，放大图标</p>",
        data: { type: "test", index: 2 },
      },
      {
        id: "test-marker-3",
        position: [MAP_CENTER[0] + 0.005, MAP_CENTER[1] - 0.005],
        icon: vueIcon,
        scale: 0.8,
        popupContent: "<h3>测试标记点 3</h3><p>缩小图标</p>",
        data: { type: "test", index: 3 },
      },
    ];

    await mapRef.value.addMarkers(testMarkers);
    console.log("测试标记点添加成功:", testMarkers.length, "个");
  } catch (error) {
    console.error("添加测试标记点失败:", error);
  }
}

/**
 * 清除所有标记点
 */
async function testClearMarkers() {
  if (!mapRef.value) {
    console.warn("地图组件未初始化");
    return;
  }

  try {
    await mapRef.value.clearAllMarkers();
    console.log("所有标记点已清除");
  } catch (error) {
    console.error("清除标记点失败:", error);
  }
}

/**
 * 切换到矢量底图
 */
async function switchToVectorBaseMap() {
  if (!mapRef.value) {
    console.warn("地图组件未初始化");
    return;
  }

  try {
    const vectorBaseUrl = tileServiceConfig.vectorBase;
    if (vectorBaseUrl) {
      await mapRef.value.switchBaseMapUrl(vectorBaseUrl);
      console.log("切换到矢量底图成功");
    } else {
      console.warn("矢量底图URL未配置");
    }
  } catch (error) {
    console.error("切换矢量底图失败:", error);
  }
}

/**
 * 切换到影像底图
 */
async function switchToImageBaseMap() {
  if (!mapRef.value) {
    console.warn("地图组件未初始化");
    return;
  }

  try {
    const imageBaseUrl = tileServiceConfig.imageBase;
    if (imageBaseUrl) {
      await mapRef.value.switchBaseMapUrl(imageBaseUrl);
      console.log("切换到影像底图成功");
    } else {
      console.warn("影像底图URL未配置");
    }
  } catch (error) {
    console.error("切换影像底图失败:", error);
  }
}

/**
 * 切换到地形底图
 */
async function switchToTerrainBaseMap() {
  if (!mapRef.value) {
    console.warn("地图组件未初始化");
    return;
  }

  try {
    const terrainBaseUrl = tileServiceConfig.terrainBase;
    if (terrainBaseUrl) {
      await mapRef.value.switchBaseMapUrl(terrainBaseUrl);
      console.log("切换到地形底图成功");
    } else {
      console.warn("地形底图URL未配置");
    }
  } catch (error) {
    console.error("切换地形底图失败:", error);
  }
}

/**
 * 加载倾斜摄影图层
 */
async function loadTiltPhotography() {
  if (!mapRef.value) {
    console.warn("地图组件未初始化");
    return;
  }

  try {
    // 倾斜摄影服务基础地址，用于获取tiles列表和构建tileset URL
    const tiltPhotographyBaseUrl = "https://oss.lshywater.cn/";
    await mapRef.value.loadTiltPhotographyLayer(tiltPhotographyBaseUrl);
    console.log("加载倾斜摄影成功");
  } catch (error) {
    console.error("加载倾斜摄影失败:", error);
  }
}

/**
 * 清除倾斜摄影图层
 */
async function clearTiltPhotography() {
  if (!mapRef.value) {
    console.warn("地图组件未初始化");
    return;
  }

  try {
    await mapRef.value.clearTiltPhotographyLayer();
    console.log("清除倾斜摄影成功");
  } catch (error) {
    console.error("清除倾斜摄影失败:", error);
  }
}

// 管网建模模型ID常量
const PIPELINE_MODEL_ID = "pipeline-model-001";

/**
 * 加载管网建模图层（使用倾斜摄影方法）
 */
async function loadPipelineModel() {
  if (!mapRef.value) {
    console.warn("地图组件未初始化");
    return;
  }

  try {
    // 管网建模3D Tiles服务地址（直接的tileset.json URL）
    const pipeModelUrl = tileServiceConfig.pipeModel;
    if (pipeModelUrl) {
      // 直接传入 tileset.json URL 和模型ID，倾斜摄影方法会自动识别并加载
      await mapRef.value.loadTiltPhotographyLayer(
        pipeModelUrl,
        PIPELINE_MODEL_ID
      );
      console.log("加载管网建模成功:", pipeModelUrl, "ID:", PIPELINE_MODEL_ID);
    } else {
      console.warn("管网建模服务地址未配置");
    }
  } catch (error) {
    console.error("加载管网建模失败:", error);
  }
}

/**
 * 移除管网建模图层（根据ID）
 */
async function removePipelineModel() {
  if (!mapRef.value) {
    console.warn("地图组件未初始化");
    return;
  }

  try {
    await mapRef.value.removeTiltPhotographyLayerById(PIPELINE_MODEL_ID);
    console.log("移除管网建模成功，ID:", PIPELINE_MODEL_ID);
  } catch (error) {
    console.error("移除管网建模失败:", error);
  }
}

/**
 * 清除所有管网建模图层（使用倾斜摄影方法）
 */
async function clearPipelineModel() {
  if (!mapRef.value) {
    console.warn("地图组件未初始化");
    return;
  }

  try {
    await mapRef.value.clearTiltPhotographyLayer();
    console.log("清除所有管网建模成功");
  } catch (error) {
    console.error("清除管网建模失败:", error);
  }
}

/**
 * 加载地图标注图层
 */
async function loadMapLabels() {
  if (!mapRef.value) {
    console.warn("地图组件未初始化");
    return;
  }

  try {
    const labelsUrl = tileServiceConfig.labels;
    if (labelsUrl) {
      await mapRef.value.toggleMapAnnotation(true, labelsUrl);
      console.log("加载地图标注成功");
    } else {
      console.warn("标注图层URL未配置");
    }
  } catch (error) {
    console.error("加载地图标注失败:", error);
  }
}

/**
 * 清除地图标注图层
 */
async function clearMapLabels() {
  if (!mapRef.value) {
    console.warn("地图组件未初始化");
    return;
  }

  try {
    await mapRef.value.toggleMapAnnotation(false);
    console.log("清除地图标注成功");
  } catch (error) {
    console.error("清除地图标注失败:", error);
  }
}

/**
 * 加载供水管线MVT图层（测试）
 */
async function loadPipelineLineLayer() {
  if (!mapRef.value) {
    console.warn("地图组件未初始化");
    return;
  }

  try {
    // 使用配置中的管线MVT服务地址
    const lineMvtUrl = tileServiceConfig.lineMvtTiles;
    if (lineMvtUrl) {
      await mapRef.value.loadMvtLayer(lineMvtUrl, "pipeline-line-layer");
      console.log("加载供水管线图层成功:", lineMvtUrl);
    } else {
      console.warn("供水管线MVT服务地址未配置");
    }
  } catch (error) {
    console.error("加载供水管线图层失败:", error);
  }
}

/**
 * 移除供水管线MVT图层（测试）
 */
async function removePipelineLineLayer() {
  if (!mapRef.value) {
    console.warn("地图组件未初始化");
    return;
  }

  try {
    await mapRef.value.removeMvtLayer("pipeline-line-layer");
    console.log("移除供水管线图层成功");
  } catch (error) {
    console.error("移除供水管线图层失败:", error);
  }
}

/**
 * 加载供水管点MVT图层（测试）
 */
async function loadPipelinePointLayer() {
  if (!mapRef.value) {
    console.warn("地图组件未初始化");
    return;
  }

  try {
    // 使用配置中的管点MVT服务地址
    const pointMvtUrl = tileServiceConfig.pointMvtTiles;
    if (pointMvtUrl) {
      await mapRef.value.loadMvtLayer(pointMvtUrl, "pipeline-point-layer");
      console.log("加载供水管点图层成功:", pointMvtUrl);
    } else {
      console.warn("供水管点MVT服务地址未配置");
    }
  } catch (error) {
    console.error("加载供水管点图层失败:", error);
  }
}

/**
 * 移除供水管点MVT图层（测试）
 */
async function removePipelinePointLayer() {
  if (!mapRef.value) {
    console.warn("地图组件未初始化");
    return;
  }

  try {
    await mapRef.value.removeMvtLayer("pipeline-point-layer");
    console.log("移除供水管点图层成功");
  } catch (error) {
    console.error("移除供水管点图层失败:", error);
  }
}

/**
 * 矢量图层ID常量
 */
const VECTOR_LAYER_IDS = {
  REGION: "region-layer-001", // 区界图层ID
  ZONE: "zone-layer-001", // 分区图层ID
};

/**
 * 加载区界矢量图层（示例）
 */
async function loadRegionVectorLayer() {
  if (!mapRef.value) {
    console.warn("地图组件未初始化");
    return;
  }

  try {
    const regionLayerUrl = tileServiceConfig.shawanAreaUrl;
    if (regionLayerUrl) {
      await mapRef.value.loadVectorLayer(
        regionLayerUrl,
        VECTOR_LAYER_IDS.REGION,
        {
          strokeColor: "#66FFFF", // 亮蓝色边框
          strokeWidth: 3,
          fillColor: "rgba(21,95,167, 0.5)", // 半透明蓝色填充
          zIndex: 0,
        }
      );
      console.log("加载区界矢量图层成功");
    } else {
      console.warn("区界图层URL未配置");
    }
  } catch (error) {
    console.error("加载区界矢量图层失败:", error);
  }
}

/**
 * 移除区界矢量图层（示例）
 */
async function removeRegionVectorLayer() {
  if (!mapRef.value) {
    console.warn("地图组件未初始化");
    return;
  }

  try {
    await mapRef.value.removeVectorLayer(VECTOR_LAYER_IDS.REGION);
    console.log("移除区界矢量图层成功");
  } catch (error) {
    console.error("移除区界矢量图层失败:", error);
  }
}

/**
 * 加载分区矢量图层（示例）
 */
async function loadZoneVectorLayer() {
  if (!mapRef.value) {
    console.warn("地图组件未初始化");
    return;
  }

  try {
    const zoneLayerUrl = tileServiceConfig.shawanAreaLayerUrl;
    if (zoneLayerUrl) {
      await mapRef.value.loadVectorLayer(zoneLayerUrl, VECTOR_LAYER_IDS.ZONE, {
        strokeColor: "#3DA6CF", // 蓝色边框
        strokeWidth: 2,
        fillColor: "rgba(21,95,167, 0.1)", // 半透明蓝色填充
        zIndex: 0,
      });
      console.log("加载分区矢量图层成功");
    } else {
      console.warn("分区图层URL未配置");
    }
  } catch (error) {
    console.error("加载分区矢量图层失败:", error);
  }
}

/**
 * 移除分区矢量图层（示例）
 */
async function removeZoneVectorLayer() {
  if (!mapRef.value) {
    console.warn("地图组件未初始化");
    return;
  }

  try {
    await mapRef.value.removeVectorLayer(VECTOR_LAYER_IDS.ZONE);
    console.log("移除分区矢量图层成功");
  } catch (error) {
    console.error("移除分区矢量图层失败:", error);
  }
}

/**
 * 轨迹ID常量
 */
const TRACK_IDS = {
  TRACK_001: "track-001",
  TRACK_002: "track-002",
};

/**
 * 显示轨迹（示例）
 */
async function showTrackDemo() {
  if (!mapRef.value) {
    console.warn("地图组件未初始化");
    return;
  }

  try {
    // 示例轨迹点数据（格式：[纬度, 经度]）
    const trackPoints = [
      {
        position: [29.45, 103.57], // [lat, lng]
        timestamp: Date.now() - 60000,
      },
      {
        position: [29.46, 103.58],
        timestamp: Date.now() - 50000,
      },
      {
        position: [29.47, 103.59],
        timestamp: Date.now() - 40000,
      },
      {
        position: [29.48, 103.6],
        timestamp: Date.now() - 30000,
      },
    ];

    await mapRef.value.showTrack(TRACK_IDS.TRACK_001, trackPoints, {
      lineColor: "#ff4d4f",
      lineWidth: 3,
      lineOpacity: 0.8,
      startPointColor: "#52c41a",
      endPointColor: "#ff4d4f",
      pointRadius: 5,
    });
    console.log("显示轨迹成功");
  } catch (error) {
    console.error("显示轨迹失败:", error);
  }
}

/**
 * 隐藏轨迹（示例）
 */
async function hideTrackDemo() {
  if (!mapRef.value) {
    console.warn("地图组件未初始化");
    return;
  }

  try {
    await mapRef.value.hideTrack(TRACK_IDS.TRACK_001);
    console.log("隐藏轨迹成功");
  } catch (error) {
    console.error("隐藏轨迹失败:", error);
  }
}

/**
 * 区域ID常量
 */
const AREA_IDS = {
  AREA_001: "area-001",
  AREA_002: "area-002",
};

/**
 * 显示区域（示例）
 */
async function showAreaDemo() {
  if (!mapRef.value) {
    console.warn("地图组件未初始化");
    return;
  }

  try {
    // 示例区域坐标（格式：[经度, 纬度]）
    const coordinates: Array<[number, number]> = [
      [103.57, 29.45],
      [103.58, 29.45],
      [103.58, 29.46],
      [103.57, 29.46],
      [103.57, 29.45], // 闭合多边形
    ];

    await mapRef.value.showArea(AREA_IDS.AREA_001, coordinates, {
      fillColor: "rgba(0, 123, 255, 0.3)",
      strokeColor: "#007bff",
      strokeWidth: 2,
    });
    console.log("显示区域成功");
  } catch (error) {
    console.error("显示区域失败:", error);
  }
}

/**
 * 隐藏区域（示例）
 */
async function hideAreaDemo() {
  if (!mapRef.value) {
    console.warn("地图组件未初始化");
    return;
  }

  try {
    await mapRef.value.hideArea(AREA_IDS.AREA_001);
    console.log("隐藏区域成功");
  } catch (error) {
    console.error("隐藏区域失败:", error);
  }
}
</script>

<template>
  <div class="map-demo-page">
    <header class="demo-header">
      <h1>MapView 地图能力测试</h1>
      <p class="demo-desc">
        通过下方控制面板操作地图各项功能，验证组件功能是否完整。
      </p>
    </header>

    <section class="demo-container">
      <aside class="control-panel">
        <h2>点位操作测试</h2>
        <div class="action-grid">
          <button class="action-button test-button" @click="testAddMarkers">
            添加测试点位
          </button>
          <button class="action-button test-button" @click="testClearMarkers">
            清除所有点位
          </button>
        </div>
        <h2>操作工具</h2>
        <div class="action-grid">
          <button class="action-button" @click="mapRef?.resetToHome()">
            重置视角
          </button>
          <button class="action-button" @click="mapRef?.switchMapType('2d')">
            强制切换 2D
          </button>
          <button class="action-button" @click="mapRef?.switchMapType('3d')">
            强制切换 3D
          </button>
          <button class="action-button" @click="switchToVectorBaseMap">
            矢量底图
          </button>
          <button class="action-button" @click="switchToImageBaseMap">
            影像底图
          </button>
          <button class="action-button" @click="switchToTerrainBaseMap">
            地形底图
          </button>
          <button
            class="action-button"
            @click="mapRef?.startDistanceMeasurement()"
          >
            开始测距
          </button>
          <button class="action-button" @click="mapRef?.startAreaMeasurement()">
            开始测面
          </button>
          <button
            class="action-button"
            @click="mapRef?.startCircleMeasurement()"
          >
            开始测圆
          </button>
          <button class="action-button" @click="mapRef?.finishMeasurement()">
            完成测量
          </button>
          <button class="action-button" @click="mapRef?.clearAllMeasurements()">
            清除测量
          </button>
        </div>
        <h2>倾斜摄影操作</h2>
        <div class="action-grid">
          <button class="action-button" @click="loadTiltPhotography">
            加载倾斜摄影
          </button>
          <button class="action-button" @click="clearTiltPhotography">
            清除倾斜摄影
          </button>
        </div>
        <h2>管网建模操作（测试）</h2>
        <div class="action-grid">
          <button class="action-button test-button" @click="loadPipelineModel">
            加载管网建模
          </button>
          <button
            class="action-button test-button"
            @click="removePipelineModel"
          >
            移除管网建模（按ID）
          </button>
          <button class="action-button test-button" @click="clearPipelineModel">
            清除所有管网建模
          </button>
        </div>
        <h2>地图标注操作</h2>
        <div class="action-grid">
          <button class="action-button" @click="loadMapLabels">显示标注</button>
          <button class="action-button" @click="clearMapLabels">
            隐藏标注
          </button>
        </div>
        <h2>MVT图层操作（测试）</h2>
        <div class="action-grid">
          <button
            class="action-button test-button"
            @click="loadPipelineLineLayer"
          >
            加载供水管线图层
          </button>
          <button
            class="action-button test-button"
            @click="removePipelineLineLayer"
          >
            移除供水管线图层
          </button>
          <button
            class="action-button test-button"
            @click="loadPipelinePointLayer"
          >
            加载供水管点图层
          </button>
          <button
            class="action-button test-button"
            @click="removePipelinePointLayer"
          >
            移除供水管点图层
          </button>
        </div>
        <h2>矢量图层操作（测试）</h2>
        <div class="action-grid">
          <button
            class="action-button test-button"
            @click="loadRegionVectorLayer"
          >
            加载区界图层
          </button>
          <button
            class="action-button test-button"
            @click="removeRegionVectorLayer"
          >
            移除区界图层
          </button>
          <button
            class="action-button test-button"
            @click="loadZoneVectorLayer"
          >
            加载分区图层
          </button>
          <button
            class="action-button test-button"
            @click="removeZoneVectorLayer"
          >
            移除分区图层
          </button>
        </div>
        <h2>轨迹操作（测试）</h2>
        <div class="action-grid">
          <button class="action-button test-button" @click="showTrackDemo">
            显示轨迹
          </button>
          <button class="action-button test-button" @click="hideTrackDemo">
            隐藏轨迹
          </button>
        </div>
        <h2>区域操作（测试）</h2>
        <div class="action-grid">
          <button class="action-button test-button" @click="showAreaDemo">
            显示区域
          </button>
          <button class="action-button test-button" @click="hideAreaDemo">
            隐藏区域
          </button>
        </div>
      </aside>

      <main class="map-preview">
        <MapView
          ref="mapRef"
          class="map-view-wrapper"
          :tile-service-config="tileServiceConfig"
          :cesium-config="cesiumConfig"
          :common-config="commonConfig"
          :measurement-config="measurementConfig"
          :center="MAP_CENTER"
          :zoom="DEFAULT_ZOOM"
          :enable-three-d="controls.enableThreeD"
          :enable-terrain="controls.enableTerrain"
          :show-three-d-button="controls.showThreeDButton"
          :show-filter-control="controls.showFilterControl"
          :zoom-control="controls.enableZoomControl"
          :loading-text="'地图加载中，请稍候...'"
          @map-ready="handleMapReady"
          @map-click="handleMapClick"
          @measurement-complete="handleMeasurementComplete"
        />
      </main>
    </section>
  </div>
</template>

<style scoped>
.map-demo-page {
  display: flex;
  flex-direction: column;
  gap: 16px;
  height: 100%;
  padding: 16px;
  box-sizing: border-box;
}

.demo-header {
  border-bottom: 1px solid #e5e6eb;
  padding-bottom: 12px;
}

.demo-desc {
  margin: 8px 0 0;
  color: #4e5969;
  font-size: 14px;
}

.demo-container {
  display: grid;
  grid-template-columns: 260px 1fr;
  gap: 16px;
  height: calc(100% - 80px);
  min-height: 560px;
}

.control-panel {
  padding: 16px;
  background: #fff;
  border: 1px solid #e5e6eb;
  border-radius: 8px;
  overflow-y: auto;
}

.control-panel h2 {
  margin: 0 0 12px;
  font-size: 16px;
  color: #1d2129;
}

.control-group {
  margin-bottom: 12px;
  font-size: 14px;
  color: #1d2129;
}

.control-group:last-child {
  margin-bottom: 0;
}

.control-group label {
  display: flex;
  align-items: center;
  gap: 8px;
  cursor: pointer;
}

.action-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 10px;
  margin: 12px 0 0;
}

.action-button {
  padding: 8px 12px;
  border: 1px solid #c9cdd4;
  border-radius: 6px;
  background: #ffffff;
  font-size: 13px;
  color: #1d2129;
  cursor: pointer;
  transition: background 0.2s ease, border-color 0.2s ease;
}

.action-button:hover {
  background: #f2f3f5;
  border-color: #1d7dfa;
}

.test-button {
  background: #41b883;
  color: #ffffff;
  border-color: #41b883;
}

.test-button:hover {
  background: #35a372;
  border-color: #35a372;
}

.map-preview {
  position: relative;
  background: #f5f6f8;
  border-radius: 12px;
  overflow: hidden;
  border: 1px solid #e5e6eb;
}

.map-view-wrapper {
  width: 100%;
  height: 100%;
}
</style>
