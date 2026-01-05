/**
 * OpenLayers 2D地图工具函数
 */

import { FeatureType, getFeatureTypeDisplayName } from "../config";
import { FilterType, FILTER_CONFIGS, TileLoadFunction } from "./types";

/**
 * 识别要素类型
 */
export const identifyFeatureType = (
  feature: any,
  layer: any
): { type: FeatureType; data?: any; clusteredFeatures?: any[] } => {
  if (!feature || !layer) {
    return { type: FeatureType.UNKNOWN };
  }

  try {
    // 获取图层ID
    const layerId = layer.get("id") || "";

    // 检查是否是聚合要素（只有当聚合数量大于1时才认为是聚合点）
    const clusteredFeatures = feature.get("features");
    if (clusteredFeatures && clusteredFeatures.length > 1) {
      // 判断聚合点的类型
      if (layerId.includes("pipeline-points")) {
        return {
          type: FeatureType.CLUSTER_POINT,
          data: {
            clusterSize: clusteredFeatures.length,
            layerType: "pipeline-points",
          },
          clusteredFeatures,
        };
      }
      return {
        type: FeatureType.CLUSTER_POINT,
        data: {
          clusterSize: clusteredFeatures.length,
          layerType: "unknown",
        },
        clusteredFeatures,
      };
    }

    // 如果是聚合图层中的单个要素，获取原始要素进行处理
    let actualFeature = feature;
    if (clusteredFeatures && clusteredFeatures.length === 1) {
      actualFeature = clusteredFeatures[0];
      console.log("检测到聚合图层中的单个要素，获取原始要素进行处理");
    }

    // 根据图层ID识别类型
    if (layerId.includes("pipeline-points")) {
      return {
        type: FeatureType.PIPE_POINT,
        data: actualFeature.getProperties(),
      };
    }

    if (layerId.includes("pipeline-lines")) {
      return {
        type: FeatureType.PIPE_LINE,
        data: actualFeature.getProperties(),
      };
    }

    // 检查要素属性来识别测量类型
    const properties = actualFeature.getProperties();

    if (properties.measurementType) {
      switch (properties.measurementType) {
        case "distance":
          return { type: FeatureType.MEASUREMENT_DISTANCE, data: properties };
        case "area":
          return { type: FeatureType.MEASUREMENT_AREA, data: properties };
        case "circle":
          return { type: FeatureType.MEASUREMENT_CIRCLE, data: properties };
      }
    }

    // 检查要素的几何类型和属性
    const geometry = actualFeature.getGeometry();
    if (geometry) {
      const geometryType = geometry.getType();

      // 根据属性标识识别类型
      if (properties.featureType) {
        switch (properties.featureType) {
          case "custom_point":
            return { type: FeatureType.CUSTOM_POINT, data: properties };
          case "custom_line":
            return { type: FeatureType.CUSTOM_LINE, data: properties };
          case "marker":
            return { type: FeatureType.MARKER_POINT, data: properties };
          case "track":
            return { type: FeatureType.TRACK_LINE, data: properties };
          case "area":
            return { type: FeatureType.AREA_POLYGON, data: properties };
        }
      }

      // 根据图层zIndex和几何类型推断
      const zIndex = layer.getZIndex() || 0;

      if (geometryType === "Point") {
        if (zIndex === 3) {
          // markersLayer的zIndex
          return { type: FeatureType.MARKER_POINT, data: properties };
        }
        return { type: FeatureType.CUSTOM_POINT, data: properties };
      }

      if (geometryType === "LineString" || geometryType === "MultiLineString") {
        if (zIndex === 2) {
          // tracksLayer的zIndex
          return { type: FeatureType.TRACK_LINE, data: properties };
        }
        return { type: FeatureType.CUSTOM_LINE, data: properties };
      }

      if (geometryType === "Polygon" || geometryType === "MultiPolygon") {
        if (zIndex === 1) {
          // areasLayer的zIndex
          return { type: FeatureType.AREA_POLYGON, data: properties };
        }
        return { type: FeatureType.MEASUREMENT_AREA, data: properties };
      }

      if (geometryType === "Circle") {
        return { type: FeatureType.MEASUREMENT_CIRCLE, data: properties };
      }
    }

    // 默认返回未知类型
    return { type: FeatureType.UNKNOWN, data: properties };
  } catch (error) {
    console.error("识别要素类型时出错:", error);
    return { type: FeatureType.UNKNOWN };
  }
};

/**
 * 为要素设置类型标识
 */
export const setFeatureType = (
  feature: any,
  type: FeatureType,
  additionalData?: any
): void => {
  if (!feature) return;

  try {
    // 设置要素类型
    feature.set("featureType", type);

    // 根据类型设置特定标识
    switch (type) {
      case FeatureType.MEASUREMENT_DISTANCE:
        feature.set("measurementType", "distance");
        break;
      case FeatureType.MEASUREMENT_AREA:
        feature.set("measurementType", "area");
        break;
      case FeatureType.MEASUREMENT_CIRCLE:
        feature.set("measurementType", "circle");
        break;
      case FeatureType.CUSTOM_POINT:
        feature.set("featureType", "custom_point");
        break;
      case FeatureType.CUSTOM_LINE:
        feature.set("featureType", "custom_line");
        break;
      case FeatureType.MARKER_POINT:
        feature.set("featureType", "marker");
        break;
      case FeatureType.TRACK_LINE:
        feature.set("featureType", "track");
        break;
      case FeatureType.AREA_POLYGON:
        feature.set("featureType", "area");
        break;
    }

    // 设置附加数据
    if (additionalData) {
      Object.keys(additionalData).forEach((key) => {
        feature.set(key, additionalData[key]);
      });
    }

    // 设置创建时间戳
    feature.set("createTime", new Date().toISOString());

    console.log(`要素类型已设置: ${getFeatureTypeDisplayName(type)}`);
  } catch (error) {
    console.error("设置要素类型时出错:", error);
  }
};

/**
 * 创建带滤镜的瓦片加载函数
 */
export const createFilteredTileLoadFunction = (
  filter: string
): TileLoadFunction => {
  return (imageTile: any, src: string) => {
    if (!src) return;

    const img = new Image();
    img.setAttribute("crossOrigin", "anonymous");

    img.onload = () => {
      try {
        const canvas = document.createElement("canvas");
        const w = img.width;
        const h = img.height;
        canvas.width = w;
        canvas.height = h;
        const context = canvas.getContext("2d");

        const tileImage: any = imageTile?.getImage
          ? imageTile.getImage()
          : null;
        if (!context || !tileImage) {
          console.warn("无法获取 canvas context 或 tile image，使用原始图像");
          if (tileImage) tileImage.src = src;
          return;
        }

        // 应用滤镜
        context.filter = filter;

        // 绘制原始图像到 Canvas 上
        context.drawImage(img, 0, 0, w, h);

        // 设置处理后的图像
        tileImage.src = canvas.toDataURL("image/png");
      } catch (error) {
        console.warn("滤镜处理失败，使用原始图像:", error);
        const tileImage: any = imageTile?.getImage
          ? imageTile.getImage()
          : null;
        if (tileImage) tileImage.src = src;
      }
    };

    img.onerror = () => {
      // 图像加载失败时使用透明图片
      const tileImage: any = imageTile?.getImage ? imageTile.getImage() : null;
      if (tileImage) {
        tileImage.src =
          "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==";
      }
    };

    img.src = src;
  };
};

/**
 * 获取当前滤镜类型
 */
export const getCurrentFilter = (): FilterType => {
  return currentFilter;
};

// 当前滤镜状态
let currentFilter: FilterType = FilterType.NORMAL;

/**
 * 设置当前滤镜
 */
export const setCurrentFilter = (filter: FilterType): void => {
  currentFilter = filter;
};
