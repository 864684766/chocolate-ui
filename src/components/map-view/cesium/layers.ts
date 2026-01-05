/**
 * Cesium 3D地图图层管理功能
 */

import * as Cesium from "cesium";
import { CESIUM_CONFIG, MAP_CONFIG, TILE_SERVICES } from "../config";
import { getAltitudeFromZoomArray, zoomLevelsMap } from "../config";

// 图层管理全局变量
let baseMapProvider: any = null;
let labelsProvider: any = null;
let pointPrimitiveCollection: any = null;
let polylinePrimitiveCollection: any = null;
let markersDataSource: any = null;
// pipeline3DTileset 已移除，管网建模统一使用倾斜摄影方法

/**
 * 创建底图提供者
 * @param baseMapUrl 底图服务URL地址，支持XYZ瓦片格式，支持{z}/{x}/{y}参数替换
 */
export const createBaseMapProvider = (baseMapUrl: string) => {
  if (!baseMapUrl) {
    console.warn("底图URL为空，无法创建底图提供者");
    return null;
  }

  baseMapProvider = new Cesium.UrlTemplateImageryProvider({
    url: baseMapUrl,
    maximumLevel: MAP_CONFIG.maxZoom,
    credit: MAP_CONFIG.creditText,
  });

  return baseMapProvider;
};

/**
 * 创建标注提供者
 * @param labelsUrl 标注图层服务URL地址（可选，如果不提供则返回null）
 */
export const createLabelsProvider = (labelsUrl?: string) => {
  if (!labelsUrl) {
    return null;
  }

  labelsProvider = new Cesium.UrlTemplateImageryProvider({
    url: labelsUrl,
    maximumLevel: MAP_CONFIG.maxZoom,
    credit: MAP_CONFIG.creditText,
  });

  return labelsProvider;
};

/**
 * 创建标记点数据源
 */
export const createMarkersDataSource = () => {
  markersDataSource = new Cesium.CustomDataSource("markers");
  return markersDataSource;
};

/**
 * 创建Primitive集合
 */
export const createPrimitiveCollections = () => {
  pointPrimitiveCollection = new Cesium.PointPrimitiveCollection();
  polylinePrimitiveCollection = new Cesium.PolylineCollection();

  return {
    pointPrimitiveCollection,
    polylinePrimitiveCollection,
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
    // 清除现有图层
    map.imageryLayers.removeAll();

    // 根据URL创建底图图层
    const baseMap = createBaseMapProvider(baseMapUrl);
    if (!baseMap) {
      console.error("创建底图提供者失败");
      return;
    }
    map.imageryLayers.addImageryProvider(baseMap);

    // 标注图层不再自动添加，由外部控制

    console.log(`Cesium底图切换完成: ${baseMapUrl}`);
  } catch (error) {
    console.error("Cesium底图切换失败:", error);
    throw error;
  }
};

/**
 * 切换标注图层显示/隐藏
 * @param map 地图实例
 * @param visible 是否显示标注图层
 * @param labelsUrl 标注图层服务URL地址（可选，显示时必需）
 */
export const toggleLabelsLayer = (map: any, visible: boolean, labelsUrl?: string) => {
  if (!map) return;

  if (visible && !labelsUrl) {
    console.warn("显示标注图层需要提供labelsUrl参数");
    return;
  }

  try {
    const imageryLayers = map.imageryLayers;
    let existingLabelsLayer = null;

    // 更准确地查找标注图层（通过URL匹配）
    if (labelsUrl) {
      for (let i = imageryLayers.length - 1; i >= 0; i--) {
        const layer = imageryLayers.get(i);
        if (layer._imageryProvider) {
          const url = layer._imageryProvider._url || layer._imageryProvider.url;
          // 检查是否是标注图层（通过URL匹配）
          if (url && url === labelsUrl) {
            existingLabelsLayer = layer;
            break;
          }
        }
      }
    }

    if (visible) {
      // 显示标注图层
      if (!existingLabelsLayer && labelsUrl) {
        // 如果不存在标注图层，创建并添加
        const newLabelsProvider = createLabelsProvider(labelsUrl);
        if (newLabelsProvider) {
          labelsProvider = newLabelsProvider;
          map.imageryLayers.addImageryProvider(labelsProvider);
          console.log(`Cesium标注图层已添加: ${labelsUrl}`);
        }
      } else if (existingLabelsLayer) {
        // 如果存在但是隐藏了，显示它
        (existingLabelsLayer as any).show = true;
        console.log("Cesium标注图层已显示");
      }
    } else {
      // 隐藏标注图层
      if (existingLabelsLayer) {
        (existingLabelsLayer as any).show = false;
        console.log("Cesium标注图层已隐藏");
      }
    }
  } catch (error) {
    console.error("Cesium标注图层切换失败:", error);
  }
};

// togglePipelineLayer 和 togglePipelinePointLayer 已移除，请使用 loadMvtLayer 和 removeMvtLayer
// loadPipeline3DTileset 和 clearPipeline3DTileset 已移除，管网建模统一使用倾斜摄影方法

/**
 * 获取图层实例
 */
export const getLayers = () => ({
  baseMapProvider,
  labelsProvider,
  pointPrimitiveCollection,
  polylinePrimitiveCollection,
  markersDataSource,
});

/**
 * 清理所有图层数据
 */
export const clearAllLayerData = () => {
  baseMapProvider = null;
  labelsProvider = null;
  pointPrimitiveCollection = null;
  polylinePrimitiveCollection = null;
  markersDataSource = null;
  console.log("所有3D图层数据已清理");
};
