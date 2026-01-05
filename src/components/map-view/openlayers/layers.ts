/**
 * OpenLayers 2D地图图层管理功能
 */

import { TILE_SERVICES, MAP_CONFIG } from "../config";
import { createFilteredTileLoadFunction, setCurrentFilter } from "./utils";
import { FilterType, FILTER_CONFIGS } from "./types";

// 图层管理全局变量
let areasLayer: any = null;
let tracksLayer: any = null;
let markersLayer: any = null;
let baseLayer: any = null;
let labelsLayer: any = null;

// 数据存储
const areasData = new Map<string, { feature: any; style: any }>();
const tracksData = new Map<string | number, { features: any[]; style: any }>();
const markersData = new Map<string | number, any>();

/**
 * 创建底图图层
 * @param baseMapUrl 底图服务URL地址，支持XYZ瓦片格式，支持{z}/{x}/{y}参数替换。如果为空字符串，则不设置底图URL
 */
export const createBaseLayer = async (baseMapUrl: string = "") => {
  const XYZ = await import("ol/source/XYZ");

  // 创建底图图层
  const baseSource = new XYZ.default({
    url: baseMapUrl, // 使用传入的底图URL
    minZoom: -2, // 支持极小缩放级别
    maxZoom: 24, // 支持更大缩放级别
  });

  // 应用当前滤镜
  if (baseMapUrl) {
    const filter = FILTER_CONFIGS[FilterType.NORMAL];
    baseSource.setTileLoadFunction(createFilteredTileLoadFunction(filter));
  } else {
    baseSource.setTileLoadFunction((tile: any, src: string) => {
      // 自定义瓦片加载函数，处理缩放级别超出服务范围的情况
      const img = tile?.getImage ? tile.getImage() : null;
      if (!img) {
        return;
      }
      if (src) {
        img.onload = () => {
          // 瓦片加载成功
        };
        img.onerror = () => {
          // 瓦片加载失败时使用透明图片
          img.src =
            "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==";
        };
        img.src = src;
      }
    });
  }

  const TileLayer = await import("ol/layer/Tile");
  baseLayer = new TileLayer.default({
    source: baseSource,
    visible: true,
  });

  return baseLayer;
};

/**
 * 创建标注图层
 * @param labelsUrl 标注图层服务URL地址（可选，如果不提供则返回null）
 */
export const createLabelsLayer = async (labelsUrl?: string) => {
  if (!labelsUrl) {
    return null;
  }

  const XYZ = await import("ol/source/XYZ");
  const TileLayer = await import("ol/layer/Tile");

  // 创建标注图层
  const labelsSource = new XYZ.default({
    url: labelsUrl,
    minZoom: -2, // 支持极小缩放级别
    maxZoom: 24, // 支持更大缩放级别
  });

  // 应用当前滤镜到标注图层
  const filter = FILTER_CONFIGS[FilterType.NORMAL];
  labelsSource.setTileLoadFunction(createFilteredTileLoadFunction(filter));

  labelsLayer = new TileLayer.default({
    source: labelsSource,
    visible: true,
  });

  return labelsLayer;
};

/**
 * 创建区域图层
 */
export const createAreasLayer = async () => {
  const VectorLayer = await import("ol/layer/Vector");
  const VectorSource = await import("ol/source/Vector");

  // 创建矢量图层用于区域
  const areasSource = new VectorSource.default();
  areasLayer = new VectorLayer.default({
    source: areasSource,
    zIndex: 1,
  });

  return areasLayer;
};

/**
 * 创建轨迹图层
 */
export const createTracksLayer = async () => {
  const VectorLayer = await import("ol/layer/Vector");
  const VectorSource = await import("ol/source/Vector");

  // 创建矢量图层用于轨迹
  const tracksSource = new VectorSource.default();
  tracksLayer = new VectorLayer.default({
    source: tracksSource,
    zIndex: 2,
  });

  return tracksLayer;
};

/**
 * 创建标记点图层
 */
export const createMarkersLayer = async () => {
  const VectorLayer = await import("ol/layer/Vector");
  const VectorSource = await import("ol/source/Vector");

  // 创建矢量图层用于标记点
  const markersSource = new VectorSource.default();
  markersLayer = new VectorLayer.default({
    source: markersSource,
    zIndex: 3,
  });

  return markersLayer;
};

/**
 * 初始化所有图层
 * @param baseMapUrl 底图服务URL地址，如果为空字符串，则不设置底图URL
 */
export const initializeLayers = async (baseMapUrl: string = "") => {
  const base = await createBaseLayer(baseMapUrl);
  // 标注图层不再自动创建，由外部控制
  const labels = null;
  const areas = await createAreasLayer();
  const tracks = await createTracksLayer();
  const markers = await createMarkersLayer();

  return {
    baseLayer: base,
    labelsLayer: labels,
    areasLayer: areas,
    tracksLayer: tracks,
    markersLayer: markers,
  };
};

/**
 * 切换底图
 * @param map 地图实例
 * @param baseMapUrl 底图服务URL地址，支持XYZ瓦片格式，支持{z}/{x}/{y}参数替换
 */
export const switchBaseMap = async (map: any, baseMapUrl: string) => {
  if (!map) {
    console.warn("地图实例不存在，无法切换底图");
    return;
  }

  if (!baseMapUrl) {
    console.warn("底图URL为空，无法切换底图");
    return;
  }

  try {
    const TileLayer = await import("ol/layer/Tile");
    const XYZ = await import("ol/source/XYZ");

    const layers = map.getLayers().getArray();
    // 查找底图图层（第一个图层）
    const baseLayer = layers[0];
    if (baseLayer && baseLayer.getSource) {
      // 总是重新创建底图图层，确保URL正确设置
      map.removeLayer(baseLayer);
      const newBaseLayer = new TileLayer.default({
        source: new XYZ.default({
          url: baseMapUrl,
          minZoom: -2,
          maxZoom: 24,
        }),
      });
      map.getLayers().insertAt(0, newBaseLayer);
      console.log(`OpenLayers底图图层已重新创建: ${baseMapUrl}`);
    } else {
      // 如果没有底图图层，创建一个新的
      const newBaseLayer = new TileLayer.default({
        source: new XYZ.default({
          url: baseMapUrl,
          minZoom: -2,
          maxZoom: 24,
        }),
      });
      map.getLayers().insertAt(0, newBaseLayer);
      console.log(`OpenLayers底图图层已创建: ${baseMapUrl}`);
    }

    // 应用当前滤镜到新的底图图层
    const { getCurrentFilter } = await import("./utils");
    const currentFilter = getCurrentFilter();
    const filter = FILTER_CONFIGS[currentFilter];
    const newBaseSource = map.getLayers().getArray()[0].getSource();
    if (
      newBaseSource &&
      typeof newBaseSource.setTileLoadFunction === "function"
    ) {
      newBaseSource.setTileLoadFunction(createFilteredTileLoadFunction(filter));
      newBaseSource.refresh();
    }

    console.log(`OpenLayers底图切换完成: ${baseMapUrl}`);
  } catch (error) {
    console.error("OpenLayers底图切换失败:", error);
    throw error;
  }
};

/**
 * 切换底图图层显示/隐藏
 */
export const toggleBaseLayer = (map: any, showBase: boolean) => {
  if (!map || !baseLayer) return;

  try {
    const layers = map.getLayers();
    const baseLayerIndex = layers
      .getArray()
      .findIndex((layer: any) => layer === baseLayer);

    if (baseLayerIndex !== -1) {
      const layer = layers.getArray()[baseLayerIndex];
      layer.setVisible(showBase);
      console.log(`底图图层已${showBase ? "显示" : "隐藏"}`);
    }
  } catch (error) {
    console.error("切换底图图层失败:", error);
  }
};

/**
 * 切换标注图层显示/隐藏
 */
export const toggleLabelsLayer = (map: any, showLabels: boolean) => {
  if (!map || !labelsLayer) return;

  try {
    const layers = map.getLayers();
    const labelsLayerIndex = layers
      .getArray()
      .findIndex((layer: any) => layer === labelsLayer);

    if (labelsLayerIndex !== -1) {
      const layer = layers.getArray()[labelsLayerIndex];
      layer.setVisible(showLabels);
      console.log(`标注图层已${showLabels ? "显示" : "隐藏"}`);
    }
  } catch (error) {
    console.error("切换标注图层失败:", error);
  }
};

/**
 * 应用滤镜到地图图层
 */
export const applyMapFilter = async (
  map: any,
  filterType: FilterType
): Promise<void> => {
  if (!map) {
    console.warn("地图实例不存在，无法应用滤镜");
    return;
  }

  try {
    setCurrentFilter(filterType);
    const filter = FILTER_CONFIGS[filterType];

    console.log(
      `开始应用${
        filterType === FilterType.NORMAL ? "正常" : "怀旧"
      }滤镜: ${filter}`
    );

    // 获取所有瓦片图层
    const layers = map.getLayers().getArray();

    for (const layer of layers) {
      if (layer.getSource && typeof layer.getSource === "function") {
        const source = layer.getSource();

        // 检查是否是XYZ瓦片源
        if (source && typeof source.setTileLoadFunction === "function") {
          console.log("正在为图层应用滤镜...");

          // 应用滤镜函数
          source.setTileLoadFunction(createFilteredTileLoadFunction(filter));

          // 刷新图层以应用新的滤镜
          source.refresh();
        }
      }
    }

    console.log(
      `${filterType === FilterType.NORMAL ? "正常" : "怀旧"}滤镜应用完成`
    );
  } catch (error) {
    console.error("应用滤镜失败:", error);
    throw error;
  }
};

/**
 * 切换滤镜
 */
export const toggleMapFilter = async (map: any): Promise<FilterType> => {
  const { getCurrentFilter } = await import("./utils");
  const currentFilter = getCurrentFilter();
  const newFilter =
    currentFilter === FilterType.NORMAL ? FilterType.SEPIA : FilterType.NORMAL;
  await applyMapFilter(map, newFilter);
  return newFilter;
};

/**
 * 获取图层实例
 */
export const getLayers = () => ({
  areasLayer,
  tracksLayer,
  markersLayer,
  baseLayer,
  labelsLayer,
});

/**
 * 获取数据存储
 */
export const getDataStorage = () => ({
  areasData,
  tracksData,
  markersData,
});

/**
 * 清理所有图层数据
 */
export const clearAllLayerData = () => {
  areasData.clear();
  tracksData.clear();
  markersData.clear();
  console.log("所有图层数据已清理");
};
