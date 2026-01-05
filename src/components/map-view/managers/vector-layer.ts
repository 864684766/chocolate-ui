/**
 * 矢量图层管理模块
 * 负责根据ID和URL加载和移除矢量要素图层（GeoJSON格式）
 * 支持OpenLayers 2D地图的矢量图层管理
 */

import type { Ref } from "vue";

/**
 * 矢量图层样式配置接口
 * @interface IVectorLayerStyle
 */
export interface IVectorLayerStyle {
  /** 边框颜色，支持CSS颜色值，如 '#3DA6CF' 或 'rgba(21,95,167, 0.5)' */
  strokeColor?: string;
  /** 边框宽度，单位为像素 */
  strokeWidth?: number;
  /** 填充颜色，支持CSS颜色值，如 'rgba(21,95,167, 0.1)' */
  fillColor?: string;
  /** 图层层级，数值越大显示越靠上 */
  zIndex?: number;
}

/**
 * 默认图层样式配置
 */
const DEFAULT_LAYER_STYLE: IVectorLayerStyle = {
  strokeColor: "#3DA6CF",
  strokeWidth: 2,
  fillColor: "rgba(21,95,167, 0.1)",
  zIndex: 0,
};

/**
 * 存储已加载的矢量图层实例
 * key: 图层ID，value: 图层实例
 */
const vectorLayerMap = new Map<string, any>();

/**
 * 创建矢量图层样式
 * @param style 样式配置对象
 * @returns Promise<any> OpenLayers样式对象
 */
const createLayerStyle = async (
  style: IVectorLayerStyle = {}
): Promise<any> => {
  const { Style, Stroke, Fill } = await import("ol/style");

  const finalStyle = { ...DEFAULT_LAYER_STYLE, ...style };

  return new Style({
    stroke: new Stroke({
      color: finalStyle.strokeColor || DEFAULT_LAYER_STYLE.strokeColor,
      width: finalStyle.strokeWidth || DEFAULT_LAYER_STYLE.strokeWidth,
    }),
    fill: new Fill({
      color: finalStyle.fillColor || DEFAULT_LAYER_STYLE.fillColor,
    }),
  });
};

/**
 * 加载矢量图层（2D模式）
 * @param layerUrl 矢量图层数据URL地址，支持GeoJSON格式的WFS服务
 * @param layerId 图层唯一标识符，用于后续移除图层
 * @param mapInstance 地图实例引用
 * @param style 图层样式配置（可选）
 * @returns Promise<void>
 */
export const loadVectorLayer2D = async (
  layerUrl: string,
  layerId: string,
  mapInstance: Ref<any>,
  style?: IVectorLayerStyle
): Promise<void> => {
  const map = mapInstance.value;
  if (!map) {
    console.warn("地图实例不存在，无法加载矢量图层");
    return;
  }

  if (!layerUrl) {
    console.warn("矢量图层URL为空，无法加载");
    return;
  }

  if (!layerId) {
    console.warn("图层ID为空，无法加载");
    return;
  }

  try {
    // 检查图层是否已存在
    if (vectorLayerMap.has(layerId)) {
      const existingLayer = vectorLayerMap.get(layerId);
      if (existingLayer && map.getLayers().getArray().includes(existingLayer)) {
        console.log(`图层 ${layerId} 已存在，无需重复加载`);
        return;
      }
      // 如果图层已存在但不在地图中，清除旧记录
      vectorLayerMap.delete(layerId);
    }

    // 动态导入OpenLayers相关模块
    const { Vector: VectorLayer } = await import("ol/layer");
    const { Vector: VectorSource } = await import("ol/source");
    const { GeoJSON } = await import("ol/format");
    const loadingStrategy = await import("ol/loadingstrategy");

    // 创建图层样式
    const layerStyle = await createLayerStyle(style);

    // 创建矢量数据源
    const vectorSource = new VectorSource({
      url: layerUrl,
      format: new GeoJSON(),
      strategy: loadingStrategy.all,
    });

    // 创建矢量图层
    const vectorLayer = new VectorLayer({
      source: vectorSource,
      style: layerStyle,
      zIndex: style?.zIndex ?? DEFAULT_LAYER_STYLE.zIndex,
      properties: {
        id: layerId,
        name: layerId,
      },
    });

    // 存储图层实例
    vectorLayerMap.set(layerId, vectorLayer);

    // 添加到地图
    map.addLayer(vectorLayer);

    // 监听数据加载完成事件
    vectorSource.on("featuresloadend", () => {
      console.log(`矢量图层 ${layerId} 加载完成`);
    });

    // 监听数据加载错误事件
    vectorSource.on("featuresloaderror", (event: any) => {
      console.error(`矢量图层 ${layerId} 加载失败:`, event);
    });

    console.log(`矢量图层 ${layerId} 创建成功: ${layerUrl}`);
  } catch (error) {
    console.error(`加载矢量图层 ${layerId} 失败:`, error);
    throw error;
  }
};

/**
 * 移除矢量图层（2D模式）
 * @param layerId 图层唯一标识符
 * @param mapInstance 地图实例引用
 * @returns Promise<void>
 */
export const removeVectorLayer2D = async (
  layerId: string,
  mapInstance: Ref<any>
): Promise<void> => {
  const map = mapInstance.value;
  if (!map) {
    console.warn("地图实例不存在，无法移除矢量图层");
    return;
  }

  if (!layerId) {
    console.warn("图层ID为空，无法移除");
    return;
  }

  try {
    const vectorLayer = vectorLayerMap.get(layerId);

    if (vectorLayer) {
      // 获取图层的数据源
      const source = vectorLayer.getSource();

      // 移除图层
      try {
        map.removeLayer(vectorLayer);
        console.log(`矢量图层 ${layerId} 已从地图移除`);
      } catch (error) {
        console.warn(`移除矢量图层 ${layerId} 时出错:`, error);
      }

      // 清理数据源
      if (source) {
        try {
          source.clear();
          console.log(`矢量图层 ${layerId} 数据源已清空`);
        } catch (error) {
          console.warn(`清空矢量图层 ${layerId} 数据源时出错:`, error);
        }
      }

      // 从Map中移除
      vectorLayerMap.delete(layerId);
      console.log(`矢量图层 ${layerId} 已清除`);
    } else {
      console.warn(`图层 ${layerId} 不存在，无需移除`);
    }
  } catch (error) {
    console.error(`移除矢量图层 ${layerId} 失败:`, error);
    throw error;
  }
};

/**
 * 加载矢量图层（3D模式 - 占位实现）
 * @param layerUrl 矢量图层数据URL地址
 * @param layerId 图层唯一标识符
 * @param mapInstance 地图实例引用
 * @param style 图层样式配置（可选）
 * @returns Promise<void>
 */
export const loadVectorLayer3D = async (
  layerUrl: string,
  layerId: string,
  mapInstance: Ref<any>,
  style?: IVectorLayerStyle
): Promise<void> => {
  console.warn("3D模式下的矢量图层加载功能正在开发中...");
  console.log("参数:", { layerUrl, layerId, style });
  // TODO: 实现3D模式下的矢量图层加载
};

/**
 * 移除矢量图层（3D模式 - 占位实现）
 * @param layerId 图层唯一标识符
 * @param mapInstance 地图实例引用
 * @returns Promise<void>
 */
export const removeVectorLayer3D = async (
  layerId: string,
  mapInstance: Ref<any>
): Promise<void> => {
  console.warn("3D模式下的矢量图层移除功能正在开发中...");
  console.log("参数:", { layerId });
  // TODO: 实现3D模式下的矢量图层移除
};

/**
 * 加载矢量图层（统一入口）
 * @param layerUrl 矢量图层数据URL地址，支持GeoJSON格式的WFS服务
 * @param layerId 图层唯一标识符，用于后续移除图层
 * @param mapInstance 地图实例引用
 * @param currentMapType 当前地图类型引用
 * @param style 图层样式配置（可选）
 * @returns Promise<void>
 */
export const loadVectorLayer = async (
  layerUrl: string,
  layerId: string,
  mapInstance: Ref<any>,
  currentMapType: Ref<"2d" | "3d">,
  style?: IVectorLayerStyle
): Promise<void> => {
  if (currentMapType.value === "3d") {
    await loadVectorLayer3D(layerUrl, layerId, mapInstance, style);
  } else {
    await loadVectorLayer2D(layerUrl, layerId, mapInstance, style);
  }
};

/**
 * 移除矢量图层（统一入口）
 * @param layerId 图层唯一标识符
 * @param mapInstance 地图实例引用
 * @param currentMapType 当前地图类型引用
 * @returns Promise<void>
 */
export const removeVectorLayer = async (
  layerId: string,
  mapInstance: Ref<any>,
  currentMapType: Ref<"2d" | "3d">
): Promise<void> => {
  if (currentMapType.value === "3d") {
    await removeVectorLayer3D(layerId, mapInstance);
  } else {
    await removeVectorLayer2D(layerId, mapInstance);
  }
};

/**
 * 获取矢量图层实例
 * @param layerId 图层唯一标识符
 * @returns 图层实例或undefined
 */
export const getVectorLayer = (layerId: string): any => {
  return vectorLayerMap.get(layerId);
};

/**
 * 检查矢量图层是否已加载
 * @param layerId 图层唯一标识符
 * @returns boolean 是否已加载
 */
export const isVectorLayerLoaded = (layerId: string): boolean => {
  const layer = vectorLayerMap.get(layerId);
  return layer !== undefined && layer.getVisible !== undefined
    ? layer.getVisible()
    : layer !== undefined;
};

