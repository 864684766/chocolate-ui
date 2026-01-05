/**
 * 地图测量工具模块
 * 支持2D（OpenLayers）地图的距离和面积测量
 * 重构后的模块化版本 - 向后兼容
 */

// 重新导出所有功能，保持向后兼容
export * from "./measurement";

// 为了向后兼容，保留原有的导出方式
export {
  setMeasurementCompleteCallback,
  measureLine,
  measurePolygon,
  measureCircle,
  finishCurrentMeasurement,
  stopMeasurement,
  clearMeasure,
  getCircleEditingState,
  setTooltipTexts,
} from "./measurement";
