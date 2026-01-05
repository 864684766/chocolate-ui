/**
 * 底图和标注图层管理模块
 * 负责底图切换和标注图层的显示/隐藏
 */

import type { Ref } from "vue";
import { switchBaseMap as switchBaseMap2D } from "../openlayers";
import {
  switchBaseMap as switchBaseMap3D,
  toggleLabelsLayer as toggleLabelsLayer3D,
} from "../cesium";

/**
 * 切换底图
 * @param baseMapUrl 底图服务URL地址
 * @param mapInstance 地图实例引用
 * @param currentMapType 当前地图类型引用
 * @param currentBaseMapUrl 当前底图URL引用
 */
export const switchBaseMapUrl = async (
  baseMapUrl: string,
  mapInstance: Ref<any>,
  currentMapType: Ref<"2d" | "3d">,
  currentBaseMapUrl: Ref<string>
): Promise<void> => {
  if (!mapInstance.value) {
    console.warn("地图实例不存在，无法切换底图");
    return;
  }

  if (!baseMapUrl) {
    console.warn("底图URL为空，无法切换底图");
    return;
  }

  if (currentBaseMapUrl.value === baseMapUrl) {
    console.log("底图URL未变化，无需切换");
    return;
  }

  console.log(`切换到底图: ${baseMapUrl}`);

  try {
    if (currentMapType.value === "3d") {
      // Cesium 3D模式下切换底图
      await switchBaseMap3D(mapInstance.value, baseMapUrl);
      console.log("Cesium底图切换完成");
    } else {
      // OpenLayers 2D模式下切换底图
      await switchBaseMap2D(mapInstance.value, baseMapUrl);
      console.log("OpenLayers底图切换完成");
    }

    // 切换成功后更新状态
    currentBaseMapUrl.value = baseMapUrl;
  } catch (error) {
    console.error(`${currentMapType.value}模式下底图切换失败:`, error);
    throw error;
  }
};

/**
 * Cesium 3D模式下切换地图标注
 * @param visible 是否显示标注图层
 * @param labelsUrl 标注图层服务URL地址（可选）
 * @param mapInstance 地图实例引用
 */
export const toggleCesiumMapAnnotation = async (
  visible: boolean,
  labelsUrl: string | undefined,
  mapInstance: Ref<any>
): Promise<void> => {
  if (mapInstance.value) {
    toggleLabelsLayer3D(mapInstance.value, visible, labelsUrl);
  }
};

/**
 * OpenLayers 2D模式下切换地图标注
 * @param visible 是否显示标注图层
 * @param labelsUrl 标注图层服务URL地址（可选）
 * @param mapInstance 地图实例引用
 */
export const toggleOpenLayersMapAnnotation = async (
  visible: boolean,
  labelsUrl: string | undefined,
  mapInstance: Ref<any>
): Promise<void> => {
  const map = mapInstance.value;
  if (!map) return;

  if (visible && !labelsUrl) {
    console.warn("显示标注图层需要提供labelsUrl参数");
    return;
  }

  try {
    const TileLayer = await import("ol/layer/Tile");
    const XYZ = await import("ol/source/XYZ");

    const layers = map.getLayers().getArray();

    // 查找标注图层（通过URL匹配）
    let labelsLayer: any = null;
    if (labelsUrl) {
      layers.forEach((layer: any) => {
        if (
          layer.getSource &&
          layer.getSource()?.getUrls &&
          layer.getSource()?.getUrls()?.[0] === labelsUrl
        ) {
          labelsLayer = layer;
        }
      });
    }

    if (visible && !labelsLayer && labelsUrl) {
      // 添加标注图层
      const newLabelsLayer = new TileLayer.default({
        source: new XYZ.default({
          url: labelsUrl,
        }),
      });
      // 插入到底图之后、区域图层之前
      map.getLayers().insertAt(1, newLabelsLayer);
      console.log(`OpenLayers地图标注已添加: ${labelsUrl}`);
    } else if (!visible && labelsLayer) {
      // 移除标注图层
      map.removeLayer(labelsLayer);
      console.log("OpenLayers地图标注已移除");
    }

    console.log(`OpenLayers地图标注${visible ? "显示" : "隐藏"}`);
  } catch (error) {
    console.error("OpenLayers地图标注切换失败:", error);
  }
};

/**
 * 切换地图标注图层（统一入口）
 * @param visible 是否显示标注图层
 * @param labelsUrl 标注图层服务URL地址（可选）
 * @param mapInstance 地图实例引用
 * @param currentMapType 当前地图类型引用
 * @param currentLabelsUrl 当前标注图层URL引用
 * @param isLabelsVisible 标注图层是否可见引用
 */
export const toggleMapAnnotation = async (
  visible: boolean,
  labelsUrl: string | undefined,
  mapInstance: Ref<any>,
  currentMapType: Ref<"2d" | "3d">,
  currentLabelsUrl: Ref<string>,
  isLabelsVisible: Ref<boolean>
): Promise<void> => {
  if (!mapInstance.value) return;

  try {
    // 保存标注图层状态
    if (labelsUrl) {
      currentLabelsUrl.value = labelsUrl;
    }
    isLabelsVisible.value = visible;

    if (currentMapType.value === "3d") {
      await toggleCesiumMapAnnotation(
        visible,
        labelsUrl || currentLabelsUrl.value,
        mapInstance
      );
    } else {
      await toggleOpenLayersMapAnnotation(
        visible,
        labelsUrl || currentLabelsUrl.value,
        mapInstance
      );
    }
  } catch (error) {
    console.error("切换地图标注失败:", error);
  }
};

