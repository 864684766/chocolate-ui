/**
 * 2D测量工具模块主入口
 * 统一导出所有测量相关功能
 */

// 导出类型定义
export type {
  MeasurementResult,
  TooltipTexts,
  MeasurementState,
  LayerRefs,
  DrawRefs,
  MeasurementType,
  CleanupOptions,
} from "./types";

// 导出工具函数
export {
  setTooltipTexts,
  formatLength,
  formatArea,
  formatRadius,
  formatDiameter,
  addClickedPoint,
  createMeasureTooltipElement,
  createDrawStyle,
  handleGeometryChange,
  resetMouseStyle,
} from "./utils";

// 导出图层创建函数
export {
  createLineVectorLayer,
  createAreaVectorLayer,
  createCircleVectorLayer,
} from "./layers";

// 导出交互创建函数
export {
  createLineDrawInteraction,
  createAreaDrawInteraction,
  createCustomCircleMeasurement,
} from "./interactions";

// 导出核心测量功能
export {
  setMeasurementCompleteCallback,
  measureLine,
  measurePolygon,
  measureCircle,
  finishCurrentMeasurement,
  stopMeasurement,
  clearMeasure,
  getCircleEditingState,
} from "./core";
