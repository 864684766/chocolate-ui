/**
 * 2D测量工具类型定义
 */

export interface MeasurementResult {
  type: "distance" | "area" | "circle";
  value: number;
  unit: string;
  coordinates?: Array<[number, number]>; // 用于面积测量，返回区域坐标
  formattedValue: string;
  clickedPoints?: Array<[number, number]>; // 测量过程中点击的点位坐标
  radius?: number; // 用于圆形测量，返回半径值（米）
  center?: [number, number]; // 用于圆形测量，返回圆心坐标 [经度, 纬度]
  diameter?: number; // 用于圆形测量，返回直径值（米）
}

export interface TooltipTexts {
  distance?: string;
  area?: string;
  radius?: string;
  diameter?: string;
}

export interface MeasurementState {
  currentSketch: any;
  currentListener: any;
  currentDraw: any;
  currentDrawingHandler: any;
  currentClickedPoints: Array<[number, number]>;
  globalMeasureTooltipElement: any;
  globalMeasureTooltip: any;
}

export interface LayerRefs {
  lineVectorLayer: any;
  areaVectorLayer: any;
  circleVectorLayer: any;
}

export interface DrawRefs {
  lineDraw: any;
  areaDraw: any;
  circleDraw: any;
}

export type MeasurementType = "distance" | "area" | "circle";

export type CleanupOptions = {
  removeInteractions?: boolean;
  removeLayers?: boolean;
  clearOverlays?: boolean;
};
