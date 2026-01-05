/**
 * 瓦片服务配置
 * 包含各种底图和业务图层的瓦片服务地址
 * 注意：矢量图层服务地址由调用侧通过 loadVectorLayer 方法传入
 */
export const TILE_SERVICES = {};

/**
 * Cesium 3D地图配置
 * 用于配置Cesium 3D地图的各种参数和服务
 */
export const CESIUM_CONFIG = {
  /**
   * Cesium Ion访问令牌
   * 用于访问Cesium Ion提供的在线地形、影像等服务
   * 需要在Cesium Ion官网注册获取
   */
  ionToken:
    "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJqdGkiOiIwNjgzZDMzZi1mNGQ1LTQzZjItOTg0OC02OTU0NzNlZWVjZTYiLCJpZCI6Mjc5NjU2LCJpYXQiOjE3NDA3MTA3MjR9.ibywohFhqk7dJJk5F81Hc8ZSdxCmb1svxP8kTKmSPV4",

  /**
   * cesium 静态资源地址
   */
  cesiumBaseUrl: "https://oss.lshywater.cn/static/cesium",
  /**
   * 地形配置
   * 控制3D地形的显示和相关参数
   */
  terrain: {
    /**
     * 是否默认启用地形
     * true: 显示立体地形效果
     * false: 平面地图显示
     */
    enableByDefault: true,

    /**
     * 地形服务配置
     * 定义地形数据的来源和渲染参数
     */
    provider: {
      /**
       * 地形服务URL
       * Cesium提供的全球地形数据服务
       */
      url: "https://assets.cesium.com/terrain/world",

      /**
       * 是否请求水体遮罩
       * 用于在地形上显示水体效果
       */
      requestWaterMask: true,

      /**
       * 是否请求顶点法线
       * 用于改善光照效果，使地形更立体
       */
      requestVertexNormals: true,
    },
  },

  /**
   * 默认相机视角配置
   * 用于设置3D地图的初始视角和重置视角
   */
  camera: {
    /**
     * 方向角度（弧度）
     * 0 = 北向，Math.PI/2 = 东向，Math.PI = 南向，3*Math.PI/2 = 西向
     * 默认为0（北向）
     */
    defaultHeading: 0,

    /**
     * 俯仰角度（弧度）
     * -Math.PI/2 = 垂直向下（类似2D视角）
     * 0 = 水平视角
     * Math.PI/2 = 垂直向上
     * 默认为-Math.PI/2（垂直向下，类似2D视角）
     */
    defaultPitch: -Math.PI / 2,

    /**
     * 翻滚角度（弧度）
     * 通常保持为0，表示相机不翻滚
     */
    defaultRoll: 0,
  },
};

/**
 * OpenLayers 2D地图配置
 * 保留特定于2D地图的配置（如果有的话）
 */
export const OL_CONFIG = {
  // 如果将来需要2D地图特有的配置，可以在这里添加
};

/**
 * 测量工具配置
 * 用于配置距离、面积、圆形测量工具的样式和行为
 */
export const MEASUREMENT_CONFIG = {
  /**
   * 测量图层样式配置
   * 定义测量结果在地图上的显示样式
   */
  layerStyle: {
    /**
     * 填充样式
     * 用于面积和圆形测量的内部填充
     */
    fill: {
      color: "rgba(0, 123, 255, 0.3)", // 半透明蓝色填充，提高可见性
    },
    /**
     * 边框样式
     * 用于所有测量结果的边框显示
     */
    stroke: {
      color: "#ff0000", // 红色边框，与2D效果保持一致
      width: 4, // 边框宽度（像素），增加到4px提高3D可见性
    },
    /**
     * 点标记样式
     * 用于距离测量的节点标记
     */
    image: {
      radius: 7, // 圆点半径（像素）
      fillColor: "#ffcc33", // 填充颜色（橙黄色）
    },
    /**
     * 图层层级
     * 数值越大，显示层级越高
     */
    zIndex: 16,
  },

  /**
   * 绘制时的样式配置
   * 定义正在绘制过程中的临时样式
   */
  drawStyle: {
    /**
     * 绘制时的填充样式
     * 半透明红色，用于实时预览
     */
    fill: {
      color: "rgba(221, 0, 0, 0.2)",
    },
    /**
     * 绘制时的边框样式
     * 虚线蓝色边框，便于区分正在绘制的内容
     */
    stroke: {
      color: "rgba(0, 200, 255, 0.5)", // 半透明蓝色
      lineDash: [10, 10], // 虚线样式：10px实线，10px空白
      width: 2, // 线条宽度
    },
    /**
     * 绘制时的点标记样式
     * 用于显示绘制过程中的点击位置
     */
    image: {
      radius: 5, // 圆点半径
      strokeColor: "rgba(0, 200, 255, 0.7)", // 边框颜色
      fillColor: "rgba(255, 255, 255, 0.2)", // 填充颜色
    },
  },

  /**
   * 提示框样式配置
   * 定义测量过程中和结果显示的tooltip样式
   */
  tooltipStyle: {
    background: "rgba(0, 0, 0, 0.5)", // 半透明黑色背景
    borderRadius: "4px", // 圆角边框
    color: "white", // 白色文字
    padding: "4px 8px", // 内边距
    opacity: "0.7", // 透明度
    whiteSpace: "nowrap", // 不换行
    fontSize: "12px", // 字体大小
  },

  /**
   * 测量提示文本配置
   * 定义测量过程中的帮助文本（已弃用）
   * 注：当前版本已移除帮助提示功能
   */
  helpMessages: {
    distance: {
      start: "请点击开始测距",
      continue: "继续点击测量距离，双击结束或点击完成按钮",
    },
    area: {
      start: "请点击开始测面",
      continue: "继续点击测量面积，双击结束或点击完成按钮",
    },
  },
};

/**
 * 通用地图配置
 * 定义地图组件的通用参数和默认值
 * 包含2D和3D地图的统一配置
 */
export const MAP_CONFIG = {
  /**
   * 图层切换的缩放级别阈值
   * 用于控制管点和管线等图层的显示切换
   */
  layerSwitchZoom: 13,

  /**
   * 默认地图类型
   * "2d": OpenLayers 2D地图
   * "3d": Cesium 3D地图
   */
  defaultMapType: "2d",

  /**
   * 默认地图中心点坐标
   * 格式：[经度, 纬度]
   * 使用WGS84地理坐标系统
   * 适用于2D和3D地图
   */
  defaultCenter: [103.577482, 29.451605],

  /**
   * 默认缩放级别
   * 数值越大，地图显示越详细
   * 通常范围在8-18之间
   * 适用于2D和3D地图
   */
  defaultZoom: 15,

  /**
   * 最小缩放级别（统一配置）
   * 2D地图：设置为8以保证合理的视野范围
   * 3D地图：设置为8以控制最小缩放距离
   * 值越小，可缩小程度越大
   */
  minZoom: 2,

  /**
   * 最大缩放级别（统一配置）
   * 限制用户可以放大的最大程度
   * 防止超出瓦片服务的支持范围
   * 适用于2D和3D地图
   */
  maxZoom: 24,

  /**
   * 地图投影坐标系（统一配置）
   * Web墨卡托投影，适用于Web地图显示
   * 2D和3D地图使用相同的投影系统
   */
  projection: "EPSG:3857",

  /**
   * 跨域设置（统一配置）
   * 允许从不同域名加载瓦片资源
   * "anonymous": 匿名跨域请求
   * 适用于2D和3D地图的瓦片加载
   */
  crossOrigin: "anonymous",

  /**
   * 版权信息文本（统一配置）
   * 显示在地图上的版权声明
   * 适用于2D和3D地图
   */
  creditText: "地图标注服务",

  /**
   * 是否启用缩放控件
   * true: 显示+/-缩放按钮
   * false: 隐藏缩放控件
   */
  enableZoomControl: true,

  /**
   * 是否启用全屏控件
   * true: 显示全屏按钮
   * false: 隐藏全屏控件
   */
  enableFullscreenControl: true,

  /**
   * 标记点默认样式配置
   * 用于自定义标记点的默认显示样式
   */
  defaultMarkerStyle: {
    fillColor: "#3080ff", // 填充颜色（蓝色）
    strokeColor: "#ffffff", // 边框颜色（白色）
    strokeWidth: 2, // 边框宽度
    radius: 8, // 圆点半径
    fillOpacity: 0.8, // 填充透明度
  },
};

/**
 * 地图要素类型枚举
 * 用于统一识别2D和3D地图中的不同要素类型
 */
export enum FeatureType {
  PIPE_POINT = "pipe_point", // 管点
  PIPE_LINE = "pipe_line", // 管线
  CUSTOM_POINT = "custom_point", // 自定义点
  CUSTOM_LINE = "custom_line", // 自定义线
  MEASUREMENT_DISTANCE = "measurement_distance", // 测量距离线
  MEASUREMENT_AREA = "measurement_area", // 测量面积
  MEASUREMENT_CIRCLE = "measurement_circle", // 测量圆形
  CLUSTER_POINT = "cluster_point", // 聚合点
  MARKER_POINT = "marker_point", // 标记点
  TRACK_LINE = "track_line", // 轨迹线
  AREA_POLYGON = "area_polygon", // 区域多边形
  UNKNOWN = "unknown", // 未知类型
}

/**
 * 2D地图点击事件数据接口
 */
export interface MapClickData2D {
  coordinate: number[]; // 像素坐标
  lonLat: number[]; // 经纬度坐标
  featureType: FeatureType;
  featureData?: any;
  info: { key: string; value: any }[];
  clusteredFeatures?: any[]; // 聚合要素的子要素列表
}

/**
 * 3D地图点击事件数据接口
 */
export interface MapClickData3D {
  coordinate: number[]; // 屏幕坐标
  lonLat: number[]; // 经纬度坐标
  cartesian: any; // Cesium Cartesian3 坐标
  featureType: FeatureType;
  featureData?: any;
  info: { key: string; value: any }[];
  clusteredFeatures?: any[]; // 聚合要素的子要素列表
}

/**
 * 通用地图点击事件数据接口（兼容2D和3D）
 */
export interface MapClickData {
  coordinate: number[];
  lonLat: number[];
  cartesian?: any; // 仅3D地图有此属性
  featureType: FeatureType;
  featureData?: any;
  info: { key: string; value: any }[];
  clusteredFeatures?: any[];
}

/**
 * 要素类型的中文显示名称映射
 */
export const FEATURE_TYPE_DISPLAY_NAMES: Record<FeatureType, string> = {
  [FeatureType.PIPE_POINT]: "管点",
  [FeatureType.PIPE_LINE]: "管线",
  [FeatureType.CUSTOM_POINT]: "自定义点",
  [FeatureType.CUSTOM_LINE]: "自定义线",
  [FeatureType.MEASUREMENT_DISTANCE]: "测量距离",
  [FeatureType.MEASUREMENT_AREA]: "测量面积",
  [FeatureType.MEASUREMENT_CIRCLE]: "测量圆形",
  [FeatureType.CLUSTER_POINT]: "聚合点",
  [FeatureType.MARKER_POINT]: "标记点",
  [FeatureType.TRACK_LINE]: "轨迹线",
  [FeatureType.AREA_POLYGON]: "区域多边形",
  [FeatureType.UNKNOWN]: "未知要素",
};

/**
 * 获取要素类型的中文显示名称
 */
export const getFeatureTypeDisplayName = (type: FeatureType): string => {
  return (
    FEATURE_TYPE_DISPLAY_NAMES[type] ||
    FEATURE_TYPE_DISPLAY_NAMES[FeatureType.UNKNOWN]
  );
};

// 定义一个zoom级别到高度的映射表
export const zoomLevelsMap = [
  25000000, // Zoom 0 (能清晰看到整个地球，比之前的2.6亿小很多)
  12500000, // Zoom 1
  6000000, // Zoom 2
  3000000, // Zoom 3
  1500000, // Zoom 4
  750000, // Zoom 5
  380000, // Zoom 6
  190000, // Zoom 7
  95000, // Zoom 8
  48000, // Zoom 9
  24000, // Zoom 10
  12000, // Zoom 11
  6000, // Zoom 12
  3000, // Zoom 13
  1500, // Zoom 14
  1000, // Zoom 15
  750, // Zoom 16
  600, // Zoom 17
  500, // Zoom 18 (非常近的街道/建筑级别)
  150, // Zoom 19 (超近细节，可能看到汽车等)
];

/**
 * 根据缩放级别从高度数组中获取对应的高度值
 * @param zoomLevel 缩放级别
 * @param mapArray 高度数组
 * @returns 对应的高度值
 */
export const getAltitudeFromZoomArray = (
  zoomLevel: number,
  mapArray: number[]
): number => {
  // 确保zoomLevel在有效范围内
  zoomLevel = Math.max(0, Math.min(mapArray.length - 1, zoomLevel));
  return mapArray[zoomLevel];
};
