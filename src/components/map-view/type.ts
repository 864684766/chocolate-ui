export interface IMarker {
  id: string | number;
  position: [number, number]; // [lng, lat]
  type?: string;
  icon?: string;
  size?: [number, number]; // [width, height] 图标尺寸（像素）
  scale?: number; // 图标缩放比例，优先级高于size
  popupContent?: string;
  data?: any; // 自定义数据
}

export interface IAreaStyle {
  fillColor?: string;
  borderColor?: string;
  fillOpacity?: number;
  borderWidth?: number;
  name?: string;
  showLabel?: boolean; // 是否显示区域名称标签
  labelStyle?: {
    // 标签样式配置
    color?: string; // 文字颜色
    fontSize?: string; // 字体大小
    fontWeight?: string; // 字体粗细
  };
  // 面积计算相关属性（运行时添加）
  area?: number; // 面积值（平方米）
  areaText?: string; // 格式化的面积文本
}

export interface ITrackPoint {
  position: [number, number]; // [lat, lng] 注意：轨迹点是纬度在前
  timestamp: number;
}

export interface ITrackStyle {
  endPointIcon?: string;
  endPointIconScale?: number; // 新增：终点图标缩放比例
  startPointIcon?: string; // 新增：起点图标URL
  startPointIconScale?: number; // 新增：起点图标缩放比例
  lineColor?: string;
  lineWidth?: number;
  lineOpacity?: number;
  lineDash?: boolean; // 是否显示虚线，默认false（实线）
  lineDashArray?: number[]; // 虚线样式数组，例如[5, 5]表示5像素实线5像素空白
}

export interface IMeasurementTooltipTexts {
  distance?: string; // 距离单位文字，默认："m" | "km"
  area?: string; // 面积单位文字，默认："m²" | "km²"
  radius?: string; // 半径文字，默认："半径"
  diameter?: string; // 直径文字，默认："直径"
}

/**
 * MapView 组件属性接口
 * 用于配置地图组件的各种参数和行为
 */
export type IProps = {
  /**
   * 地图中心点坐标
   * @description 格式：[经度, 纬度]，使用WGS84地理坐标系统
   * @default MAP_CONFIG.defaultCenter
   * @example [103.577482, 29.451605]
   */
  center?: number[];

  /**
   * 地图缩放级别
   * @description 数值越大，地图显示越详细，通常范围在8-18之间
   * @default MAP_CONFIG.defaultZoom (15)
   * @example 15
   */
  zoom?: number;

  /**
   * 最小缩放级别
   * @description 限制用户可以缩小的最小程度，值越小，可缩小程度越大
   * @default MAP_CONFIG.minZoom (2)
   * @example 2
   */
  minZoom?: number;

  /**
   * 最大缩放级别
   * @description 限制用户可以放大的最大程度，防止超出瓦片服务的支持范围
   * @default MAP_CONFIG.maxZoom (24)
   * @example 24
   */
  maxZoom?: number;

  /**
   * 是否启用缩放控件
   * @description 控制是否显示+/-缩放按钮
   * @default true
   */
  zoomControl?: boolean;

  /**
   * 地图容器ID
   * @description 如果提供，将使用指定的ID作为地图容器；如果不提供，将自动生成唯一ID
   * @default ""
   * @example "my-map-container"
   */
  containerId?: string;

  /**
   * 是否启用3D功能
   * @description 设置为true时，允许切换到3D模式（Cesium）
   * @default false
   */
  enableThreeD?: boolean;

  /**
   * 是否显示3D切换按钮
   * @description 控制是否在工具栏显示2D/3D切换按钮
   * @default false
   */
  showThreeDButton?: boolean;

  /**
   * 是否默认启用地形
   * @description 在3D模式下，控制是否显示立体地形效果
   * @default false
   */
  enableTerrain?: boolean;

  /**
   * 测量工具提示文字配置
   * @description 自定义测量工具中显示的单位文字和标签文字
   * @default { radius: "半径", diameter: "直径" }
   */
  tooltipTexts?: IMeasurementTooltipTexts;

  /**
   * 相机方向角度（3D模式）
   * @description 方向角度（弧度），0 = 北向，Math.PI/2 = 东向，Math.PI = 南向，3*Math.PI/2 = 西向
   * @default CESIUM_CONFIG.camera.defaultHeading (0)
   */
  heading?: number;

  /**
   * 相机俯仰角度（3D模式）
   * @description 俯仰角度（弧度），-Math.PI/2 = 垂直向下，0 = 水平视角，Math.PI/2 = 垂直向上
   * @default CESIUM_CONFIG.camera.defaultPitch (-Math.PI/2)
   */
  pitch?: number;

  /**
   * 相机翻滚角度（3D模式）
   * @description 翻滚角度（弧度），通常保持为0，表示相机不翻滚
   * @default CESIUM_CONFIG.camera.defaultRoll (0)
   */
  roll?: number;

  /**
   * 地图滤镜类型
   * @description 控制2D地图的滤镜效果，"normal"为正常，"sepia"为怀旧效果
   * @default "normal"
   */
  mapFilter?: "normal" | "sepia";

  /**
   * 是否显示滤镜控制按钮
   * @description 控制是否在工具栏显示滤镜切换按钮（仅2D模式）
   * @default true
   */
  showFilterControl?: boolean;

  /**
   * 是否显示重置视角按钮
   * @description 控制是否在工具栏显示重置视角按钮
   * @default true
   */
  showResetButton?: boolean;
};
