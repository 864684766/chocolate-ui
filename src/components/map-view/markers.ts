/**
 * 标记点相关方法
 * 用于管理地图上的标记点（点位）功能
 */

import type { IMarker } from "./type.ts";
import {
  addMarkers as addMarkers2D,
  clearMarkers as clearMarkers2D,
} from "./openlayers";
import {
  addMarkers as addMarkers3D,
  clearMarkers as clearMarkers3D,
} from "./cesium";
import type { Ref } from "vue";

/**
 * 添加标记点
 * @param markers 标记点数组
 * @param mapInstance 地图实例
 * @param currentMapType 当前地图类型
 * @param isMapReady 地图是否就绪
 * @param savedMarkers 保存的标记点数据引用
 * @param emit 事件发射器
 */
export const addMarkers = async (
  markers: IMarker[],
  mapInstance: Ref<any>,
  currentMapType: Ref<"2d" | "3d">,
  isMapReady: Ref<boolean>,
  savedMarkers: Ref<IMarker[]>,
  emit: any
): Promise<void> => {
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
 * @param mapInstance 地图实例
 * @param currentMapType 当前地图类型
 * @param isMapReady 地图是否就绪
 * @param savedMarkers 保存的标记点数据引用
 */
export const clearAllMarkers = async (
  mapInstance: Ref<any>,
  currentMapType: Ref<"2d" | "3d">,
  isMapReady: Ref<boolean>,
  savedMarkers: Ref<IMarker[]>
): Promise<void> => {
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
