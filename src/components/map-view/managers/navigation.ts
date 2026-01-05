/**
 * 导航功能管理模块
 * 负责地图飞行和重置视角功能
 */

import type { Ref } from "vue";
import { flyTo as flyTo2D, resetToHome as resetToHome2D } from "../openlayers";
import { flyTo as flyTo3D, resetToHome as resetToHome3D } from "../cesium";

/**
 * 飞行到指定位置
 * @param center 中心点坐标 [lng, lat]
 * @param zoom 缩放级别
 * @param cameraOptions 相机选项（3D模式使用）
 * @param mapInstance 地图实例引用
 * @param currentMapType 当前地图类型引用
 */
export const flyTo = async (
  center: [number, number],
  zoom: number,
  cameraOptions: { heading?: number; pitch?: number; roll?: number } | undefined,
  mapInstance: Ref<any>,
  currentMapType: Ref<"2d" | "3d">
): Promise<void> => {
  if (!mapInstance.value) return;

  try {
    if (currentMapType.value === "3d") {
      // Cesium 3D 模式
      await flyTo3D(mapInstance.value, center, zoom, cameraOptions);
    } else {
      // OpenLayers 2D 模式
      await flyTo2D(mapInstance.value, center, zoom);
    }
  } catch (error) {
    console.error("飞行到指定位置失败:", error);
  }
};

/**
 * 复位到中心点
 * @param center 中心点坐标 [lng, lat]
 * @param zoom 缩放级别
 * @param cameraOptions 相机选项（3D模式使用）
 * @param mapInstance 地图实例引用
 * @param currentMapType 当前地图类型引用
 */
export const resetToHome = async (
  center: [number, number],
  zoom: number,
  cameraOptions: { heading?: number; pitch?: number; roll?: number },
  mapInstance: Ref<any>,
  currentMapType: Ref<"2d" | "3d">
): Promise<void> => {
  try {
    if (currentMapType.value === "3d") {
      // 3D模式使用专门的复位方法，重置角度和位置
      await resetToHome3D(mapInstance.value, center, zoom, cameraOptions);
    } else {
      // 2D模式使用普通的flyTo
      await resetToHome2D(mapInstance.value, center, zoom);
    }
  } catch (error) {
    console.error("复位失败:", error);
  }
};

