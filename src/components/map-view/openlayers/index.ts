/**
 * OpenLayers 2D地图模块主入口
 * 提供统一的API接口，整合所有子模块功能
 */

// 导出类型定义
export * from "./types";

// 导出工具函数
export {
  identifyFeatureType,
  setFeatureType,
  createFilteredTileLoadFunction,
  getCurrentFilter,
  setCurrentFilter,
} from "./utils";

// 导出图层管理功能
export {
  createBaseLayer,
  createLabelsLayer,
  createAreasLayer,
  createTracksLayer,
  createMarkersLayer,
  initializeLayers,
  switchBaseMap,
  toggleBaseLayer,
  toggleLabelsLayer,
  applyMapFilter,
  toggleMapFilter,
  getLayers,
  getDataStorage,
  clearAllLayerData,
} from "./layers";

// 导出交互功能
export { handleMapClick, addMapClickHandler } from "./interactions";

// 导出核心地图功能
export {
  initMap,
  flyTo,
  resetToHome,
  showArea,
  hideArea,
  showTrack,
  hideTrack,
  openPopup,
  destroy,
  addMarkers,
  clearMarkers,
  createTypedMarker,
  createMeasurementFeature,
} from "./core";
