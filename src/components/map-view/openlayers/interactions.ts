/**
 * OpenLayers 2D地图交互功能
 */

import { Message } from "@arco-design/web-vue";
import {
  FeatureType,
  getFeatureTypeDisplayName,
  type MapClickData,
} from "../config";
import { identifyFeatureType } from "./utils";

/**
 * 处理地图点击事件
 */
export const handleMapClick = async (
  event: any,
  map: any
): Promise<MapClickData> => {
  const { toLonLat } = await import("ol/proj");

  const coordinate = event.coordinate;
  const lonLat = toLonLat(coordinate);

  // 检查是否点击了要素
  const clickResult = map.forEachFeatureAtPixel(
    event.pixel,
    (feature: any, layer: any) => {
      return { feature, layer };
    }
  );

  let featureType = FeatureType.UNKNOWN;
  let featureData: any = undefined;
  let clusteredFeatures: any[] = [];
  const info: { key: string; value: any }[] = [];

  if (clickResult) {
    const { feature, layer } = clickResult;
    const identifyResult = identifyFeatureType(feature, layer);

    featureType = identifyResult.type;
    featureData = identifyResult.data;
    clusteredFeatures = identifyResult.clusteredFeatures || [];

    // 构建要素信息 - 对于聚合图层中的单个要素，使用原始要素的属性
    let propertiesSource = feature;
    const features = feature.get("features");
    if (features && features.length === 1) {
      propertiesSource = features[0];
      console.log("使用聚合图层中单个要素的属性");
    }

    const properties = propertiesSource.getProperties();
    Object.keys(properties).forEach((key) => {
      if (
        key !== "geometry" &&
        key !== "features" && // 排除聚合要素列表
        properties[key] !== null &&
        properties[key] !== undefined
      ) {
        info.push({
          key,
          value: properties[key],
        });
      }
    });

    // 如果是聚合点，添加聚合信息
    if (
      featureType === FeatureType.CLUSTER_POINT &&
      clusteredFeatures.length > 0
    ) {
      info.unshift({
        key: "聚合数量",
        value: clusteredFeatures.length,
      });
      info.unshift({
        key: "要素类型",
        value: "聚合点",
      });
    } else {
      // 添加要素类型信息
      info.unshift({
        key: "要素类型",
        value: getFeatureTypeDisplayName(featureType),
      });
    }
  } else {
    info.push({
      key: "要素类型",
      value: "无要素",
    });
    info.push({
      key: "坐标信息",
      value: `经度: ${lonLat[0].toFixed(6)}, 纬度: ${lonLat[1].toFixed(6)}`,
    });
  }

  const clickData: MapClickData = {
    coordinate,
    lonLat,
    featureType,
    featureData,
    info,
    clusteredFeatures:
      clusteredFeatures.length > 0 ? clusteredFeatures : undefined,
  };

  return clickData;
};

/**
 * 添加地图点击事件监听器
 */
export const addMapClickHandler = (map: any, emit: any) => {
  // 添加点击事件
  map.on("click", async (event: any) => {
    try {
      const clickData = await handleMapClick(event, map);

      emit("map-click", clickData);

      // 控制台输出详细信息
      console.log("地图点击事件:", {
        坐标: clickData.coordinate,
        经纬度: clickData.lonLat,
        要素类型: getFeatureTypeDisplayName(clickData.featureType),
        要素类型代码: clickData.featureType,
        要素数据: clickData.featureData,
        聚合要素: clickData.clusteredFeatures?.length || 0,
        详细信息: clickData.info,
      });
    } catch (error) {
      console.error("处理地图点击事件时出错:", error);
      // 降级处理：发射基本的点击事件
      const { toLonLat } = await import("ol/proj");
      const coordinate = event.coordinate;
      const lonLat = toLonLat(coordinate);
      emit("map-click", {
        coordinate,
        lonLat,
        featureType: FeatureType.UNKNOWN,
        info: [{ key: "错误", value: "处理点击事件时出错" }],
      });
    }
  });
};
