/**
 * 3D测量样式创建函数
 */

import * as CesiumLib from "cesium";
import { MEASUREMENT_CONFIG } from "../config";
import { PointStyle, LineStyle, PolygonStyle } from "./types";

/**
 * 创建点样式
 */
export const createPointStyle = (): PointStyle => {
  const config = MEASUREMENT_CONFIG.layerStyle.image;
  return {
    pixelSize: Math.max(config.radius, 8), // 确保点足够大，最小8像素
    color: CesiumLib.Color.fromCssColorString(config.fillColor),
    outlineColor: CesiumLib.Color.WHITE, // 改为白色外边框，更醒目
    outlineWidth: 3, // 增加外边框宽度，提高可见性
    heightReference: CesiumLib.HeightReference.CLAMP_TO_GROUND, // 贴地显示
    disableDepthTestDistance: Number.POSITIVE_INFINITY, // 禁用深度测试，确保点始终可见
    scaleByDistance: new CesiumLib.NearFarScalar(1.0, 1.2, 8000000.0, 0.8), // 距离缩放，近距离稍大
    // 添加发光效果
    distanceDisplayCondition: new CesiumLib.DistanceDisplayCondition(
      0.0,
      Number.MAX_VALUE
    ),
  };
};

/**
 * 创建线条样式
 */
export const createLineStyle = (): LineStyle => {
  const strokeConfig = MEASUREMENT_CONFIG.layerStyle.stroke;
  return {
    width: Math.max(strokeConfig.width, 4), // 确保线条足够粗，最小4像素
    clampToGround: true, // 贴地显示线条
    material: CesiumLib.Color.fromCssColorString(strokeConfig.color), // 简化材质
    arcType: CesiumLib.ArcType.GEODESIC, // 使用大圆弧类型，更好地贴合地形
    classificationType: CesiumLib.ClassificationType.BOTH, // 同时分类地形和3D瓦片
    depthFailMaterial: CesiumLib.Color.fromCssColorString(
      strokeConfig.color
    ).withAlpha(0.6), // 深度失败时的材质
  };
};

/**
 * 创建多边形样式
 */
export const createPolygonStyle = (): PolygonStyle => {
  const fillConfig = MEASUREMENT_CONFIG.layerStyle.fill;

  return {
    material: CesiumLib.Color.fromCssColorString(fillConfig.color),
    outline: false, // 贴地模式下，自带边框不支持，所以禁用
    heightReference: CesiumLib.HeightReference.CLAMP_TO_GROUND, // 贴地显示
    height: 0, // 配合heightReference，必须设置height
    classificationType: CesiumLib.ClassificationType.BOTH, // 同时分类地形和3D瓦片
    // 再次增加粒度，使用极高密度确保多边形完美贴地。
    granularity: CesiumLib.Math.toRadians(0.01),
  };
};

/**
 * 创建标签样式
 */
export const createLabelStyle = (text: string, position: any) => {
  return {
    position: position,
    label: {
      text: text,
      font: MEASUREMENT_CONFIG.tooltipStyle.fontSize + " sans-serif",
      fillColor: CesiumLib.Color.fromCssColorString(
        MEASUREMENT_CONFIG.tooltipStyle.color
      ),
      backgroundColor: CesiumLib.Color.fromCssColorString(
        MEASUREMENT_CONFIG.tooltipStyle.background
      ),
      showBackground: true, // 显示背景
      backgroundPadding: new CesiumLib.Cartesian2(8, 4),
      horizontalOrigin: CesiumLib.HorizontalOrigin.LEFT,
      verticalOrigin: CesiumLib.VerticalOrigin.BOTTOM,
      heightReference: CesiumLib.HeightReference.CLAMP_TO_GROUND,
      pixelOffset: new CesiumLib.Cartesian2(10, -10),
      scaleByDistance: new CesiumLib.NearFarScalar(
        1.0,
        1.0,
        8000000.0,
        0.8
      ),
      disableDepthTestDistance: Number.POSITIVE_INFINITY,
    },
  };
};

/**
 * 创建面积标签样式
 */
export const createAreaLabelStyle = (text: string, position: any) => {
  return {
    position: position,
    label: {
      text: text,
      font: MEASUREMENT_CONFIG.tooltipStyle.fontSize + " sans-serif",
      fillColor: CesiumLib.Color.fromCssColorString(
        MEASUREMENT_CONFIG.tooltipStyle.color
      ),
      backgroundColor: CesiumLib.Color.fromCssColorString(
        MEASUREMENT_CONFIG.tooltipStyle.background
      ),
      showBackground: true, // 显示背景
      backgroundPadding: new CesiumLib.Cartesian2(8, 4),
      horizontalOrigin: CesiumLib.HorizontalOrigin.CENTER,
      verticalOrigin: CesiumLib.VerticalOrigin.BOTTOM,
      heightReference: CesiumLib.HeightReference.CLAMP_TO_GROUND,
      pixelOffset: new CesiumLib.Cartesian2(0, -10),
      scaleByDistance: new CesiumLib.NearFarScalar(
        1.0,
        1.0,
        8000000.0,
        0.8
      ),
      disableDepthTestDistance: Number.POSITIVE_INFINITY,
    },
  };
};

/**
 * 创建圆形标签样式
 */
export const createCircleLabelStyle = (text: string, position: any) => {
  return {
    position: position,
    label: {
      text: text,
      font: MEASUREMENT_CONFIG.tooltipStyle.fontSize + " sans-serif",
      fillColor: CesiumLib.Color.fromCssColorString(
        MEASUREMENT_CONFIG.tooltipStyle.color
      ),
      backgroundColor: CesiumLib.Color.fromCssColorString(
        MEASUREMENT_CONFIG.tooltipStyle.background
      ),
      showBackground: true,
      backgroundPadding: new CesiumLib.Cartesian2(8, 4),
      horizontalOrigin: CesiumLib.HorizontalOrigin.CENTER,
      verticalOrigin: CesiumLib.VerticalOrigin.BOTTOM,
      heightReference: CesiumLib.HeightReference.CLAMP_TO_GROUND,
      pixelOffset: new CesiumLib.Cartesian2(0, -10),
      scaleByDistance: new CesiumLib.NearFarScalar(
        1.0,
        1.0,
        8000000.0,
        0.8
      ),
      disableDepthTestDistance: Number.POSITIVE_INFINITY,
    },
  };
};
