import { MAP_CONFIG } from "./config";

// 注意：TILE_SERVICES.pointMvtTiles 和 TILE_SERVICES.lineMvtTiles 已从 config.ts 中移除
// 如果需要使用MVT图层，请通过调用侧的 loadMvtLayer 方法加载
// 此文件中的功能已废弃，仅保留 cleanupEnhancedOpenLayersCluster 用于清理

/**
 * 增强聚合管理器
 */
class EnhancedOpenLayersClusterManager {
  public map: any;
  public pointSource: any;
  public pointLayer: any;
  public lineSource: any;
  public lineLayer: any;
  public isPointLoaded: boolean;
  public isLineLoaded: boolean;
  public styleClasses: any;
  public managerId: string;
  public clusterConfig: {
    distance: number;
    minDistance: number;
    maxDistance: number;
    thresholds: Array<{ zoom: number; distance: number }>;
  };

  constructor(map: any, managerId: string) {
    this.map = map;
    this.managerId = managerId;
    this.pointSource = null;
    this.pointLayer = null;
    this.lineSource = null;
    this.lineLayer = null;
    this.isPointLoaded = false;
    this.isLineLoaded = false;

    // 预加载样式类
    this.styleClasses = null;

    // 聚合配置
    this.clusterConfig = {
      distance: 60, // 聚合距离（像素）
      minDistance: 3, // 最小聚合距离，大幅减小以支持更精细的分散
      maxDistance: 200, // 最大聚合距离，增加以支持更小缩放级别
      thresholds: [
        // 缩放级别对应的聚合距离 - 支持负值和更小级别
        { zoom: -2, distance: 200 }, // 极小缩放，大聚合距离
        { zoom: -1, distance: 180 },
        { zoom: 0, distance: 160 },
        { zoom: 1, distance: 150 },
        { zoom: 2, distance: 140 },
        { zoom: 3, distance: 130 },
        { zoom: 4, distance: 125 },
        { zoom: 5, distance: 120 },
        { zoom: 6, distance: 115 },
        { zoom: 7, distance: 110 },
        { zoom: 8, distance: 100 },
        { zoom: 9, distance: 90 },
        { zoom: 10, distance: 80 },
        { zoom: 11, distance: 70 },
        { zoom: 12, distance: 60 },
        { zoom: 13, distance: 50 },
        { zoom: 14, distance: 40 },
        { zoom: 15, distance: 30 },
        { zoom: 16, distance: 25 },
        { zoom: 17, distance: 20 },
        { zoom: 18, distance: 15 },
        { zoom: 19, distance: 12 },
        { zoom: 20, distance: 8 },
        { zoom: 21, distance: 6 },
        { zoom: 22, distance: 4 },
        { zoom: 23, distance: 3 },
        { zoom: 24, distance: 3 }, // 最高缩放级别，几乎不聚合
      ],
    };
  }

  /**
   * 预加载样式类
   */
  async preloadStyleClasses(): Promise<void> {
    if (!this.styleClasses) {
      const { Style, Stroke, Circle, Fill, Text } = await import("ol/style");
      this.styleClasses = { Style, Stroke, Circle, Fill, Text };
    }
  }

  /**
   * 创建线条样式
   */
  createLineStyle(): any {
    const { Style, Stroke } = this.styleClasses;

    return new Style({
      stroke: new Stroke({
        color: "#00bcd4",
        width: 3,
        lineCap: "round",
        lineJoin: "round",
      }),
    });
  }

  /**
   * 获取聚合样式（同步版本）
   */
  getClusterStyle(feature: any): any {
    // 安全校验：确保feature是有效的要素对象
    if (!feature || typeof feature.get !== "function") {
      return null; // 或者返回一个完全透明的样式
    }

    // MVT聚合要素通常包含一个`count`属性来表示聚合数量。
    // 我们将检查`count`属性，如果不存在则默认为1。
    const size = feature.get("count") || feature.get("point_count") || 1;

    if (size === 1) {
      // 单个点的样式
      return this.createSinglePointStyle();
    } else {
      // 聚合点的样式
      return this.createClusterPointStyle(size);
    }
  }

  /**
   * 创建单个点样式
   */
  createSinglePointStyle(): any {
    const { Style, Circle, Fill, Stroke } = this.styleClasses;

    return new Style({
      image: new Circle({
        radius: 8,
        fill: new Fill({
          color: "#ffeb3b", // 亮黄色
        }),
        stroke: new Stroke({
          color: "#f57f17", // 深黄色边框
          width: 2,
        }),
      }),
    });
  }

  /**
   * 创建聚合点样式
   */
  createClusterPointStyle(size: number): any {
    const { Style, Circle, Fill, Stroke, Text } = this.styleClasses;

    // 根据聚合数量确定颜色和大小
    let color, textColor, radius;

    if (size < 5) {
      color = "#ff9800"; // 橙色
      textColor = "#fff";
      radius = 18;
    } else if (size < 15) {
      color = "#ff5722"; // 深橙色
      textColor = "#fff";
      radius = 22;
    } else if (size < 30) {
      color = "#f44336"; // 红色
      textColor = "#fff";
      radius = 26;
    } else if (size < 50) {
      color = "#e91e63"; // 深红色
      textColor = "#fff";
      radius = 30;
    } else {
      color = "#9c27b0"; // 紫色
      textColor = "#fff";
      radius = 34;
    }

    return new Style({
      image: new Circle({
        radius: radius,
        fill: new Fill({
          color: color,
        }),
        stroke: new Stroke({
          color: "#fff",
          width: 3,
        }),
      }),
      text: new Text({
        text: size.toString(),
        font: "bold 14px Arial",
        fill: new Fill({
          color: textColor,
        }),
        stroke: new Stroke({
          color: "#000",
          width: 2,
        }),
      }),
    });
  }

  /**
   * 设置缩放监听器
   */
  setupZoomListener(clusterSource: any): void {
    const view = this.map.getView();

    view.on("change:resolution", () => {
      const zoom = view.getZoom();
      const newDistance = this.getDistanceForZoom(zoom);

      if (clusterSource.getDistance() !== newDistance) {
        clusterSource.setDistance(newDistance);
        console.log(
          `🔍 缩放级别 ${zoom.toFixed(1)}, 聚合距离: ${newDistance}px (${
            this.managerId
          })`
        );

        // 强制刷新图层样式
        if (this.pointLayer) {
          this.pointLayer.getSource().changed();
        }
      }
    });
  }

  /**
   * 根据缩放级别获取聚合距离
   */
  getDistanceForZoom(zoom: number): number {
    // 在极高缩放级别（22+）时进一步减小聚合距离
    if (zoom >= 22) {
      return Math.max(3, 25 - zoom); // 级别22返回3px，级别23返回2px，级别24及以上返回1px
    }

    // 从高缩放级别开始查找
    for (let i = this.clusterConfig.thresholds.length - 1; i >= 0; i--) {
      if (zoom >= this.clusterConfig.thresholds[i].zoom) {
        return this.clusterConfig.thresholds[i].distance;
      }
    }
    return this.clusterConfig.maxDistance;
  }

  /**
   * 显示管点图层
   */
  showPointLayer(): void {
    if (this.pointLayer) {
      this.pointLayer.setVisible(true);
      console.log(`📍 增强管点图层已显示 (${this.managerId})`);
    }
  }

  /**
   * 隐藏管点图层
   */
  hidePointLayer(): void {
    if (this.pointLayer) {
      this.pointLayer.setVisible(false);
      console.log(`📍 增强管点图层已隐藏 (${this.managerId})`);
    }
  }

  /**
   * 显示管线图层
   */
  showLineLayer(): void {
    if (this.lineLayer) {
      this.lineLayer.setVisible(true);
      console.log(`🔗 增强管线图层已显示 (${this.managerId})`);
    }
  }

  /**
   * 隐藏管线图层
   */
  hideLineLayer(): void {
    if (this.lineLayer) {
      this.lineLayer.setVisible(false);
      console.log(`🔗 增强管线图层已隐藏 (${this.managerId})`);
    }
  }

  /**
   * 清除管点图层
   */
  clearPointLayer(): void {
    if (this.pointLayer) {
      try {
        this.map.removeLayer(this.pointLayer);
        console.log(`✅ 管点图层已从地图移除 (${this.managerId})`);
      } catch (error) {
        console.warn(`移除管点图层时出错 (${this.managerId}):`, error);
      }
      this.pointLayer = null;
    }
    if (this.pointSource) {
      try {
        this.pointSource.clear();
        console.log(`✅ 管点数据源已清空 (${this.managerId})`);
      } catch (error) {
        console.warn(`清空管点数据源时出错 (${this.managerId}):`, error);
      }
      this.pointSource = null;
    }
    this.isPointLoaded = false;
    console.log(`🗑️ 管点图层已清除 (${this.managerId})`);
  }

  /**
   * 清除管线图层
   */
  clearLineLayer(): void {
    if (this.lineLayer) {
      try {
        this.map.removeLayer(this.lineLayer);
        console.log(`✅ 管线图层已从地图移除 (${this.managerId})`);
      } catch (error) {
        console.warn(`移除管线图层时出错 (${this.managerId}):`, error);
      }
      this.lineLayer = null;
    }
    if (this.lineSource) {
      try {
        this.lineSource.clear();
        console.log(`✅ 管线数据源已清空 (${this.managerId})`);
      } catch (error) {
        console.warn(`清空管线数据源时出错 (${this.managerId}):`, error);
      }
      this.lineSource = null;
    }
    this.isLineLoaded = false;
    console.log(`🗑️ 管线图层已清除 (${this.managerId})`);
  }

  /**
   * 销毁图层
   */
  destroy(): void {
    this.clearPointLayer();
    this.clearLineLayer();
    this.styleClasses = null;
    console.log(`🗑️ 增强聚合图层已销毁 (${this.managerId})`);
  }
}

// 分别管理管点和管线的全局实例
let pointClusterManager: EnhancedOpenLayersClusterManager | null = null;
let lineClusterManager: EnhancedOpenLayersClusterManager | null = null;

/**
 * 切换增强OpenLayers聚合图层（兼容旧接口）
 */
export async function toggleEnhancedOpenLayersCluster(
  map: any,
  visible: boolean
): Promise<void> {
  if (!map) {
    console.warn("地图实例不存在");
    return;
  }

  try {
    if (visible === false) {
      // 隐藏所有图层
      if (pointClusterManager) {
        pointClusterManager.hidePointLayer();
      }
      if (lineClusterManager) {
        lineClusterManager.hideLineLayer();
      }
    } else {
      // 显示所有图层（功能已废弃，仅保留清理功能）
      console.warn(
        "增强聚合图层功能已废弃，请使用 loadMvtLayer 方法加载MVT图层"
      );
    }
  } catch (error) {
    console.error("切换增强OpenLayers聚合图层失败:", error);
    throw error;
  }
}

/**
 * 清理增强聚合系统
 */
export function cleanupEnhancedOpenLayersCluster(): void {
  if (pointClusterManager) {
    pointClusterManager.destroy();
    pointClusterManager = null;
  }
  if (lineClusterManager) {
    lineClusterManager.destroy();
    lineClusterManager = null;
  }
  console.log("所有增强聚合系统已清理");
}
