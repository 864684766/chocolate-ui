/**
 * MVT图层管理模块
 * 负责根据地址加载和移除MVT矢量瓦片图层
 */

import type { Ref } from "vue";

/**
 * 加载MVT图层（2D模式）
 * @param layerUrl MVT图层服务URL地址，支持{z}/{x}/{y}参数替换
 * @param layerId 图层唯一标识符，用于后续移除图层
 * @param mapInstance 地图实例引用
 * @returns Promise<void>
 * @note 样式由调用侧通过其他方式控制，组件仅负责加载和渲染图层
 */
export const loadMvtLayer2D = async (
  layerUrl: string,
  layerId: string,
  mapInstance: Ref<any>
): Promise<void> => {
  const map = mapInstance.value;
  if (!map) {
    console.warn("地图实例不存在，无法加载MVT图层");
    return;
  }

  if (!layerUrl) {
    console.warn("MVT图层URL为空，无法加载");
    return;
  }

  try {
    // 检查图层是否已存在
    const layers = map.getLayers().getArray();
    const existingLayer = layers.find(
      (layer: any) => layer.get("id") === layerId
    );

    if (existingLayer) {
      console.log(`图层 ${layerId} 已存在，无需重复加载`);
      return;
    }

    // 动态导入OpenLayers相关模块
    const VectorTileLayer = await import("ol/layer/VectorTile");
    const MVT = await import("ol/format/MVT");
    const VectorTileSource = await import("ol/source/VectorTile");

    // 创建MVT图层（不设置样式，由调用侧通过其他方式控制）
    const mvtLayer = new VectorTileLayer.default({
      source: new VectorTileSource.default({
        format: new MVT.default(),
        url: layerUrl,
      }),
      // 不设置默认样式，样式由调用侧通过其他方式控制
    });

    // 设置图层ID，用于后续识别和移除
    mvtLayer.set("id", layerId);

    // 添加到地图
    map.addLayer(mvtLayer);

    console.log(`MVT图层 ${layerId} 加载成功: ${layerUrl}`);
  } catch (error) {
    console.error(`加载MVT图层 ${layerId} 失败:`, error);
    throw error;
  }
};

/**
 * 移除MVT图层（2D模式）
 * @param layerId 图层唯一标识符
 * @param mapInstance 地图实例引用
 * @returns Promise<void>
 */
export const removeMvtLayer2D = async (
  layerId: string,
  mapInstance: Ref<any>
): Promise<void> => {
  const map = mapInstance.value;
  if (!map) {
    console.warn("地图实例不存在，无法移除MVT图层");
    return;
  }

  try {
    const layers = map.getLayers().getArray();
    const targetLayer = layers.find(
      (layer: any) => layer.get("id") === layerId
    );

    if (targetLayer) {
      map.removeLayer(targetLayer);
      console.log(`MVT图层 ${layerId} 移除成功`);
    } else {
      console.warn(`图层 ${layerId} 不存在，无需移除`);
    }
  } catch (error) {
    console.error(`移除MVT图层 ${layerId} 失败:`, error);
    throw error;
  }
};

/**
 * 加载MVT图层（3D模式 - 占位实现）
 * @param layerUrl MVT图层服务URL地址
 * @param layerId 图层唯一标识符
 * @param mapInstance 地图实例引用
 * @returns Promise<void>
 */
export const loadMvtLayer3D = async (
  layerUrl: string,
  layerId: string,
  mapInstance: Ref<any>
): Promise<void> => {
  console.warn("3D模式下的MVT图层加载功能正在开发中...");
  console.log("参数:", { layerUrl, layerId });
  // TODO: 实现3D模式下的MVT图层加载
};

/**
 * 移除MVT图层（3D模式 - 占位实现）
 * @param layerId 图层唯一标识符
 * @param mapInstance 地图实例引用
 * @returns Promise<void>
 */
export const removeMvtLayer3D = async (
  layerId: string,
  mapInstance: Ref<any>
): Promise<void> => {
  console.warn("3D模式下的MVT图层移除功能正在开发中...");
  console.log("参数:", { layerId });
  // TODO: 实现3D模式下的MVT图层移除
};

/**
 * 加载MVT图层（统一入口）
 * @param layerUrl MVT图层服务URL地址，支持{z}/{x}/{y}参数替换
 * @param layerId 图层唯一标识符，用于后续移除图层
 * @param mapInstance 地图实例引用
 * @param currentMapType 当前地图类型引用
 * @returns Promise<void>
 * @note 样式由调用侧通过其他方式控制，组件仅负责加载和渲染图层
 */
export const loadMvtLayer = async (
  layerUrl: string,
  layerId: string,
  mapInstance: Ref<any>,
  currentMapType: Ref<"2d" | "3d">
): Promise<void> => {
  if (currentMapType.value === "3d") {
    await loadMvtLayer3D(layerUrl, layerId, mapInstance);
  } else {
    await loadMvtLayer2D(layerUrl, layerId, mapInstance);
  }
};

/**
 * 移除MVT图层（统一入口）
 * @param layerId 图层唯一标识符
 * @param mapInstance 地图实例引用
 * @param currentMapType 当前地图类型引用
 * @returns Promise<void>
 */
export const removeMvtLayer = async (
  layerId: string,
  mapInstance: Ref<any>,
  currentMapType: Ref<"2d" | "3d">
): Promise<void> => {
  if (currentMapType.value === "3d") {
    await removeMvtLayer3D(layerId, mapInstance);
  } else {
    await removeMvtLayer2D(layerId, mapInstance);
  }
};
