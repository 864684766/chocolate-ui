/**
 * 测量工具管理模块
 * 负责距离、面积、圆形测量功能的初始化和控制
 */

import type { Ref } from "vue";
import type { MeasurementResult } from "../measurement/types";
import {
  clearMeasure as clearMeasure2D,
  finishCurrentMeasurement as finishCurrentMeasurement2D,
  measureCircle as measureCircle2D,
  measureLine as measureLine2D,
  measurePolygon as measurePolygon2D,
  setMeasurementCompleteCallback as setMeasurementCompleteCallback2D,
  setTooltipTexts as setTooltipTexts2D,
} from "../2Dmeasurement";
import {
  clearMeasure as clearMeasure3D,
  finishCurrentMeasurement as finishCurrentMeasurement3D,
  measureCircle as measureCircle3D,
  measureLine as measureLine3D,
  measurePolygon as measurePolygon3D,
  setMeasurementCompleteCallback as setMeasurementCompleteCallback3D,
  setTooltipTexts as setTooltipTexts3D,
} from "../3Dmeasurement";

/**
 * 初始化测量工具
 * @param mapInstance 地图实例引用
 * @param currentMapType 当前地图类型引用
 * @param measurementTool 测量工具状态引用
 * @param measurementResults 测量结果引用
 * @param isMeasuring 是否正在测量引用
 * @param activeMeasurementType 当前测量类型引用
 * @param emit 事件发射器
 */
export const initializeMeasurementTool = (
  mapInstance: Ref<any>,
  currentMapType: Ref<"2d" | "3d">,
  measurementTool: Ref<any>,
  measurementResults: Ref<MeasurementResult[]>,
  isMeasuring: Ref<boolean>,
  activeMeasurementType: Ref<"distance" | "area" | "circle" | null>,
  emit: any
): void => {
  if (!mapInstance.value) return;

  try {
    if (currentMapType.value === "3d") {
      // 3D模式下，设置测量完成回调函数
      setMeasurementCompleteCallback3D((result: MeasurementResult) => {
        measurementResults.value.push(result);
        // 向父组件发送测量完成事件
        emit("measurement-complete", result);
        console.log("3D测量完成:", result);

        // 重置UI状态：完成测量后，isMeasuring为false，清空activeMeasurementType
        isMeasuring.value = false;
        activeMeasurementType.value = null;
        console.log("3D测量完成，UI状态已重置");
      });
    } else {
      // 2D模式下，设置测量完成回调函数
      setMeasurementCompleteCallback2D((result: MeasurementResult) => {
        measurementResults.value.push(result);
        // 向父组件发送测量完成事件
        emit("measurement-complete", result);
        console.log("2D测量完成:", result);

        // 重置UI状态：完成测量后，isMeasuring为false，清空activeMeasurementType
        isMeasuring.value = false;
        activeMeasurementType.value = null;
        console.log("2D测量完成，UI状态已重置");
      });
    }

    measurementTool.value = true; // 标记测量工具已初始化
    console.log(`${currentMapType.value}测量工具初始化完成`);
  } catch (error) {
    console.error("测量工具初始化失败:", error);
  }
};

/**
 * 开始距离测量
 * @param mapInstance 地图实例引用
 * @param currentMapType 当前地图类型引用
 * @param measurementTool 测量工具状态引用
 * @param isMeasuring 是否正在测量引用
 * @param activeMeasurementType 当前测量类型引用
 */
export const startDistanceMeasurement = async (
  mapInstance: Ref<any>,
  currentMapType: Ref<"2d" | "3d">,
  measurementTool: Ref<any>,
  isMeasuring: Ref<boolean>,
  activeMeasurementType: Ref<"distance" | "area" | "circle" | null>,
  initializeMeasurementToolFn: () => void
): Promise<void> => {
  if (!measurementTool.value) {
    initializeMeasurementToolFn();
  }

  if (mapInstance.value) {
    console.log(`当前地图类型: ${currentMapType.value}`);
    console.log("地图实例类型:", mapInstance.value.constructor.name);

    if (currentMapType.value === "2d") {
      await measureLine2D(mapInstance.value);
    } else {
      await measureLine3D(mapInstance.value);
    }
    isMeasuring.value = true;
    activeMeasurementType.value = "distance";
    console.log(`开始${currentMapType.value.toUpperCase()}距离测量`);
  } else {
    console.error("地图实例不存在");
  }
};

/**
 * 开始面积测量
 * @param mapInstance 地图实例引用
 * @param currentMapType 当前地图类型引用
 * @param measurementTool 测量工具状态引用
 * @param isMeasuring 是否正在测量引用
 * @param activeMeasurementType 当前测量类型引用
 */
export const startAreaMeasurement = async (
  mapInstance: Ref<any>,
  currentMapType: Ref<"2d" | "3d">,
  measurementTool: Ref<any>,
  isMeasuring: Ref<boolean>,
  activeMeasurementType: Ref<"distance" | "area" | "circle" | null>,
  initializeMeasurementToolFn: () => void
): Promise<void> => {
  if (!measurementTool.value) {
    initializeMeasurementToolFn();
  }

  if (mapInstance.value) {
    if (currentMapType.value === "2d") {
      await measurePolygon2D(mapInstance.value);
    } else {
      await measurePolygon3D(mapInstance.value);
    }
    isMeasuring.value = true;
    activeMeasurementType.value = "area";
    console.log(`开始${currentMapType.value.toUpperCase()}面积测量`);
  }
};

/**
 * 开始圆形测量
 * @param mapInstance 地图实例引用
 * @param currentMapType 当前地图类型引用
 * @param measurementTool 测量工具状态引用
 * @param isMeasuring 是否正在测量引用
 * @param activeMeasurementType 当前测量类型引用
 */
export const startCircleMeasurement = async (
  mapInstance: Ref<any>,
  currentMapType: Ref<"2d" | "3d">,
  measurementTool: Ref<any>,
  isMeasuring: Ref<boolean>,
  activeMeasurementType: Ref<"distance" | "area" | "circle" | null>,
  initializeMeasurementToolFn: () => void
): Promise<void> => {
  if (!measurementTool.value) {
    initializeMeasurementToolFn();
  }

  if (mapInstance.value) {
    if (currentMapType.value === "2d") {
      await measureCircle2D(mapInstance.value);
    } else {
      await measureCircle3D(mapInstance.value);
    }
    isMeasuring.value = true;
    activeMeasurementType.value = "circle";
    console.log(`开始${currentMapType.value.toUpperCase()}圆形测量`);
  }
};

/**
 * 完成当前测量（手动结束，适合移动端）
 * @param mapInstance 地图实例引用
 * @param currentMapType 当前地图类型引用
 * @param isMeasuring 是否正在测量引用
 * @param activeMeasurementType 当前测量类型引用
 * @param emit 事件发射器
 */
export const finishMeasurement = async (
  mapInstance: Ref<any>,
  currentMapType: Ref<"2d" | "3d">,
  isMeasuring: Ref<boolean>,
  activeMeasurementType: Ref<"distance" | "area" | "circle" | null>,
  emit: any
): Promise<void> => {
  if (mapInstance.value && isMeasuring.value) {
    let result: MeasurementResult | null = null;
    if (currentMapType.value === "2d") {
      result = await finishCurrentMeasurement2D(mapInstance.value);
    } else {
      result = await finishCurrentMeasurement3D(mapInstance.value);
    }

    if (result) {
      // 通过emit将测量结果返回给父组件
      emit("measurement-complete", result);
      console.log("测量完成，结果已通过emit返回:", result);
    }
  }
  isMeasuring.value = false;
  activeMeasurementType.value = null;
  console.log("完成测量");
};

/**
 * 清除所有测量结果
 * @param mapInstance 地图实例引用
 * @param currentMapType 当前地图类型引用
 * @param measurementResults 测量结果引用
 * @param isMeasuring 是否正在测量引用
 * @param activeMeasurementType 当前测量类型引用
 */
export const clearAllMeasurements = async (
  mapInstance: Ref<any>,
  currentMapType: Ref<"2d" | "3d">,
  measurementResults: Ref<MeasurementResult[]>,
  isMeasuring: Ref<boolean>,
  activeMeasurementType: Ref<"distance" | "area" | "circle" | null>
): Promise<void> => {
  if (mapInstance.value) {
    if (currentMapType.value === "2d") {
      await clearMeasure2D(mapInstance.value);
    } else {
      await clearMeasure3D(mapInstance.value);
    }
  }
  measurementResults.value = [];
  isMeasuring.value = false;
  activeMeasurementType.value = null;
  console.log("清除所有测量结果");
};

/**
 * 设置测量工具提示文本
 * @param tooltipTexts 提示文本配置
 */
export const setTooltipTexts = (tooltipTexts: {
  distance?: string;
  area?: string;
  radius?: string;
  diameter?: string;
}): void => {
  const texts = {
    distance: tooltipTexts.distance,
    area: tooltipTexts.area,
    radius: tooltipTexts.radius,
    diameter: tooltipTexts.diameter,
  };
  setTooltipTexts2D(texts);
  setTooltipTexts3D(texts);
};

