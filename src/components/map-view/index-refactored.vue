<template>
  <div class="map-view-container">
    <!-- 地图容器 -->
    <MapContainer
      :container-id="containerId"
      :enable-three-d="enableThreeD"
      :show-three-d-button="showThreeDButton"
      :is-loading="isLoading"
      :loading-text="loadingText"
      @toggle-3d="handleToggle3D"
      @map-ready="handleMapReady"
    />

    <!-- 控制面板 -->
    <ControlPanel
      v-if="showControlPanel"
      :enable-three-d="enableThreeD"
      :show-pipe-analysis="showPipeAnalysis"
      :show-pipeline-model="showPipelineModel"
      :show-tilt-photography="showTiltPhotography"
      :show-pipeline-points="showPipelinePoints"
      :show-pipeline-lines="showPipelineLines"
      :show-labels="showLabels"
      :current-measurement="currentMeasurement"
      :current-filter="currentFilter"
      :enable-pipe-analysis="enablePipeAnalysis"
      @base-map-change="handleBaseMapChange"
      @labels-toggle="handleLabelsToggle"
      @pipeline-lines-toggle="handlePipelineLinesToggle"
      @pipeline-points-toggle="handlePipelinePointsToggle"
      @pipeline-model-toggle="handlePipelineModelToggle"
      @tilt-photography-toggle="handleTiltPhotographyToggle"
      @measure-line="handleMeasureLine"
      @measure-area="handleMeasureArea"
      @measure-circle="handleMeasureCircle"
      @clear-measure="handleClearMeasure"
      @filter-toggle="handleFilterToggle"
      @pipe-analysis-toggle="handlePipeAnalysisToggle"
    />

    <!-- 工具栏 -->
    <Toolbar
      v-if="showToolbar"
      :enable-three-d="enableThreeD"
      :show-labels="showLabels"
      :show-pipeline-lines="showPipelineLines"
      :show-pipeline-points="showPipelinePoints"
      :show-pipeline-model="showPipelineModel"
      :show-tilt-photography="showTiltPhotography"
      :enable-pipe-analysis="enablePipeAnalysis"
      :current-measurement="currentMeasurement"
      :current-filter="currentFilter"
      @fly-to="handleFlyTo"
      @reset-to-home="handleResetToHome"
      @toggle-fullscreen="handleToggleFullscreen"
      @measure-line="handleMeasureLine"
      @measure-area="handleMeasureArea"
      @measure-circle="handleMeasureCircle"
      @clear-measure="handleClearMeasure"
      @base-map-menu="handleBaseMapMenu"
      @toggle-labels="handleToggleLabels"
      @toggle-pipeline-lines="handleTogglePipelineLines"
      @toggle-pipeline-points="handleTogglePipelinePoints"
      @toggle-pipeline-model="handleTogglePipelineModel"
      @toggle-tilt-photography="handleToggleTiltPhotography"
      @filter-toggle="handleFilterToggle"
      @toggle-pipe-analysis="handleTogglePipeAnalysis"
    />

    <!-- 信息面板 -->
    <InfoPanel
      :click-data="clickData"
      :measurement-result="measurementResult"
      :is-visible="showInfoPanel"
      @close="handleCloseInfoPanel"
      @clear="handleClearInfo"
      @feature-click="handleFeatureClick"
    />
  </div>
</template>

<script lang="ts" setup>
import { ref, computed, watch, onMounted, onUnmounted, nextTick } from "vue";
import { Message } from "@arco-design/web-vue";

// 导入组件
import MapContainer from "./components/MapContainer.vue";
import ControlPanel from "./components/ControlPanel.vue";
import Toolbar from "./components/Toolbar.vue";
import InfoPanel from "./components/InfoPanel.vue";

// 导入地图功能
import {
  destroy as destroy2D,
  FilterType,
  flyTo as flyTo2D,
  initMap as initMap2D,
  resetToHome as resetToHome2D,
  toggleLabelsLayer as toggleLabelsLayer2D,
  toggleMapFilter as toggleMapFilter2D,
} from "./openlayers/index";

import {
  clearPipeline3DTileset,
  clearTiltPhotography3DTileset,
  destroy as destroy3D,
  flyTo as flyTo3D,
  initMap as initMap3D,
  loadTiltPhotography3DTileset,
  resetToHome as resetToHome3D,
  switchBaseMap as switchBaseMap3D,
  toggleLabelsLayer as toggleLabelsLayer3D,
  togglePipelineLayer as togglePipelineLayer3D,
  togglePipelinePointLayer as togglePipelinePointLayer3D,
} from "./cesium/index";

import { loadPipeline3DTileset } from "./cesium/index";
import { CESIUM_CONFIG, MAP_CONFIG, TILE_SERVICES } from "./config";
import {
  IAreaStyle,
  IMarker,
  IProps,
  ITrackPoint,
  ITrackStyle,
} from "./type.ts";

// 导入测量功能
import {
  clearMeasure as clearMeasure2D,
  finishCurrentMeasurement as finishCurrentMeasurement2D,
  measureCircle as measureCircle2D,
  measureLine as measureLine2D,
  type MeasurementResult,
  measurePolygon as measurePolygon2D,
  setMeasurementCompleteCallback as setMeasurementCompleteCallback2D,
  setTooltipTexts as setTooltipTexts2D,
} from "./2Dmeasurement";

import {
  clearMeasure as clearMeasure3D,
  finishCurrentMeasurement as finishCurrentMeasurement3D,
  measureCircle as measureCircle3D,
  measureLine as measureLine3D,
  measurePolygon as measurePolygon3D,
  setMeasurementCompleteCallback as setMeasurementCompleteCallback3D,
  setTooltipTexts as setTooltipTexts3D,
} from "./3Dmeasurement";

const props = withDefaults(defineProps<IProps>(), {
  center: () => MAP_CONFIG.defaultCenter,
  zoom: MAP_CONFIG.defaultZoom,
  minZoom: MAP_CONFIG.minZoom,
  maxZoom: MAP_CONFIG.maxZoom,
  zoomControl: true,
  containerId: "",
  markers: () => [],
  markerIcons: () => ({}),
  enableThreeD: false,
  showThreeDButton: false,
  enableTerrain: false,
  tooltipTexts: () => ({
    distance: undefined,
    area: undefined,
    radius: "半径",
    diameter: "直径",
  }),
  heading: CESIUM_CONFIG.camera.defaultHeading,
  pitch: CESIUM_CONFIG.camera.defaultPitch,
  roll: CESIUM_CONFIG.camera.defaultRoll,
  showPipeAnalysis: true,
  showPipelineModel: true,
  showTiltPhotography: true,
  showPipelinePoints: true,
  showPipelineLines: true,
  showLabels: true,
  showControlPanel: true,
  showToolbar: true,
  showInfoPanel: true,
});

const emit = defineEmits<{
  "map-click": [data: any];
  "marker-click": [data: any];
  "feature-click": [data: any];
  "cluster-click": [data: any];
  "measurement-complete": [result: MeasurementResult];
  "pipe-analysis-complete": [result: any];
}>();

// 响应式数据
const mapContainerRef = ref<HTMLElement>();
const mapInstance = ref<any>(null);
const isLoading = ref(false);
const loadingText = ref("地图加载中...");
const enableThreeD = ref(props.enableThreeD);
const showThreeDButton = ref(props.showThreeDButton);
const showControlPanel = ref(props.showControlPanel);
const showToolbar = ref(props.showToolbar);
const showInfoPanel = ref(props.showInfoPanel);

const fallbackContainerId = `map-container-${Date.now().toString(
  36
)}-${Math.random().toString(36).slice(2, 10)}`;
const containerId = computed(() => props.containerId || fallbackContainerId);

// 图层状态
const showLabels = ref(props.showLabels);
const showPipelineLines = ref(props.showPipelineLines);
const showPipelinePoints = ref(props.showPipelinePoints);
const showPipelineModel = ref(props.showPipelineModel);
const showTiltPhotography = ref(props.showTiltPhotography);
const enablePipeAnalysis = ref(props.showPipeAnalysis);
const layerStatesRef = ref({ pipeAnalysis: enablePipeAnalysis.value });

// 测量状态
const currentMeasurement = ref<string | null>(null);
const measurementResult = ref<MeasurementResult | null>(null);

// 滤镜状态
const currentFilter = ref<FilterType>(FilterType.NORMAL);

// 点击数据
const clickData = ref<any>(null);

const handlePipeAnalysisCompleteEvent = (result: any) => {
  emit("pipe-analysis-complete", result);
};

const normalizeCenter = (center?: number[]): [number, number] => {
  if (Array.isArray(center) && center.length >= 2) {
    return [Number(center[0]), Number(center[1])] as [number, number];
  }

  return [
    Number(MAP_CONFIG.defaultCenter[0]),
    Number(MAP_CONFIG.defaultCenter[1]),
  ] as [number, number];
};

const currentCenter = computed<[number, number]>(() =>
  normalizeCenter(props.center)
);
const currentZoom = computed(() => props.zoom ?? MAP_CONFIG.defaultZoom);

// 计算属性
const is3DMode = computed(() => enableThreeD.value);

// 方法
const handleMapReady = async (container: HTMLElement) => {
  mapContainerRef.value = container;
  await initializeMap();
};

const initializeMap = async () => {
  if (!mapContainerRef.value) return;

  isLoading.value = true;
  loadingText.value = "地图初始化中...";

  try {
    if (enableThreeD.value) {
      await initialize3DMap();
    } else {
      await initialize2DMap();
    }
  } catch (error) {
    console.error("地图初始化失败:", error);
    Message.error("地图初始化失败");
  } finally {
    isLoading.value = false;
  }
};

const initialize2DMap = async () => {
  if (!mapContainerRef.value) return;

  const result = await initMap2D(
    mapContainerRef.value,
    props,
    emit,
    true,
    layerStatesRef,
    undefined,
    handlePipeAnalysisCompleteEvent
  );

  mapInstance.value = result?.map ?? null;

  // 设置测量回调
  setMeasurementCompleteCallback2D((result: MeasurementResult) => {
    measurementResult.value = result;
    emit("measurement-complete", result);
  });

  // 设置测量提示文本
  setTooltipTexts2D(props.tooltipTexts);

  currentFilter.value = FilterType.NORMAL;

  if (mapInstance.value) {
    toggleLabelsLayer2D(mapInstance.value, showLabels.value);
  }

  console.log("2D地图初始化完成");
};

const initialize3DMap = async () => {
  if (!mapContainerRef.value) return;

  const viewer = await initMap3D(
    mapContainerRef.value,
    props,
    emit,
    true,
    layerStatesRef,
    undefined,
    handlePipeAnalysisCompleteEvent
  );

  mapInstance.value = viewer;

  // 设置测量回调
  setMeasurementCompleteCallback3D((result: MeasurementResult) => {
    measurementResult.value = result;
    emit("measurement-complete", result);
  });

  // 设置测量提示文本
  setTooltipTexts3D(props.tooltipTexts);

  applyLabelsVisibility(showLabels.value);
  applyPipelineLinesVisibility(showPipelineLines.value);
  applyPipelinePointsVisibility(showPipelinePoints.value);
  applyPipelineModelVisibility(showPipelineModel.value);
  applyTiltPhotographyVisibility(showTiltPhotography.value);

  console.log("3D地图初始化完成");
};

const handleToggle3D = async (enabled: boolean) => {
  if (isLoading.value) return;

  enableThreeD.value = enabled;
  await switchMapMode();
};

const switchMapMode = async () => {
  const previousInstance = mapInstance.value;

  if (previousInstance) {
    if (enableThreeD.value) {
      destroy2D(previousInstance);
    } else {
      destroy3D(previousInstance);
    }
  }

  mapInstance.value = null;
  await initializeMap();
};

// 图层控制方法
const handleBaseMapChange = async (type: "vector" | "image" | "terrain") => {
  if (!mapInstance.value) return;

  try {
    if (enableThreeD.value) {
      await switchBaseMap3D(mapInstance.value, type);
    } else {
      // 2D地图的底图切换逻辑
      console.log("2D地图底图切换:", type);
    }
  } catch (error) {
    console.error("底图切换失败:", error);
    Message.error("底图切换失败");
  }
};

const applyLabelsVisibility = (visible: boolean) => {
  showLabels.value = visible;

  if (!mapInstance.value) {
    return;
  }

  try {
    if (enableThreeD.value) {
      toggleLabelsLayer3D(mapInstance.value, visible);
    } else {
      toggleLabelsLayer2D(mapInstance.value, visible);
    }
  } catch (error) {
    console.error("标注图层切换失败:", error);
  }
};

const handleLabelsToggle = (visible: boolean) => {
  applyLabelsVisibility(visible);
};

const handleToggleLabels = () => {
  applyLabelsVisibility(!showLabels.value);
};

const applyPipelineLinesVisibility = (visible: boolean) => {
  showPipelineLines.value = visible;

  if (!mapInstance.value) {
    return;
  }

  try {
    if (enableThreeD.value) {
      togglePipelineLayer3D(mapInstance.value, visible);
    } else {
      console.log("2D地图管线图层切换:", visible);
    }
  } catch (error) {
    console.error("管线图层切换失败:", error);
  }
};

const handlePipelineLinesToggle = (visible: boolean) => {
  applyPipelineLinesVisibility(visible);
};

const handleTogglePipelineLines = () => {
  applyPipelineLinesVisibility(!showPipelineLines.value);
};

const applyPipelinePointsVisibility = (visible: boolean) => {
  showPipelinePoints.value = visible;

  if (!mapInstance.value) {
    return;
  }

  try {
    if (enableThreeD.value) {
      togglePipelinePointLayer3D(mapInstance.value, visible);
    } else {
      console.log("2D地图管点图层切换:", visible);
    }
  } catch (error) {
    console.error("管点图层切换失败:", error);
  }
};

const handlePipelinePointsToggle = (visible: boolean) => {
  applyPipelinePointsVisibility(visible);
};

const handleTogglePipelinePoints = () => {
  applyPipelinePointsVisibility(!showPipelinePoints.value);
};

const applyPipelineModelVisibility = (visible: boolean) => {
  showPipelineModel.value = visible;

  if (!mapInstance.value) {
    return;
  }

  if (!enableThreeD.value) {
    console.warn("3D管网建模仅在3D模式下可用");
    return;
  }

  try {
    if (visible) {
      loadPipeline3DTileset(mapInstance.value, {}, props);
    } else {
      clearPipeline3DTileset(mapInstance.value);
    }
  } catch (error) {
    console.error("3D管网建模切换失败:", error);
  }
};

const handlePipelineModelToggle = (visible: boolean) => {
  applyPipelineModelVisibility(visible);
};

const handleTogglePipelineModel = () => {
  applyPipelineModelVisibility(!showPipelineModel.value);
};

const applyTiltPhotographyVisibility = (visible: boolean) => {
  showTiltPhotography.value = visible;

  if (!mapInstance.value) {
    return;
  }

  if (!enableThreeD.value) {
    console.warn("倾斜摄影仅在3D模式下可用");
    return;
  }

  try {
    if (visible) {
      loadTiltPhotography3DTileset(mapInstance.value, {});
    } else {
      clearTiltPhotography3DTileset(mapInstance.value);
    }
  } catch (error) {
    console.error("倾斜摄影切换失败:", error);
  }
};

const handleTiltPhotographyToggle = (visible: boolean) => {
  applyTiltPhotographyVisibility(visible);
};

const handleToggleTiltPhotography = () => {
  applyTiltPhotographyVisibility(!showTiltPhotography.value);
};

// 测量方法
const handleMeasureLine = () => {
  if (!mapInstance.value) return;

  try {
    currentMeasurement.value = "line";
    if (enableThreeD.value) {
      measureLine3D(mapInstance.value);
    } else {
      measureLine2D(mapInstance.value);
    }
  } catch (error) {
    console.error("距离测量失败:", error);
  }
};

const handleMeasureArea = () => {
  if (!mapInstance.value) return;

  try {
    currentMeasurement.value = "area";
    if (enableThreeD.value) {
      measurePolygon3D(mapInstance.value);
    } else {
      measurePolygon2D(mapInstance.value);
    }
  } catch (error) {
    console.error("面积测量失败:", error);
  }
};

const handleMeasureCircle = () => {
  if (!mapInstance.value) return;

  try {
    currentMeasurement.value = "circle";
    if (enableThreeD.value) {
      measureCircle3D(mapInstance.value);
    } else {
      measureCircle2D(mapInstance.value);
    }
  } catch (error) {
    console.error("圆形测量失败:", error);
  }
};

const handleClearMeasure = () => {
  if (!mapInstance.value) return;

  try {
    currentMeasurement.value = null;
    measurementResult.value = null;
    if (enableThreeD.value) {
      clearMeasure3D(mapInstance.value);
    } else {
      clearMeasure2D(mapInstance.value);
    }
  } catch (error) {
    console.error("清除测量失败:", error);
  }
};

// 其他方法
const handleFlyTo = () => {
  if (!mapInstance.value) return;

  try {
    if (enableThreeD.value) {
      flyTo3D(mapInstance.value, currentCenter.value, currentZoom.value);
    } else {
      flyTo2D(mapInstance.value, currentCenter.value, currentZoom.value);
    }
  } catch (error) {
    console.error("飞行失败:", error);
  }
};

const handleResetToHome = () => {
  if (!mapInstance.value) return;

  try {
    if (enableThreeD.value) {
      resetToHome3D(mapInstance.value, currentCenter.value, currentZoom.value);
    } else {
      resetToHome2D(mapInstance.value, currentCenter.value, currentZoom.value);
    }
  } catch (error) {
    console.error("重置失败:", error);
  }
};

const handleToggleFullscreen = () => {
  // 全屏切换逻辑
  console.log("全屏切换");
};

const handleFilterToggle = async () => {
  if (!mapInstance.value) return;

  try {
    if (enableThreeD.value) {
      // 3D地图滤镜切换逻辑
      console.log("3D地图滤镜切换");
    } else {
      const newFilter = await toggleMapFilter2D(mapInstance.value);
      currentFilter.value = newFilter;
    }
  } catch (error) {
    console.error("滤镜切换失败:", error);
  }
};

const handlePipeAnalysisToggle = (enabled: boolean) => {
  enablePipeAnalysis.value = enabled;
  layerStatesRef.value.pipeAnalysis = enabled;
  console.log("爆管分析切换:", enabled);
};

const handleTogglePipeAnalysis = () => {
  handlePipeAnalysisToggle(!enablePipeAnalysis.value);
};

const handleBaseMapMenu = () => {
  // 底图菜单逻辑
  console.log("底图菜单");
};

const handleCloseInfoPanel = () => {
  showInfoPanel.value = false;
};

const handleClearInfo = () => {
  clickData.value = null;
  measurementResult.value = null;
};

const handleFeatureClick = (feature: any) => {
  console.log("要素点击:", feature);
};

// 生命周期
onMounted(() => {
  // 组件挂载后的初始化逻辑
});

onUnmounted(() => {
  // 组件卸载前的清理逻辑
  if (mapInstance.value) {
    if (enableThreeD.value) {
      destroy3D(mapInstance.value);
    } else {
      destroy2D(mapInstance.value);
    }
  }
});

// 监听props变化
watch(
  () => props.enableThreeD,
  (value) => {
    if (typeof value !== "boolean") return;
    if (value === enableThreeD.value) return;
    enableThreeD.value = value;
    if (mapContainerRef.value) {
      switchMapMode();
    }
  }
);

watch(
  () => props.showThreeDButton,
  (value) => {
    if (typeof value !== "boolean") return;
    showThreeDButton.value = value;
  }
);

watch(
  () => props.showControlPanel,
  (value) => {
    if (typeof value !== "boolean") return;
    showControlPanel.value = value;
  }
);

watch(
  () => props.showToolbar,
  (value) => {
    if (typeof value !== "boolean") return;
    showToolbar.value = value;
  }
);

watch(
  () => props.showInfoPanel,
  (value) => {
    if (typeof value !== "boolean") return;
    showInfoPanel.value = value;
  }
);

watch(
  () => props.showLabels,
  (value) => {
    if (typeof value !== "boolean") return;
    applyLabelsVisibility(value);
  }
);

watch(
  () => props.showPipelineLines,
  (value) => {
    if (typeof value !== "boolean") return;
    showPipelineLines.value = value;
    if (enableThreeD.value && mapInstance.value) {
      applyPipelineLinesVisibility(value);
    }
  }
);

watch(
  () => props.showPipelinePoints,
  (value) => {
    if (typeof value !== "boolean") return;
    showPipelinePoints.value = value;
    if (enableThreeD.value && mapInstance.value) {
      applyPipelinePointsVisibility(value);
    }
  }
);

watch(
  () => props.showPipelineModel,
  (value) => {
    if (typeof value !== "boolean") return;
    showPipelineModel.value = value;
    if (enableThreeD.value && mapInstance.value) {
      applyPipelineModelVisibility(value);
    }
  }
);

watch(
  () => props.showTiltPhotography,
  (value) => {
    if (typeof value !== "boolean") return;
    showTiltPhotography.value = value;
    if (enableThreeD.value && mapInstance.value) {
      applyTiltPhotographyVisibility(value);
    }
  }
);

watch(
  () => props.showPipeAnalysis,
  (value) => {
    if (typeof value !== "boolean") return;
    enablePipeAnalysis.value = value;
    layerStatesRef.value.pipeAnalysis = value;
  }
);

watch(
  () => props.center,
  () => {
    if (mapInstance.value) {
      handleResetToHome();
    }
  }
);

watch(
  () => props.zoom,
  () => {
    if (mapInstance.value) {
      handleResetToHome();
    }
  }
);
</script>

<style scoped>
.map-view-container {
  position: relative;
  width: 100%;
  height: 100%;
  overflow: hidden;
}
</style>
