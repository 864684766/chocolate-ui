/**
 * 2D测量工具函数
 */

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
export const formatLength = (line: any): string => {
  const length = line.getLength();
  const unit = "km";
  // 确保最小值为0.01km，避免显示0km
  const value = Math.max(0.01, Math.round((length / 1000) * 100) / 100);

  const customText = tooltipTexts.distance;
  const output = customText ? `${value} ${customText}` : `${value} ${unit}`;
  return output;
};

/**
 * 格式化面积单位
 */
export const formatArea = (polygon: any): string => {
  const area = polygon.getArea();
  const unit = "km²";
  // 确保最小值为0.01km²，避免显示0km²
  const value = Math.max(0.01, Math.round((area / 1000000) * 100) / 100);

  const customText = tooltipTexts.area;
  const output = customText ? `${value} ${customText}` : `${value} ${unit}`;
  return output;
};

/**
 * 格式化圆形半径单位
 */
export const formatRadius = (radius: number): string => {
  const unit = "km";
  // 确保最小值为0.01km，避免显示0km
  const value = Math.max(0.01, Math.round((radius / 1000) * 100) / 100);

  const output = `${value} ${unit}`;
  return output;
};

/**
 * 格式化圆形直径单位
 */
export const formatDiameter = (diameter: number): string => {
  const unit = "km";
  // 确保最小值为0.01km，避免显示0km
  const value = Math.max(0.01, Math.round((diameter / 1000) * 100) / 100);

  const output = `${value} ${unit}`;
  return output;
};

/**
 * 添加点击点位记录
 */
export const addClickedPoint = async (
  coordinate: any
): Promise<[number, number]> => {
  const { toLonLat } = await import("ol/proj");
  const lonLat = toLonLat(coordinate);
  return [lonLat[0], lonLat[1]] as [number, number];
};

/**
 * 创建测量提示元素
 */
export const createMeasureTooltipElement = (): HTMLElement => {
  const element = document.createElement("div");
  element.style.cssText = `
    position: relative;
    background: ${MEASUREMENT_CONFIG.tooltipStyle.background};
    border-radius: ${MEASUREMENT_CONFIG.tooltipStyle.borderRadius};
    color: ${MEASUREMENT_CONFIG.tooltipStyle.color};
    padding: ${MEASUREMENT_CONFIG.tooltipStyle.padding};
    opacity: ${MEASUREMENT_CONFIG.tooltipStyle.opacity};
    white-space: ${MEASUREMENT_CONFIG.tooltipStyle.whiteSpace};
    font-size: ${MEASUREMENT_CONFIG.tooltipStyle.fontSize};
  `;
  return element;
};

/**
 * 创建绘制样式
 */
export const createDrawStyle = async () => {
  const { Style, Fill, Stroke, Circle } = await import("ol/style");

  return new Style({
    fill: new Fill({
      color: MEASUREMENT_CONFIG.drawStyle.fill.color,
    }),
    stroke: new Stroke({
      color: MEASUREMENT_CONFIG.drawStyle.stroke.color,
      lineDash: MEASUREMENT_CONFIG.drawStyle.stroke.lineDash,
      width: MEASUREMENT_CONFIG.drawStyle.stroke.width,
    }),
    image: new Circle({
      radius: MEASUREMENT_CONFIG.drawStyle.image.radius,
      stroke: new Stroke({
        color: MEASUREMENT_CONFIG.drawStyle.image.strokeColor,
      }),
      fill: new Fill({
        color: MEASUREMENT_CONFIG.drawStyle.image.fillColor,
      }),
    }),
  });
};

/**
 * 处理几何变化事件
 */
export const handleGeometryChange = async (
  evt: any,
  tooltipElement: HTMLElement,
  tooltip: any
) => {
  const geom = evt.target;
  let output: string;
  let tooltipCoord: any;

  const { LineString, Polygon, Circle } = await import("ol/geom");

  if (geom instanceof LineString) {
    output = formatLength(geom);
    tooltipCoord = geom.getLastCoordinate();
  } else if (geom instanceof Polygon) {
    output = formatArea(geom);
    tooltipCoord = geom.getInteriorPoint().getCoordinates();
  } else if (geom instanceof Circle) {
    const radius = geom.getRadius();
    output = `${tooltipTexts.radius}: ${formatRadius(radius)} | ${
      tooltipTexts.diameter
    }: ${formatDiameter(radius * 2)}`;
    tooltipCoord = geom.getCenter();
  }

  if (tooltipElement && tooltip && output) {
    tooltipElement.innerHTML = output;
    tooltip.setPosition(tooltipCoord);
  }
};

/**
 * 重置鼠标样式
 */
export const resetMouseStyle = (map: any) => {
  const viewport = map.getViewport();
  if (viewport) {
    viewport.style.cursor = "";
    viewport.style.cursor = "default";
    setTimeout(() => {
      viewport.style.cursor = "";
    }, 100);
  }

  const mapElement = map.getTargetElement();
  if (mapElement) {
    mapElement.style.cursor = "";
  }
};
