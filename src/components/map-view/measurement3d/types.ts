/**
 * 3D测量工具类型定义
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
  currentDrawingHandler: any;
  currentMoveHandler: any;
  currentClickedPoints: Array<[number, number]>;
  drawingMode: "distance" | "area" | "circle" | null;
  activePoints: any[];
  activeEntity: any;
  activeOutlineEntity: any;
  distanceLabelEntity: any;
  areaLabelEntity: any;
  circleLabelEntity: any;
  viewer: any;
  circleEntity: any;
  isCircleEditing: boolean;
  tooltipElement: any;
}

export interface CircleMeasurementState {
  circleCenterEntity: any;
  temporaryCircleEntity: any;
  circleResultEntity: any;
  circleEndPoint: any;
  circleCenterPoint: any;
  handler: any;
}

export type MeasurementType = "distance" | "area" | "circle";

export interface PointStyle {
  pixelSize: number;
  color: any;
  outlineColor: any;
  outlineWidth: number;
  heightReference: any;
  disableDepthTestDistance: number;
  scaleByDistance: any;
  distanceDisplayCondition: any;
}

export interface LineStyle {
  width: number;
  clampToGround: boolean;
  material: any;
  arcType: any;
  classificationType: any;
  depthFailMaterial: any;
}

export interface PolygonStyle {
  material: any;
  outline: boolean;
  heightReference: any;
  height: number;
  classificationType: any;
  granularity: number;
}
