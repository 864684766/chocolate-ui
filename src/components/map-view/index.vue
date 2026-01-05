<script lang="ts" setup>
import "ol/ol.css";
import "cesium/Build/CesiumUnminified/Widgets/widgets.css";
import "@icon-park/vue-next/styles/index.css";
import { LoadingOne, Refresh as IconRefresh } from "@icon-park/vue-next";
import { computed, nextTick, onMounted, onUnmounted, ref, watch } from "vue";

import { type MeasurementResult } from "./2Dmeasurement";
import {
  addMarkers as addMarkers3D,
  clearMarkers as clearMarkers3D,
  clearTiltPhotography3DTileset,
  destroy as destroy3D,
  initMap as initMap3D,
  loadTiltPhotography3DTileset,
  removeTiltPhotography3DTilesetById,
} from "./cesium";
import { CESIUM_CONFIG, MAP_CONFIG } from "./config";
import {
  addMarkers as addMarkers2D,
  applyMapFilter as applyMapFilter2D,
  clearMarkers as clearMarkers2D,
  destroy as destroy2D,
  FilterType,
  initMap as initMap2D,
  toggleMapFilter as toggleMapFilter2D,
} from "./openlayers";
import {
  loadVectorLayer as loadVectorLayerManager,
  removeVectorLayer as removeVectorLayerManager,
  type IVectorLayerStyle,
} from "./managers/vector-layer";
import { IAreaStyle, IMarker, IProps, ITrackPoint, ITrackStyle } from "./type";

// 导入工具函数模块
import { createSafeMethod } from "./utils/method-queue";

// 导入功能管理模块
import {
  flyTo as flyToNav,
  resetToHome as resetToHomeNav,
} from "./managers/navigation";
import { clearHighlight as clearHighlightManager } from "./managers/highlight";
import {
  switchBaseMapUrl as switchBaseMapUrlManager,
  toggleMapAnnotation as toggleMapAnnotationManager,
} from "./managers/base-map-labels";
import {
  initializeMeasurementTool as initializeMeasurementToolManager,
  startDistanceMeasurement as startDistanceMeasurementManager,
  startAreaMeasurement as startAreaMeasurementManager,
  startCircleMeasurement as startCircleMeasurementManager,
  finishMeasurement as finishMeasurementManager,
  clearAllMeasurements as clearAllMeasurementsManager,
  setTooltipTexts as setTooltipTextsManager,
} from "./managers/measurement-manager";
import {
  showArea as showAreaManager,
  hideArea as hideAreaManager,
} from "./managers/areas";
import {
  showTrack as showTrackManager,
  hideTrack as hideTrackManager,
} from "./managers/tracks";
import {
  loadMvtLayer as loadMvtLayerManager,
  removeMvtLayer as removeMvtLayerManager,
} from "./managers/mvt-layer";

const props = withDefaults(defineProps<IProps>(), {
  center: () => MAP_CONFIG.defaultCenter,
  zoom: MAP_CONFIG.defaultZoom,
  minZoom: MAP_CONFIG.minZoom,
  maxZoom: MAP_CONFIG.maxZoom,
  zoomControl: true,
  containerId: "",
  enableThreeD: false, // 启用3D功能
  showThreeDButton: false,
  enableTerrain: false, // 默认启用地形
  tooltipTexts: () => ({
    distance: undefined,
    area: undefined,
    radius: "半径",
    diameter: "直径",
  }),
  heading: CESIUM_CONFIG.camera.defaultHeading,
  pitch: CESIUM_CONFIG.camera.defaultPitch,
  roll: CESIUM_CONFIG.camera.defaultRoll,
  mapFilter: "normal",
  showFilterControl: true,
  showResetButton: true, // 是否显示重置视角按钮，默认显示
});

// 导入点击事件类型
import type { MapClickData } from "./config";

// 事件定义
const emit = defineEmits<{
  "map-click": [clickData: MapClickData];
  "map-ready": [data: { map: any; type: "2d" | "3d" }];
  "marker-click": [marker: IMarker];
  "area-click": [area: { id: string; name?: string; data?: any }];
  "measurement-complete": [result: MeasurementResult];
}>();

// 定义响应式变量
const mapContainer = ref<HTMLElement>();
const mapInstance = ref<any>(null);
const currentMapType = ref<"2d" | "3d">("2d");
const isMapReady = ref(false);

// 添加方法队列系统
const pendingMethodQueue = ref<
  Array<{
    name: string;
    args: any[];
    resolve: (value?: any) => void;
    reject: (reason?: any) => void;
  }>
>([]);

// 地图管理器实例已删除，现在直接使用导入的函数
const currentContainerId = ref("");

// 测量工具相关状态
const measurementTool = ref<any>(null);
const isMeasuring = ref(false);
const measurementResults = ref<MeasurementResult[]>([]);
const activeMeasurementType = ref<"distance" | "area" | "circle" | null>(null);

// 图层加载状态
const layerLoadingStates = ref({
  tiltPhotography: false,
});

// 图层控制状态
const layerStates = ref({
  baseLayer: true, // 底图图层
  labelsLayer: true, // 标注图层（已移除，保留以兼容类型）
  tiltPhotography: false, //倾斜摄影
});

// 当前底图URL（用于记录当前使用的底图）
const currentBaseMapUrl = ref<string>("");

// 当前标注图层URL和显示状态（用于地图切换时恢复）
const currentLabelsUrl = ref<string>("");
const isLabelsVisible = ref<boolean>(false);

// 保存的标记点数据（用于地图切换时恢复）
const savedMarkers = ref<IMarker[]>([]);

// 滤镜状态
const currentFilterType = ref<FilterType>(
  props.mapFilter === "sepia" ? FilterType.SEPIA : FilterType.NORMAL
);

// 图层管理
const areasLayer = ref<any>(null);
const tracksLayer = ref<any>(null);

// 数据存储
interface AreaData {
  feature: any;
  style: IAreaStyle;
  outlineEntity?: any; // 3D模式下的边框实体
  labelEntity?: any; // 3D模式下的标签实体
}

const areasData = ref<Map<string, AreaData>>(new Map());
const tracksData = ref<
  Map<string | number, { features: any[]; style: ITrackStyle }>
>(new Map());

// 计算属性
const finalContainerId = computed(() => {
  return props.containerId || currentContainerId.value;
});

/**
 * 初始化地图容器ID
 */
const initContainerId = () => {
  if (!props.containerId) {
    currentContainerId.value = `map-container-${Date.now()}-${Math.random()
      .toString(36)
      .slice(2, 9)}`;
  }
};

/**
 * 加载矢量要素图层
 * @param layerUrl 矢量图层数据URL地址，支持GeoJSON格式的WFS服务
 * @param layerId 图层唯一标识符，用于后续移除图层
 * @param style 图层样式配置（可选）
 */
const _loadVectorLayer = async (
  layerUrl: string,
  layerId: string,
  style?: IVectorLayerStyle
) => {
  if (!mapInstance.value) {
    console.warn("地图组件未初始化");
    return;
  }

  try {
    await loadVectorLayerManager(
      layerUrl,
      layerId,
      mapInstance,
      currentMapType,
      style
    );
    console.log(`矢量图层 ${layerId} 加载成功`);
  } catch (error) {
    console.error(`加载矢量图层 ${layerId} 失败:`, error);
  }
};

/**
 * 移除矢量要素图层
 * @param layerId 图层唯一标识符
 */
const _removeVectorLayer = async (layerId: string) => {
  if (!mapInstance.value) {
    console.warn("地图组件未初始化");
    return;
  }

  try {
    await removeVectorLayerManager(layerId, mapInstance, currentMapType);
    console.log(`矢量图层 ${layerId} 移除成功`);
  } catch (error) {
    console.error(`移除矢量图层 ${layerId} 失败:`, error);
  }
};

/**
 * 初始化地图 - 使用动态导入避免SSR问题
 * @param baseMapUrl 底图服务URL地址，如果为空字符串，则不设置底图
 */
const initMap = async (baseMapUrl: string = "") => {
  if (!mapContainer.value) return;

  try {
    console.log(`开始初始化${currentMapType.value}地图...`);

    if (currentMapType.value === "3d") {
      await init3DMap(baseMapUrl);
    } else {
      await init2DMap(baseMapUrl);
    }

    emit("map-ready", { map: mapInstance.value, type: currentMapType.value });

    // 地图初始化完成后，初始化测量工具
    await nextTick();
    initializeMeasurementTool();

    // 初始化完成后，应用默认图层状态
    // 供水管点和供水管线图层已移除，由调用侧通过loadMvtLayer方法控制
    // 管网建模图层已移除，由调用侧通过loadTiltPhotographyLayer方法控制

    // 执行队列中的待处理方法
    await executePendingMethods();
  } catch (error) {
    console.error("Failed to initialize map:", error);
    // 降级处理：显示占位符
    if (mapContainer.value) {
      mapContainer.value.innerHTML = `
        <div class="w-full h-full flex items-center justify-center bg-gray-100 text-gray-600">
          <div>地图加载失败，请检查网络连接</div>
        </div>
      `;
    }
  }
};

/**
 * 初始化3D地图 - Cesium
 * @param baseMapUrl 底图服务URL地址，如果为空字符串，则不设置底图
 */
const init3DMap = async (baseMapUrl: string = "") => {
  // 清理现有的2D地图（只有当它是OpenLayers实例时）
  if (mapInstance.value && typeof mapInstance.value.setTarget === "function") {
    mapInstance.value.setTarget(undefined);
  }
  // 清理现有的3D地图（Cesium实例）
  if (mapInstance.value && typeof mapInstance.value.destroy === "function") {
    try {
      mapInstance.value.destroy();
    } catch (error) {
      console.warn("清理3D地图时出错:", error);
    }
  }

  // 重置地图实例和图层引用
  mapInstance.value = null;
  areasLayer.value = null;
  tracksLayer.value = null;

  if (!mapContainer.value) return;

  try {
    console.log("开始初始化3D地图...");

    // 确保容器是干净的
    mapContainer.value.innerHTML = "";
    mapInstance.value = await initMap3D(
      mapContainer.value,
      props,
      emit,
      baseMapUrl
    );

    // 如果传入了底图URL，更新当前底图URL状态
    if (baseMapUrl) {
      currentBaseMapUrl.value = baseMapUrl;
    }

    isMapReady.value = true;
    console.log("3D地图初始化完成");
    console.log(
      "3D模式下不使用OpenLayers图层，areasLayer和tracksLayer设为null"
    );
  } catch (error: any) {
    console.error("3D地图初始化失败:", error);
    // 如果Cesium加载失败，显示错误信息
    if (mapContainer.value) {
      mapContainer.value.innerHTML = `
        <div class="w-full h-full flex items-center justify-center bg-gray-100 text-gray-600">
          <div class="text-center">
            <div class="mb-2">3D地图加载失败</div>
            <div class="text-sm text-red-600">错误: ${error.message}</div>
            <div class="text-sm mt-2">请检查:</div>
            <div class="text-xs mt-1">
              <div>• Cesium库是否正确加载</div>
              <div>• 瓦片服务是否可访问</div>
              <div>• 网络连接是否正常</div>
            </div>
          </div>
        </div>
      `;
    }
    throw error;
  }
};

/**
 * 初始化2D地图 - OpenLayers
 * @param baseMapUrl 底图服务URL地址，如果为空字符串，则不设置底图
 */
const init2DMap = async (baseMapUrl: string = "") => {
  // 清理现有的3D地图
  if (mapInstance.value && typeof mapInstance.value.destroy === "function") {
    mapInstance.value.destroy();
  }

  if (!mapContainer.value) return;

  try {
    console.log("开始初始化2D地图...");

    // 确保容器是干净的
    mapContainer.value.innerHTML = "";

    // 初始化2D地图
    const mapResult = await initMap2D(
      mapContainer.value,
      props,
      emit,
      baseMapUrl
    );

    // 设置地图实例和图层引用
    mapInstance.value = mapResult.map;
    areasLayer.value = mapResult.areasLayer;
    tracksLayer.value = mapResult.tracksLayer;

    // 如果传入了底图URL，更新当前底图URL状态
    if (baseMapUrl) {
      currentBaseMapUrl.value = baseMapUrl;
    }

    isMapReady.value = true;
    console.log("2D地图初始化完成，图层引用已设置");
    console.log("areasLayer是否存在:", !!areasLayer.value);
    console.log("tracksLayer是否存在:", !!tracksLayer.value);
  } catch (error) {
    console.error("2D地图初始化失败:", error);
    // 设置默认状态，避免无限等待
    isMapReady.value = true;
  }
};

/**
 * 飞到指定位置（原始方法）
 */
const _flyTo = async (
  center: [number, number],
  zoom: number,
  cameraOptions?: { heading?: number; pitch?: number; roll?: number }
) => {
  await flyToNav(center, zoom, cameraOptions, mapInstance, currentMapType);
};

/**
 * 显示轨迹（统一入口）（原始方法）
 * @param trackId 轨迹ID
 * @param trackPoints 轨迹点数组
 * @param style 轨迹样式
 * @param flyToTrack 是否自动飞行到轨迹起点，默认为true
 */
const _showTrack = async (
  trackId: string | number,
  trackPoints: ITrackPoint[],
  style: ITrackStyle = {},
  flyToTrack: boolean = true
) => {
  await showTrackManager(
    trackId,
    trackPoints,
    style,
    flyToTrack,
    mapInstance,
    currentMapType,
    tracksLayer,
    tracksData,
    _flyTo,
    props.zoom
  );
};

/**
 * 隐藏轨迹（统一入口）（原始方法）
 * @param trackId 轨迹ID，如果不提供则隐藏所有轨迹
 */
const _hideTrack = (trackId?: string | number) => {
  hideTrackManager(
    trackId,
    mapInstance,
    currentMapType,
    tracksLayer,
    tracksData
  );
};

/**
 * 显示区域 - 主入口函数，根据地图类型调用不同的实现（原始方法）
 * @param areaId 区域ID
 * @param coordinates 区域坐标数组 [[lng, lat], [lng, lat], ...]
 * @param style 区域样式
 * @param flyToArea 是否自动飞行到区域中心，默认为true
 */
const _showArea = async (
  areaId: string,
  coordinates: Array<[number, number]>,
  style: IAreaStyle = {},
  flyToArea: boolean = true
) => {
  await showAreaManager(
    areaId,
    coordinates,
    style,
    flyToArea,
    mapInstance,
    currentMapType,
    areasLayer,
    areasData,
    _flyTo,
    props.zoom
  );
};

// 区域工具函数已提取到 utils/area-utils.ts

/**
 * 隐藏区域 - 支持2D和3D模式
 * @param areaId 区域ID，如果不提供则隐藏所有区域
 */
const _hideArea = (areaId?: string) => {
  hideAreaManager(areaId, mapInstance, currentMapType, areasLayer, areasData);
};

/**
 * 复位到中心点
 */
const _resetToHome = async () => {
  await resetToHomeNav(
    [props.center[0], props.center[1]],
    props.zoom,
    {
      heading: props.heading,
      pitch: props.pitch,
      roll: props.roll,
    },
    mapInstance,
    currentMapType
  );
};

/**
 * 保存当前区域和轨迹参数（用于地图切换后恢复）
 * @returns 保存的区域和轨迹参数
 */
const saveCurrentAreasAndTracks = () => {
  const savedAreasParams: Array<{
    areaId: string;
    coordinates: Array<[number, number]>;
    style: any;
  }> = [];
  const savedTracksParams: Array<{
    trackId: string | number;
    trackPoints: any[];
    style: any;
  }> = [];

  // 收集当前显示的区域参数
  for (const [areaId, areaData] of areasData.value) {
    const extendedAreaData = areaData as any;
    if (
      extendedAreaData.originalCoordinates &&
      extendedAreaData.originalStyle
    ) {
      savedAreasParams.push({
        areaId: areaId,
        coordinates: extendedAreaData.originalCoordinates,
        style: extendedAreaData.originalStyle,
      });
    }
  }

  // 收集当前显示的轨迹参数
  for (const [trackId, trackData] of tracksData.value) {
    const extendedTrackData = trackData as any;
    if (
      extendedTrackData.originalTrackPoints &&
      extendedTrackData.originalStyle
    ) {
      savedTracksParams.push({
        trackId: trackId,
        trackPoints: extendedTrackData.originalTrackPoints,
        style: extendedTrackData.originalStyle,
      });
    }
  }

  return { savedAreasParams, savedTracksParams };
};

/**
 * 保存当前测量结果和tooltips（用于地图切换后恢复）
 * @returns 保存的测量结果和tooltips数据
 */
const saveCurrentMeasurements = () => {
  const savedMeasurementResults = [...measurementResults.value];
  const savedTooltips = Array.from(
    document.querySelectorAll(".measurement-result-tooltip")
  ).map((tooltip: any) => ({
    innerHTML: tooltip.innerHTML,
    style: {
      left: tooltip.style.left,
      top: tooltip.style.top,
      position: tooltip.style.position,
      background: tooltip.style.background,
      borderRadius: tooltip.style.borderRadius,
      color: tooltip.style.color,
      padding: tooltip.style.padding,
      opacity: tooltip.style.opacity,
      whiteSpace: tooltip.style.whiteSpace,
      fontSize: tooltip.style.fontSize,
      pointerEvents: tooltip.style.pointerEvents,
      zIndex: tooltip.style.zIndex,
    },
    circleCenter: tooltip.getAttribute("data-circle-center"),
  }));

  return { savedMeasurementResults, savedTooltips };
};

/**
 * 清理当前地图实例和图层
 */
const cleanupCurrentMap = async () => {
  if (!mapInstance.value) return;

  if (currentMapType.value === "3d") {
    await destroy3D(mapInstance.value);
  } else {
    // 2D地图切换前，彻底清理所有图层
    try {
      const { cleanupEnhancedOpenLayersCluster } = await import(
        "./openlayers-cluster-enhanced"
      );
      cleanupEnhancedOpenLayersCluster();
      console.log("✅ 增强聚合系统已清理");

      const layers = mapInstance.value.getLayers().getArray();
      const layersToRemove = layers.slice(2);
      layersToRemove.forEach((layer: any) => {
        mapInstance.value.removeLayer(layer);
      });
      console.log(`清理了 ${layersToRemove.length} 个2D业务图层`);
    } catch (cleanupError) {
      console.warn("2D图层清理时出错:", cleanupError);
    }
    destroy2D(mapInstance.value);
  }

  mapInstance.value = null;
  areasLayer.value = null;
  tracksLayer.value = null;

  if (mapContainer.value) {
    mapContainer.value.innerHTML = "";
  }
};

/**
 * 恢复地图图层和状态（底图、标记点、标注图层）
 * @param savedBaseMapUrl 保存的底图URL
 * @param savedLabelsUrl 保存的标注图层URL
 * @param savedLabelsVisible 保存的标注图层显示状态
 */
const restoreMapLayers = async (
  savedBaseMapUrl: string,
  savedLabelsUrl: string,
  savedLabelsVisible: boolean
) => {
  // 如果之前有底图URL但初始化时未设置，则切换底图
  if (savedBaseMapUrl && !currentBaseMapUrl.value) {
    await nextTick();
    setTimeout(async () => {
      try {
        await _switchBaseMapUrl(savedBaseMapUrl);
        console.log(`地图切换后恢复底图: ${savedBaseMapUrl}`);
      } catch (error) {
        console.warn("恢复底图失败:", error);
      }
    }, 200);
  }

  // 如果之前有标记点，在地图切换后恢复标记点
  if (savedMarkers.value.length > 0) {
    await nextTick();
    setTimeout(async () => {
      try {
        await _addMarkers(savedMarkers.value);
        console.log(`地图切换后恢复标记点: ${savedMarkers.value.length} 个`);
      } catch (error) {
        console.warn("恢复标记点失败:", error);
      }
    }, 300);
  }

  // 如果之前有标注图层，在地图切换后恢复标注图层
  if (savedLabelsUrl && savedLabelsVisible) {
    await nextTick();
    setTimeout(async () => {
      try {
        await _toggleMapAnnotation(true, savedLabelsUrl);
        console.log(`地图切换后恢复标注图层: ${savedLabelsUrl}`);
      } catch (error) {
        console.warn("恢复标注图层失败:", error);
      }
    }, 350);
  }
};

/**
 * 应用地图状态（图层状态和滤镜）
 */
const applyMapState = async () => {
  await nextTick();
  console.log("应用默认图层状态:", layerStates.value);

  setTimeout(async () => {
    // 在2D模式下应用当前滤镜
    if (currentMapType.value === "2d") {
      try {
        await applyMapFilter2D(mapInstance.value, currentFilterType.value);
        console.log(`2D地图滤镜应用完成: ${currentFilterType.value}`);
      } catch (error) {
        console.warn("应用滤镜失败:", error);
      }
    }
  }, 100);
};

/**
 * 恢复区域和轨迹数据
 * @param savedAreasParams 保存的区域参数
 * @param savedTracksParams 保存的轨迹参数
 */
const restoreAreasAndTracks = async (
  savedAreasParams: Array<{
    areaId: string;
    coordinates: Array<[number, number]>;
    style: any;
  }>,
  savedTracksParams: Array<{
    trackId: string | number;
    trackPoints: any[];
    style: any;
  }>
) => {
  console.log("恢复区域和轨迹数据...");

  // 恢复区域显示（不自动飞行）
  if (savedAreasParams.length > 0) {
    for (const areaParam of savedAreasParams) {
      try {
        await _showArea(
          areaParam.areaId,
          areaParam.coordinates,
          areaParam.style,
          false
        );
        console.log(`恢复区域显示: ${areaParam.areaId}`);
      } catch (error) {
        console.warn(`恢复区域 ${areaParam.areaId} 失败:`, error);
      }
    }
  }

  // 恢复轨迹显示（不自动飞行）
  if (savedTracksParams.length > 0) {
    for (const trackParam of savedTracksParams) {
      try {
        await _showTrack(
          trackParam.trackId,
          trackParam.trackPoints,
          trackParam.style,
          false
        );
        console.log(`恢复轨迹显示: ${trackParam.trackId}`);
      } catch (error) {
        console.warn(`恢复轨迹 ${trackParam.trackId} 失败:`, error);
      }
    }
  }
};

/**
 * 恢复测量结果和tooltips
 * @param savedMeasurementResults 保存的测量结果
 * @param savedTooltips 保存的tooltips数据
 */
const restoreMeasurements = (
  savedMeasurementResults: MeasurementResult[],
  savedTooltips: any[]
) => {
  measurementResults.value = savedMeasurementResults;

  setTimeout(() => {
    savedTooltips.forEach((tooltipData) => {
      const tooltip = document.createElement("div");
      tooltip.className = "measurement-result-tooltip";
      tooltip.innerHTML = tooltipData.innerHTML;
      Object.assign(tooltip.style, tooltipData.style);

      if (tooltipData.circleCenter) {
        tooltip.setAttribute("data-circle-center", tooltipData.circleCenter);
      }

      document.body.appendChild(tooltip);
    });

    console.log(
      `已恢复 ${savedMeasurementResults.length} 个测量结果和 ${savedTooltips.length} 个测量标注`
    );
  }, 500);
};

/**
 * 切换地图类型（2D/3D）并保持图层状态
 */
const _switchMapType = async (newType: "2d" | "3d") => {
  if (currentMapType.value === newType) return;

  console.log(`切换地图类型: ${currentMapType.value} -> ${newType}`);

  try {
    // 重置图层状态到默认值
    layerStates.value = {
      baseLayer: true,
      labelsLayer: true,
      tiltPhotography: false,
    };

    // 清除高亮
    await clearHighlight();

    // 保存当前状态
    const { savedAreasParams, savedTracksParams } = saveCurrentAreasAndTracks();
    const { savedMeasurementResults, savedTooltips } =
      saveCurrentMeasurements();
    const savedBaseMapUrl = currentBaseMapUrl.value;
    const savedLabelsUrl = currentLabelsUrl.value;
    const savedLabelsVisible = isLabelsVisible.value;

    // 停止任何正在进行的测量
    if (isMeasuring.value && mapInstance.value) {
      await clearAllMeasurements();
    }

    // 清理当前地图
    await cleanupCurrentMap();

    // 设置新的地图类型
    currentMapType.value = newType;
    isMapReady.value = false;
    await nextTick();

    // 初始化新地图
    await initMap(savedBaseMapUrl || "");

    if (!mapInstance.value) {
      throw new Error("地图实例初始化失败");
    }

    // 恢复图层和状态
    await restoreMapLayers(savedBaseMapUrl, savedLabelsUrl, savedLabelsVisible);
    await applyMapState();
    initializeMeasurementTool();
    await restoreAreasAndTracks(savedAreasParams, savedTracksParams);
    restoreMeasurements(savedMeasurementResults, savedTooltips);

    console.log(`地图切换完成，图层状态已重置为默认`);
  } catch (error) {
    console.error("地图切换失败:", error);
    if (mapContainer.value) {
      mapContainer.value.innerHTML = `
        <div class="w-full h-full flex items-center justify-center bg-gray-100 text-gray-600">
          <div class="text-center">
            <div class="mb-2">地图切换失败</div>
            <div class="text-sm text-red-600">错误: ${error}</div>
            <div class="text-sm mt-2">
              <button onclick="location.reload()" class="px-3 py-1 bg-blue-500 text-white rounded text-xs">
                刷新页面重试
              </button>
            </div>
          </div>
        </div>
      `;
    }
  }
};

/**
 * 初始化测量工具
 */
const initializeMeasurementTool = () => {
  initializeMeasurementToolManager(
    mapInstance,
    currentMapType,
    measurementTool,
    measurementResults,
    isMeasuring,
    activeMeasurementType,
    emit
  );
};

/**
 * 开始距离测量
 */
const _startDistanceMeasurement = async () => {
  await startDistanceMeasurementManager(
    mapInstance,
    currentMapType,
    measurementTool,
    isMeasuring,
    activeMeasurementType,
    initializeMeasurementTool
  );
};

/**
 * 开始面积测量
 */
const _startAreaMeasurement = async () => {
  await startAreaMeasurementManager(
    mapInstance,
    currentMapType,
    measurementTool,
    isMeasuring,
    activeMeasurementType,
    initializeMeasurementTool
  );
};

/**
 * 开始圆形测量
 */
const _startCircleMeasurement = async () => {
  await startCircleMeasurementManager(
    mapInstance,
    currentMapType,
    measurementTool,
    isMeasuring,
    activeMeasurementType,
    initializeMeasurementTool
  );
};

/**
 * 完成当前测量（手动结束，适合移动端）
 */
const _finishMeasurement = async () => {
  await finishMeasurementManager(
    mapInstance,
    currentMapType,
    isMeasuring,
    activeMeasurementType,
    emit
  );
};

// 停止测量函数已删除，使用clearAllMeasurements替代

/**
 * 清除所有测量结果
 */
const _clearAllMeasurements = async () => {
  await clearAllMeasurementsManager(
    mapInstance,
    currentMapType,
    measurementResults,
    isMeasuring,
    activeMeasurementType
  );
};

/**
 * 添加标记点
 * @param markers 标记点数组
 */
const _addMarkers = async (markers: IMarker[]) => {
  if (!mapInstance.value || !isMapReady.value) {
    console.warn("地图未初始化，无法添加标记点");
    return;
  }

  if (!markers || markers.length === 0) {
    console.warn("标记点数组为空，无需添加");
    return;
  }

  try {
    console.log("添加地图标记点:", markers.length, "个");

    // 保存标记点数据，用于地图切换时恢复
    savedMarkers.value = [...markers];

    if (currentMapType.value === "2d") {
      await addMarkers2D(mapInstance.value, markers);
    } else {
      await addMarkers3D(mapInstance.value, markers, emit);
    }

    console.log(`${currentMapType.value.toUpperCase()}标记点添加完成`);
  } catch (error) {
    console.error("添加标记点失败:", error);
  }
};

/**
 * 清除所有标记点
 */
const _clearAllMarkers = async () => {
  if (!mapInstance.value || !isMapReady.value) return;

  try {
    console.log("清除所有地图标记点");

    // 清空保存的标记点数据
    savedMarkers.value = [];

    if (currentMapType.value === "2d") {
      clearMarkers2D();
    } else {
      clearMarkers3D(mapInstance.value);
    }

    console.log(`${currentMapType.value.toUpperCase()}标记点清除完成`);
  } catch (error) {
    console.error("清除标记点失败:", error);
  }
};

/**
 * 切换底图
 * @param baseMapUrl 底图服务URL地址，支持XYZ瓦片格式，支持{z}/{x}/{y}参数替换
 */
const _switchBaseMapUrl = async (baseMapUrl: string) => {
  await switchBaseMapUrlManager(
    baseMapUrl,
    mapInstance,
    currentMapType,
    currentBaseMapUrl
  );
};

/**
 * 切换地图标注图层
 * @param visible 是否显示标注图层
 * @param labelsUrl 标注图层服务URL地址（可选，如果不提供则使用默认地址）
 */
const _toggleMapAnnotation = async (visible: boolean, labelsUrl?: string) => {
  await toggleMapAnnotationManager(
    visible,
    labelsUrl,
    mapInstance,
    currentMapType,
    currentLabelsUrl,
    isLabelsVisible
  );
};

/**
 * 加载MVT图层
 * @param layerUrl MVT图层服务URL地址，支持{z}/{x}/{y}参数替换
 * @param layerId 图层唯一标识符，用于后续移除图层
 * @note 样式由调用侧通过其他方式控制，组件仅负责加载和渲染图层
 */
const _loadMvtLayer = async (layerUrl: string, layerId: string) => {
  await loadMvtLayerManager(layerUrl, layerId, mapInstance, currentMapType);
};

/**
 * 移除MVT图层
 * @param layerId 图层唯一标识符
 */
const _removeMvtLayer = async (layerId: string) => {
  await removeMvtLayerManager(layerId, mapInstance, currentMapType);
};

/**
 * 加载倾斜摄影图层
 * @param baseUrl 倾斜摄影服务基础地址或 tileset.json URL
 * @param modelId 建模唯一标识符，用于后续移除图层。如果不提供，将使用 baseUrl 作为ID
 */
const _loadTiltPhotographyLayer = async (baseUrl: string, modelId?: string) => {
  if (!mapInstance.value) {
    console.warn("地图实例不存在，无法加载倾斜摄影");
    return;
  }

  if (!baseUrl) {
    console.warn("倾斜摄影服务地址为空，无法加载");
    return;
  }

  if (currentMapType.value !== "3d") {
    console.warn("倾斜摄影仅支持3D模式");
    return;
  }

  try {
    layerLoadingStates.value.tiltPhotography = true;
    console.log("开始加载倾斜摄影3D建模...");
    await loadTiltPhotography3DTileset(mapInstance.value, baseUrl, modelId);
    console.log("倾斜摄影3D建模加载完成");
  } catch (error) {
    console.error("加载倾斜摄影图层失败:", error);
    throw error;
  } finally {
    layerLoadingStates.value.tiltPhotography = false;
  }
};

/**
 * 根据建模ID移除单个倾斜摄影图层
 * @param modelId 建模唯一标识符
 */
const _removeTiltPhotographyLayerById = async (modelId: string) => {
  if (!mapInstance.value) {
    console.warn("地图实例不存在，无法移除倾斜摄影");
    return;
  }

  if (!modelId) {
    console.warn("建模ID为空，无法移除");
    return;
  }

  if (currentMapType.value !== "3d") {
    console.warn("倾斜摄影仅支持3D模式");
    return;
  }

  try {
    layerLoadingStates.value.tiltPhotography = true;
    console.log(`开始移除倾斜摄影3D建模 (ID: ${modelId})...`);
    removeTiltPhotography3DTilesetById(mapInstance.value, modelId);
    console.log(`倾斜摄影3D建模移除完成 (ID: ${modelId})`);
  } catch (error) {
    console.error("移除倾斜摄影图层失败:", error);
    throw error;
  } finally {
    layerLoadingStates.value.tiltPhotography = false;
  }
};

/**
 * 清除所有倾斜摄影图层
 */
const _clearTiltPhotographyLayer = async () => {
  if (!mapInstance.value) {
    console.warn("地图实例不存在，无法清除倾斜摄影");
    return;
  }

  if (currentMapType.value !== "3d") {
    console.warn("倾斜摄影仅支持3D模式");
    return;
  }

  try {
    layerLoadingStates.value.tiltPhotography = true;
    console.log("开始清除所有倾斜摄影3D建模...");
    await clearTiltPhotography3DTileset(mapInstance.value);
    console.log("所有倾斜摄影3D建模清除完成");
  } catch (error) {
    console.error("清除倾斜摄影图层失败:", error);
    throw error;
  } finally {
    layerLoadingStates.value.tiltPhotography = false;
  }
};

/**
 * 切换2D地图滤镜
 */
const _toggleMapFilter = async () => {
  if (!mapInstance.value || currentMapType.value !== "2d") {
    console.warn("滤镜功能仅在2D模式下可用");
    return;
  }

  try {
    const newFilter = await toggleMapFilter2D(mapInstance.value);
    currentFilterType.value = newFilter;
    console.log(
      `滤镜已切换为: ${newFilter === FilterType.NORMAL ? "正常" : "怀旧"}`
    );
  } catch (error) {
    console.error("切换滤镜失败:", error);
  }
};

/**
 * 应用指定的滤镜
 */
const _applyMapFilter = async (filterType: FilterType) => {
  if (!mapInstance.value || currentMapType.value !== "2d") {
    console.warn("滤镜功能仅在2D模式下可用");
    return;
  }

  try {
    await applyMapFilter2D(mapInstance.value, filterType);
    currentFilterType.value = filterType;
    console.log(
      `滤镜已设置为: ${filterType === FilterType.NORMAL ? "正常" : "怀旧"}`
    );
  } catch (error) {
    console.error("应用滤镜失败:", error);
  }
};

// 供水管点和供水管线图层功能已移除，由调用侧通过 loadMvtLayer 和 removeMvtLayer 方法控制
// 管网建模图层已移除，由调用侧通过 loadTiltPhotographyLayer 方法控制

// 监听tooltipTexts变化
watch(
  () => props.tooltipTexts,
  (newTexts) => {
    if (newTexts) {
      setTooltipTextsManager(newTexts);
    }
  },
  { deep: true, immediate: false }
);

// 监听mapFilter变化
watch(
  () => [props.mapFilter, mapInstance.value, currentMapType.value],
  async (newFilter) => {
    if (mapInstance.value && currentMapType.value === "2d") {
      const filterType =
        props.mapFilter === "sepia" ? FilterType.SEPIA : FilterType.NORMAL;
      try {
        await applyMapFilter2D(mapInstance.value, filterType);
        currentFilterType.value = filterType;
        console.log(`滤镜已更新为: ${newFilter}`);
      } catch (error) {
        console.error("应用滤镜失败:", error);
      }
    }
  },
  { immediate: true }
);

// 组件挂载时初始化
onMounted(async () => {
  initContainerId();

  // 设置测量工具的自定义文字
  if (props.tooltipTexts) {
    setTooltipTextsManager(props.tooltipTexts);
  }

  // 等待 DOM 完全渲染
  await nextTick();

  // 额外等待一帧，确保容器尺寸计算完成
  await new Promise((resolve) => requestAnimationFrame(resolve));

  // 再次等待，确保 CSS 样式完全应用
  await new Promise((resolve) => setTimeout(resolve, 50));

  try {
    await initMap("");
  } catch (error: any) {
    console.error("地图初始化失败:", error);
    // 如果是容器尺寸问题，尝试延迟重试
    if (error.message.includes("容器尺寸") || error.message.includes("width")) {
      console.log("检测到容器尺寸问题，尝试延迟重试...");
      setTimeout(async () => {
        try {
          await initMap("");
        } catch (retryError) {
          console.error("重试地图初始化仍然失败:", retryError);
        }
      }, 500);
    }
  }
});

// 组件卸载时清理
onUnmounted(() => {
  if (mapInstance.value) {
    // 清理 OpenLayers 地图
    if (typeof mapInstance.value.setTarget === "function") {
      mapInstance.value.setTarget(undefined);
    }
    // 清理 Cesium 地图
    if (typeof mapInstance.value.destroy === "function") {
      try {
        mapInstance.value.destroy();
      } catch (error) {
        console.warn("清理地图时出错:", error);
      }
    }
  }
});

// createSafeMethod 已提取到 utils/method-queue.ts
// 创建安全方法执行器的包装函数
const createSafeMethodWrapper = <T extends (...args: any[]) => any>(
  methodName: string,
  method: T
): T => {
  return createSafeMethod(
    methodName,
    method,
    isMapReady,
    mapInstance,
    pendingMethodQueue,
    executePendingMethods
  ) as T;
};

/**
 * 执行队列中的待处理方法
 */
const executePendingMethods = async () => {
  const queue = [...pendingMethodQueue.value];
  pendingMethodQueue.value = [];

  console.log(`开始执行 ${queue.length} 个待处理的方法`);

  for (const { name, args, resolve, reject } of queue) {
    try {
      console.log(`执行待处理方法: ${name}`);
      let result;

      // 根据方法名调用对应的原始方法
      switch (name) {
        case "switchBaseMapUrl":
          result = await _switchBaseMapUrl(
            ...(args as Parameters<typeof _switchBaseMapUrl>)
          );
          break;
        case "flyTo":
          result = await _flyTo(...(args as Parameters<typeof _flyTo>));
          break;
        case "showTrack":
          result = await _showTrack(...(args as Parameters<typeof _showTrack>));
          break;
        case "hideTrack":
          result = await _hideTrack(...(args as Parameters<typeof _hideTrack>));
          break;
        case "showArea":
          result = await _showArea(...(args as Parameters<typeof _showArea>));
          break;
        case "hideArea":
          result = await _hideArea(...(args as Parameters<typeof _hideArea>));
          break;
        case "toggleMapAnnotation":
          result = await _toggleMapAnnotation(
            ...(args as Parameters<typeof _toggleMapAnnotation>)
          );
          break;
        case "loadMvtLayer":
          result = await _loadMvtLayer(
            ...(args as Parameters<typeof _loadMvtLayer>)
          );
          break;
        case "removeMvtLayer":
          result = await _removeMvtLayer(
            ...(args as Parameters<typeof _removeMvtLayer>)
          );
          break;
        case "resetToHome":
          result = await _resetToHome(
            ...(args as Parameters<typeof _resetToHome>)
          );
          break;
        case "startDistanceMeasurement":
          result = await _startDistanceMeasurement(
            ...(args as Parameters<typeof _startDistanceMeasurement>)
          );
          break;
        case "startAreaMeasurement":
          result = await _startAreaMeasurement(
            ...(args as Parameters<typeof _startAreaMeasurement>)
          );
          break;
        case "startCircleMeasurement":
          result = await _startCircleMeasurement(
            ...(args as Parameters<typeof _startCircleMeasurement>)
          );
          break;
        case "finishMeasurement":
          result = await _finishMeasurement(
            ...(args as Parameters<typeof _finishMeasurement>)
          );
          break;
        case "clearAllMeasurements":
          result = await _clearAllMeasurements(
            ...(args as Parameters<typeof _clearAllMeasurements>)
          );
          break;
        case "addMarkers":
          result = await _addMarkers(
            ...(args as Parameters<typeof _addMarkers>)
          );
          break;
        case "clearAllMarkers":
          result = await _clearAllMarkers(
            ...(args as Parameters<typeof _clearAllMarkers>)
          );
          break;
        case "switchMapType":
          result = await _switchMapType(
            ...(args as Parameters<typeof _switchMapType>)
          );
          break;
        case "toggleMapFilter":
          result = await _toggleMapFilter(
            ...(args as Parameters<typeof _toggleMapFilter>)
          );
          break;
        case "applyMapFilter":
          result = await _applyMapFilter(
            ...(args as Parameters<typeof _applyMapFilter>)
          );
          break;
        case "loadTiltPhotographyLayer":
          result = await _loadTiltPhotographyLayer(
            ...(args as Parameters<typeof _loadTiltPhotographyLayer>)
          );
          break;
        case "removeTiltPhotographyLayerById":
          result = await _removeTiltPhotographyLayerById(
            ...(args as Parameters<typeof _removeTiltPhotographyLayerById>)
          );
          break;
        case "clearTiltPhotographyLayer":
          result = await _clearTiltPhotographyLayer(
            ...(args as Parameters<typeof _clearTiltPhotographyLayer>)
          );
          break;
        default:
          throw new Error(`未知的方法: ${name}`);
      }

      resolve(result);
    } catch (error) {
      console.error(`执行待处理方法 ${name} 失败:`, error);
      reject(error);
    }
  }
};

// 创建安全的包装方法
const flyTo = createSafeMethodWrapper("flyTo", _flyTo);
const showTrack = createSafeMethodWrapper("showTrack", _showTrack);
const hideTrack = createSafeMethodWrapper("hideTrack", _hideTrack);
const showArea = createSafeMethodWrapper("showArea", _showArea);
const hideArea = createSafeMethodWrapper("hideArea", _hideArea);
const switchMapType = createSafeMethodWrapper("switchMapType", _switchMapType);
const switchBaseMapUrl = createSafeMethodWrapper(
  "switchBaseMapUrl",
  _switchBaseMapUrl
);
const toggleMapAnnotation = createSafeMethodWrapper(
  "toggleMapAnnotation",
  _toggleMapAnnotation
);
const loadMvtLayer = createSafeMethodWrapper("loadMvtLayer", _loadMvtLayer);
const removeMvtLayer = createSafeMethodWrapper(
  "removeMvtLayer",
  _removeMvtLayer
);
const resetToHome = createSafeMethodWrapper("resetToHome", _resetToHome);
const startDistanceMeasurement = createSafeMethodWrapper(
  "startDistanceMeasurement",
  _startDistanceMeasurement
);
const startAreaMeasurement = createSafeMethodWrapper(
  "startAreaMeasurement",
  _startAreaMeasurement
);
const startCircleMeasurement = createSafeMethodWrapper(
  "startCircleMeasurement",
  _startCircleMeasurement
);
const finishMeasurement = createSafeMethodWrapper(
  "finishMeasurement",
  _finishMeasurement
);
const clearAllMeasurements = createSafeMethodWrapper(
  "clearAllMeasurements",
  _clearAllMeasurements
);
const addMarkers = createSafeMethodWrapper("addMarkers", _addMarkers);
const clearAllMarkers = createSafeMethodWrapper(
  "clearAllMarkers",
  _clearAllMarkers
);
const toggleMapFilter = createSafeMethodWrapper(
  "toggleMapFilter",
  _toggleMapFilter
);
const applyMapFilter = createSafeMethodWrapper(
  "applyMapFilter",
  _applyMapFilter
);

const loadTiltPhotographyLayer = createSafeMethodWrapper(
  "loadTiltPhotographyLayer",
  _loadTiltPhotographyLayer
);

const removeTiltPhotographyLayerById = createSafeMethodWrapper(
  "removeTiltPhotographyLayerById",
  _removeTiltPhotographyLayerById
);

const clearTiltPhotographyLayer = createSafeMethodWrapper(
  "clearTiltPhotographyLayer",
  _clearTiltPhotographyLayer
);

const loadVectorLayer = createSafeMethodWrapper(
  "loadVectorLayer",
  _loadVectorLayer
);

const removeVectorLayer = createSafeMethodWrapper(
  "removeVectorLayer",
  _removeVectorLayer
);

// 暴露组件方法
defineExpose({
  flyTo,
  showTrack,
  hideTrack,
  showArea,
  hideArea,
  switchMapType,
  switchBaseMapUrl,
  toggleMapAnnotation,
  loadMvtLayer,
  removeMvtLayer,
  resetToHome,
  startDistanceMeasurement,
  startAreaMeasurement,
  startCircleMeasurement,
  finishMeasurement,
  clearAllMeasurements,
  addMarkers,
  clearAllMarkers,
  toggleMapFilter,
  applyMapFilter,
  loadTiltPhotographyLayer,
  removeTiltPhotographyLayerById,
  clearTiltPhotographyLayer,
  loadVectorLayer,
  removeVectorLayer,
});

// init3DHighlightDataSource, highlightFeatures2D, highlightFeatures3D 已提取到 managers/highlight.ts

/**
 * 清除高亮
 * @note 此方法在 _switchMapType 中使用，用于地图切换时清除高亮状态
 */
const clearHighlight = async () => {
  await clearHighlightManager(mapInstance, currentMapType);
};
</script>

<template>
  <div class="map-view-container w-full h-full relative">
    <!-- 地图容器 -->
    <div
      :id="finalContainerId"
      ref="mapContainer"
      class="w-full h-full bg-gray-100 relative"
    />

    <!-- 纵向工具栏 -->
    <div class="absolute top-4 right-4 z-10 flex flex-col gap-2 top-toolbar">
      <!-- 2D/3D切换按钮 -->
      <div v-if="enableThreeD && showThreeDButton">
        <button
          class="bg-white hover:bg-gray-50 border border-gray-300 rounded px-3 py-2 text-sm font-medium shadow-sm transition-colors"
          @click="switchMapType(currentMapType === '2d' ? '3d' : '2d')"
        >
          {{ currentMapType === "2d" ? "3D" : "2D" }}
        </button>
      </div>
      <!-- 复原按钮 -->
      <button
        v-if="props.showResetButton"
        class="bg-white hover:bg-gray-50 border border-gray-300 rounded px-3 py-2 text-sm font-medium shadow-sm transition-colors"
        @click="resetToHome"
        title="重置视角"
      >
        <IconRefresh />
      </button>
    </div>

    <!-- 加载状态 -->
    <div
      v-if="!isMapReady"
      class="absolute inset-0 flex flex-col items-center justify-center bg-black bg-opacity-70 z-20"
    >
      <loading-one
        theme="outline"
        size="48"
        fill="#ffffff"
        class="animate-spin"
      />
      <div class="text-white mt-4">地图加载中...</div>
    </div>
  </div>
</template>

<style scoped>
.map-view-container {
  position: relative;
}

/* 地图容器样式 - 确保有最小尺寸 */
:deep(#map-container),
:deep([id^="map-container-"]) {
  min-width: 100px !important;
  min-height: 100px !important;
  width: 100% !important;
  height: 100% !important;
  position: relative !important;
}

/* OpenLayers 样式 */
:deep(.ol-popup) {
  position: absolute;
  background-color: white;
  box-shadow: 0 1px 4px rgba(0, 0, 0, 0.2);
  padding: 15px;
  border-radius: 10px;
  border: 1px solid #cccccc;
  bottom: 12px;
  left: -50px;
  min-width: 280px;
}

/* 隐藏默认的OpenLayers控件 */
:deep(.ol-zoom) {
  display: none;
}

:deep(.ol-attribution) {
  display: none;
}

/* 区域样式 */
:deep(.ol-layer) {
  cursor: pointer;
}

:deep(.cesium-viewer-bottom) {
  display: none;
}
</style>
