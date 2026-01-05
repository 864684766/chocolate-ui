/**
 * Cesium 3D地图类型定义
 */

import { FeatureType } from "../config";

/**
 * 3D地图点击数据
 */
export interface MapClickData3D {
  coordinate: [number, number];
  lonLat: [number, number];
  cartesian?: any;
  featureType: FeatureType;
  featureData?: any;
  info: Array<{ key: string; value: any }>;
  clusteredFeatures?: any[];
}

/**
 * 地图初始化函数类型
 */
export type InitMap3D = (
  container: HTMLElement,
  props: any,
  emit: any,
  applyDefaultBaseMap?: boolean
) => Promise<any>;

/**
 * 地图飞行函数类型
 */
export type FlyTo3D = (
  map: any,
  center: [number, number],
  zoom: number,
  cameraOptions?: { heading?: number; pitch?: number; roll?: number }
) => Promise<void>;

/**
 * 重置到默认位置函数类型
 */
export type ResetToHome3D = (
  map: any,
  center: [number, number],
  zoom: number,
  cameraOptions?: { heading?: number; pitch?: number; roll?: number }
) => Promise<void>;

/**
 * 显示区域函数类型
 */
export type ShowArea3D = (
  map: any,
  areaId: string,
  coordinates: Array<[number, number]>,
  style?: any
) => Promise<void>;

/**
 * 隐藏区域函数类型
 */
export type HideArea3D = (map: any, areaId?: string) => void;

/**
 * 显示轨迹函数类型
 */
export type ShowTrack3D = (
  map: any,
  trackId: string | number,
  trackPoints: any[],
  style?: any
) => Promise<void>;

/**
 * 隐藏轨迹函数类型
 */
export type HideTrack3D = (map: any, trackId?: string | number) => void;

/**
 * 打开弹窗函数类型
 */
export type OpenPopup3D = (map: any, markerId: string | number) => void;

/**
 * 销毁地图函数类型
 */
export type Destroy3D = (map: any) => void;

/**
 * 添加标记点函数类型
 */
export type AddMarkers3D = (
  map: any,
  markers: any[],
  emit?: any
) => Promise<void>;

/**
 * 清除标记点函数类型
 */
export type ClearMarkers3D = (map: any) => void;

/**
 * 切换底图类型函数类型
 */
export type SwitchBaseMap3D = (
  map: any,
  type: "vector" | "image" | "terrain"
) => Promise<void>;

/**
 * 切换标注图层函数类型
 */
export type ToggleLabelsLayer3D = (map: any, visible: boolean) => void;

/**
 * 切换管线图层函数类型
 */
export type TogglePipelineLayer3D = (
  map: any,
  visible: boolean
) => Promise<void>;

/**
 * 切换管点图层函数类型
 */
export type TogglePipelinePointLayer3D = (
  map: any,
  visible: boolean
) => Promise<void>;

/**
 * 要素类型识别结果
 */
export interface FeatureTypeResult3D {
  type: FeatureType;
  data?: any;
  clusteredFeatures?: any[];
}

/**
 * 相机配置选项
 */
export interface CameraOptions {
  heading?: number;
  pitch?: number;
  roll?: number;
}

/**
 * 图层管理全局变量类型
 */
export interface LayerManager3D {
  baseMapProvider: any;
  labelsProvider: any;
  pointPrimitiveCollection: any;
  polylinePrimitiveCollection: any;
  markersDataSource: any;
  pipeline3DTileset: any;
}

/**
 * 数据存储类型
 */
export interface DataStorage3D {
  markersData: Map<string | number, any>;
}

/**
 * 图像加载修复配置
 */
export interface ImageLoadingConfig {
  createSafeFallbackImage: () => Promise<HTMLCanvasElement>;
  originalFetchImage: any;
  originalFetchArrayBuffer: any;
  originalFetchText: any;
}

/**
 * 相机交互配置
 */
export interface CameraInteractionConfig {
  tiltEventTypes: any[];
  zoomEventTypes: any[];
  rotateEventTypes: any[];
  minimumCollisionTimeToStop: number;
  enableCollisionDetection: boolean;
  minimumCollisionTerrainHeight: number;
}

/**
 * 3D Tileset配置
 */
export interface TilesetConfig {
  maximumScreenSpaceError: number;
  skipLevelOfDetail: boolean;
  skipLevels: number;
  cullWithChildrenBounds: boolean;
  cullRequestsWhileMoving: boolean;
  preloadWhenHidden: boolean;
  foveatedConeSize: number;
  debugShowBoundingVolume: boolean;
  debugShowUrl: boolean;
}

/**
 * 地形提供者配置
 */
export interface TerrainProviderConfig {
  requestWaterMask: boolean;
  requestVertexNormals: boolean;
}
