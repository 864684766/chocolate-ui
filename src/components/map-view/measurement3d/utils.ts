/**
 * 3D测量工具函数
 */

import * as CesiumLib from "cesium";
import { MEASUREMENT_CONFIG } from "../config";
import { TooltipTexts } from "./types";

// 全局tooltip文字配置
let tooltipTexts: TooltipTexts = {
  distance: undefined,
  area: undefined,
  radius: "半径",
  diameter: "直径",
};

/**
 * 设置tooltip文字配置
 */
export const setTooltipTexts = (texts: TooltipTexts) => {
  tooltipTexts = { ...tooltipTexts, ...texts };
};

/**
 * 格式化长度单位
 */
export const formatLength = (lengthInMeters: number): string => {
  // 统一使用km单位，确保最小值为0.01km，避免显示0km
  const value = Math.max(0.01, Math.round((lengthInMeters / 1000) * 100) / 100);

  const customText = tooltipTexts.distance;
  if (customText) {
    return `${value} ${customText}`;
  } else {
    return `${value} km`;
  }
};

/**
 * 格式化面积单位
 */
export const formatArea = (areaInSquareMeters: number): string => {
  // 统一使用km²单位，确保最小值为0.01km²，避免显示0km²
  const value = Math.max(
    0.01,
    Math.round((areaInSquareMeters / 1000000) * 100) / 100
  );

  const customText = tooltipTexts.area;
  if (customText) {
    return `${value} ${customText}`;
  } else {
    return `${value} km²`;
  }
};

/**
 * 格式化圆形半径单位
 */
export const formatRadius = (radius: number): string => {
  // 统一使用km单位，确保最小值为0.01km，避免显示0km
  const value = Math.max(0.01, Math.round((radius / 1000) * 100) / 100);
  return `${value} km`;
};

/**
 * 格式化圆形直径单位
 */
export const formatDiameter = (diameter: number): string => {
  // 统一使用km单位，确保最小值为0.01km，避免显示0km
  const value = Math.max(0.01, Math.round((diameter / 1000) * 100) / 100);
  return `${value} km`;
};

/**
 * 隐藏tooltip
 */
export const hideTooltip = (tooltipElement: any) => {
  if (tooltipElement) {
    tooltipElement.style.display = "none";
  }
};

/**
 * 计算距离
 */
export const calculateDistance = (positions: any[]): number => {
  if (positions.length < 2) return 0;

  let totalDistance = 0;
  for (let i = 1; i < positions.length; i++) {
    const distance = CesiumLib.Cartesian3.distance(
      positions[i - 1],
      positions[i]
    );
    totalDistance += distance;
  }
  return totalDistance;
};

/**
 * 计算多边形面积
 */
export const calculatePolygonArea = (positions: any[]): number => {
  if (positions.length < 3) return 0;

  try {
    // 检查positions数组的有效性
    if (!Array.isArray(positions) || positions.length === 0) {
      console.warn("positions不是有效的数组或为空");
      return 0;
    }

    // 将3D坐标转换为地理坐标进行面积计算
    const coordinates = positions.map((pos, index) => {
      if (!pos || !CesiumLib.defined(pos)) {
        console.warn(`位置${index}无效:`, pos);
        throw new Error(`Invalid position at index ${index}`);
      }

      let cartographic;
      try {
        cartographic = CesiumLib.Cartographic.fromCartesian(pos);
      } catch (conversionError) {
        console.warn(`位置${index}坐标转换失败:`, pos, conversionError);
        throw new Error(`Cannot convert position ${index} to cartographic`);
      }

      if (!cartographic) {
        console.warn(`位置${index}转换结果为null:`, pos);
        throw new Error(
          `Cartographic conversion returned null for position ${index}`
        );
      }

      const longitude = CesiumLib.Math.toDegrees(cartographic.longitude);
      const latitude = CesiumLib.Math.toDegrees(cartographic.latitude);

      if (isNaN(longitude) || isNaN(latitude)) {
        console.warn(`位置${index}经纬度计算结果为NaN:`, longitude, latitude);
        throw new Error(`Invalid longitude/latitude for position ${index}`);
      }

      return [longitude, latitude];
    });

    // 验证坐标数据
    if (
      coordinates.some(
        (coord) =>
          !coord || coord.length !== 2 || isNaN(coord[0]) || isNaN(coord[1])
      )
    ) {
      throw new Error("Invalid coordinates for area calculation");
    }

    // 使用简化的球面面积计算
    let area = 0;
    const n = coordinates.length;

    // 确保多边形是闭合的
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n;
      const xi = coordinates[i][0];
      const yi = coordinates[i][1];
      const xj = coordinates[j][0];
      const yj = coordinates[j][1];

      area += xi * yj;
      area -= xj * yi;
    }

    area = Math.abs(area) / 2.0;

    // 转换为平方米（近似值，适用于小区域）
    // 经纬度转平方米的近似公式
    const avgLat =
      coordinates.reduce((sum, coord) => sum + coord[1], 0) / coordinates.length;
    const latFactor = 111320; // 纬度1度的米数
    const lonFactor = 111320 * Math.cos((avgLat * Math.PI) / 180); // 经度1度的米数（考虑纬度）

    return area * latFactor * lonFactor;
  } catch (error) {
    console.error("面积计算错误:", error);
    return 0;
  }
};

/**
 * 根据经纬度计算两点之间的直线距离
 */
export const twoPointsDistance = (startPoint: any, endPoint: any): number => {
  try {
    if (!startPoint || !endPoint) return 0.1; // 返回最小值避免Cesium错误

    // 检查坐标是否有效
    if (
      !isFinite(startPoint.lon) ||
      !isFinite(startPoint.lat) ||
      !isFinite(endPoint.lon) ||
      !isFinite(endPoint.lat)
    ) {
      return 0.1;
    }

    // 确保坐标值在有效范围内
    const startLon = Math.max(-180, Math.min(180, startPoint.lon));
    const startLat = Math.max(-90, Math.min(90, startPoint.lat));
    const endLon = Math.max(-180, Math.min(180, endPoint.lon));
    const endLat = Math.max(-90, Math.min(90, endPoint.lat));

    const startPosition = CesiumLib.Cartesian3.fromDegrees(
      startLon,
      startLat,
      startPoint.height || 0
    );
    const endPosition = CesiumLib.Cartesian3.fromDegrees(
      endLon,
      endLat,
      endPoint.height || 0
    );

    const distance = CesiumLib.Cartesian3.distance(startPosition, endPosition);

    // 确保返回有效的距离值，最小为0.1米避免Cesium渲染错误
    return Math.max(distance || 0.1, 0.1);
  } catch (error) {
    console.warn("计算距离时出错:", error);
    return 0.1; // 返回最小值避免Cesium错误
  }
};

/**
 * 创建一个辅助函数，为所有测量相关的实体和图元添加标记，便于统一清理
 */
export const tagAsMeasurement = (thing: any) => {
  if (thing) {
    thing._isMeasurement = true;
  }
  return thing;
};
