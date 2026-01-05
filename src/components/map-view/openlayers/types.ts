/**
 * OpenLayers 2D地图类型定义
 */

import { FeatureType } from "../config";

/**
 * 地图点击数据
 */
export interface MapClickData {
  coordinate: [number, number];
  lonLat: [number, number];
  featureType: FeatureType;
  featureData?: any;
  info: Array<{ key: string; value: any }>;
  clusteredFeatures?: any[];
}

/**
 * 地图初始化函数类型
 */
export type InitMap = (
  container: HTMLElement,
  props: any,
  emit: any,
  applyDefaultBaseMap?: boolean
) => Promise<{
  map: any;
  areasLayer: any;
  tracksLayer: any;
  markersLayer: any;
  baseLayer: any;
  labelsLayer: any;
}>;

/**
 * 地图飞行函数类型
 */
export type FlyTo = (
  map: any,
  center: [number, number],
  zoom: number
) => Promise<void>;

/**
 * 重置到默认位置函数类型
 */
export type ResetToHome = (
  map: any,
  center: [number, number],
  zoom: number
) => Promise<void>;

/**
 * 显示区域函数类型
 */
export type ShowArea = (
  map: any,
  areaId: string,
  coordinates: Array<[number, number]>,
  style?: any
) => Promise<void>;

/**
 * 隐藏区域函数类型
 */
export type HideArea = (map: any, areaId?: string) => void;

/**
 * 显示轨迹函数类型
 */
export type ShowTrack = (
  map: any,
  trackId: string | number,
  trackPoints: any[],
  style?: any
) => Promise<void>;

/**
 * 隐藏轨迹函数类型
 */
export type HideTrack = (map: any, trackId?: string | number) => void;

/**
 * 打开弹窗函数类型
 */
export type OpenPopup = (map: any, markerId: string | number) => void;

/**
 * 销毁地图函数类型
 */
export type Destroy = (map: any) => void;

/**
 * 添加标记点函数类型
 */
export type AddMarkers = (map: any, markers: any[]) => Promise<void>;

/**
 * 清除标记点函数类型
 */
export type ClearMarkers = (map: any) => void;

/**
 * 切换底图图层函数类型
 */
export type ToggleBaseLayer = (map: any, showBase: boolean) => void;

/**
 * 切换标注图层函数类型
 */
export type ToggleLabelsLayer = (map: any, showLabels: boolean) => void;

/**
 * 滤镜类型枚举
 */
export enum FilterType {
  NORMAL = "normal",
  SEPIA = "sepia",
}

/**
 * 滤镜配置
 */
export const FILTER_CONFIGS = {
  [FilterType.NORMAL]:
    "brightness(1.0) contrast(1.0) saturate(1.0) hue-rotate(0deg)",
  [FilterType.SEPIA]: "grayscale(100%) sepia(43%) invert(100%) saturate(281%)",
};

/**
 * 图层管理全局变量类型
 */
export interface LayerManager {
  areasLayer: any;
  tracksLayer: any;
  markersLayer: any;
  baseLayer: any;
  labelsLayer: any;
}

/**
 * 数据存储类型
 */
export interface DataStorage {
  areasData: Map<string, { feature: any; style: any }>;
  tracksData: Map<string | number, { features: any[]; style: any }>;
  markersData: Map<string | number, any>;
}

/**
 * 要素类型识别结果
 */
export interface FeatureTypeResult {
  type: FeatureType;
  data?: any;
  clusteredFeatures?: any[];
}

/**
 * 瓦片加载函数类型
 */
export type TileLoadFunction = (imageTile: any, src: string) => void;
