/**
 * Cesium 3D地图模块主入口
 * 提供统一的API接口，整合所有子模块功能
 */

// 导出类型定义
export * from "./types";

// 导出工具函数
export {
  identifyFeatureType,
  setFeatureType,
  createSafeFallbackImage,
  fixImageLoading,
  customCameraInteraction,
  waitForContainerSize,
} from "./utils";

// 导出图层管理功能
export {
  createBaseMapProvider,
  createLabelsProvider,
  createMarkersDataSource,
  createPrimitiveCollections,
  switchBaseMap,
  toggleLabelsLayer,
  getLayers,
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

// 导出倾斜摄影相关功能
export {
  clearTiltPhotography3DTileset,
  getTiltPhotography3DTilesets,
  getTiltPhotography3DTilesetById,
  isTiltPhotography3DTilesetLoaded,
  isTiltPhotography3DTilesetLoadedById,
  loadTiltPhotography3DTileset,
  removeTiltPhotography3DTilesetById,
} from "../tilt-photography";
