/**
 * Cesium 3D地图交互功能
 */

import { Message } from "@arco-design/web-vue";
import * as Cesium from "cesium";
import {
  FeatureType,
  getFeatureTypeDisplayName,
  type MapClickData3D,
} from "../config";
import { identifyFeatureType } from "./utils";

/**
 * 处理3D地图点击事件
 */
export const handleMapClick = async (
  event: any,
  viewer: any,
  emit: any
): Promise<MapClickData3D> => {
  const pickedObject = viewer.scene.pick(event.position);
  const coordinate = [event.position.x, event.position.y];

  let lonLat = [0, 0];
  let cartesian = null;

  // 获取点击位置的地理坐标
  try {
    const ellipsoid = viewer.scene.globe.ellipsoid;
    cartesian = viewer.camera.pickEllipsoid(event.position, ellipsoid);
    if (cartesian) {
      const cartographic = ellipsoid.cartesianToCartographic(cartesian);
      lonLat = [
        Cesium.Math.toDegrees(cartographic.longitude),
        Cesium.Math.toDegrees(cartographic.latitude),
      ];
    }
  } catch (error) {
    console.warn("获取点击位置地理坐标失败:", error);
  }

  let featureType = FeatureType.UNKNOWN;
  let featureData: any = undefined;
  let clusteredFeatures: any[] = [];
  const info: { key: string; value: any }[] = [];

  if (pickedObject && pickedObject.id) {
    const entity = pickedObject.id;
    const identification = identifyFeatureType(entity);

    featureType = identification.type;
    featureData = identification.data;
    clusteredFeatures = identification.clusteredFeatures || [];

    // 构建信息数组
    if (featureData) {
      Object.keys(featureData).forEach((key) => {
        if (featureData[key] !== undefined && featureData[key] !== null) {
          info.push({
            key,
            value: featureData[key],
          });
        }
      });
    }

    // 触发特定类型的事件
    if (featureType === FeatureType.CLUSTER_POINT) {
      emit("cluster-click", {
        coordinate,
        lonLat,
        cartesian,
        featureType,
        featureData,
        info,
        clusteredFeatures,
      });
    } else if (featureType === FeatureType.MARKER_POINT) {
      emit("marker-click", {
        coordinate,
        lonLat,
        cartesian,
        featureType,
        featureData,
        info,
      });
    } else if (featureType !== FeatureType.UNKNOWN) {
      emit("feature-click", {
        coordinate,
        lonLat,
        cartesian,
        featureType,
        featureData,
        info,
      });
    }
  }
  // 检查是否点击了3D Tiles要素
  else if (pickedObject instanceof Cesium.Cesium3DTileFeature) {
    console.log("点击了3D Tiles要素");

    const properties: any = {};

    // 获取3D Tiles要素的所有属性
    try {
      const propertyIds = pickedObject.getPropertyIds();

      if (propertyIds && propertyIds.length > 0) {
        for (const propertyId of propertyIds) {
          const propertyValue = pickedObject.getProperty(propertyId);
          properties[propertyId] = propertyValue;
        }
      }

      console.log("3D Tiles属性:", properties);

      // 检查是否包含管网id属性
      if (properties.id) {
        // 识别为管线
        featureType = FeatureType.PIPE_LINE;

        // 将id映射为gxbm，保持与2D一致
        featureData = {
          ...properties,
          gxbm: properties.id?.replace("_", ""),
        };

        // 构建信息数组
        Object.keys(properties).forEach((key) => {
          if (properties[key] !== undefined && properties[key] !== null) {
            info.push({
              key,
              value: properties[key],
            });
          }
        });

        console.log("3D管线识别完成，编码:", properties.id);
      }
    } catch (error) {
      console.error("获取3D Tiles属性失败:", error);
    }
  }

  const clickData: MapClickData3D = {
    coordinate,
    lonLat,
    cartesian,
    featureType,
    featureData,
    info,
    clusteredFeatures,
  };

  return clickData;
};

/**
 * 添加地图点击事件监听器
 */
export const addMapClickHandler = (viewer: any, emit: any) => {
  // 添加点击事件
  viewer.screenSpaceEventHandler.setInputAction(async (event: any) => {
    try {
      // 使用新的点击事件处理方法
      const clickData = await handleMapClick(event, viewer, emit);

      // 发射点击事件，包含详细的类型信息
      emit("map-click", clickData);

      // 控制台输出详细信息
      console.log("🎯 3D地图点击事件:", {
        屏幕坐标: clickData.coordinate,
        经纬度: clickData.lonLat,
        要素类型: getFeatureTypeDisplayName(clickData.featureType),
        要素类型代码: clickData.featureType,
        要素数据: clickData.featureData,
        聚合要素: clickData.clusteredFeatures?.length || 0,
        详细信息: clickData.info,
      });
    } catch (error) {
      console.error("❌ 处理3D地图点击事件时出错:", error);
      // 降级处理：发射基本的点击事件
      const coordinate = [event.position.x, event.position.y];
      let lonLat = [0, 0];

      try {
        const ellipsoid = viewer.scene.globe.ellipsoid;
        const cartesian = viewer.camera.pickEllipsoid(
          event.position,
          ellipsoid
        );
        if (cartesian) {
          const cartographic = ellipsoid.cartesianToCartographic(cartesian);
          lonLat = [
            Cesium.Math.toDegrees(cartographic.longitude),
            Cesium.Math.toDegrees(cartographic.latitude),
          ];
        }
      } catch (coordError) {
        console.warn("获取坐标失败:", coordError);
      }

      emit("map-click", {
        coordinate,
        lonLat,
        cartesian: null,
        featureType: FeatureType.UNKNOWN,
        info: [{ key: "错误", value: "处理点击事件时出错" }],
        clusteredFeatures: [],
      });
    }
  }, Cesium.ScreenSpaceEventType.LEFT_CLICK);

  console.log("🎯 3D地图点击事件处理已启用");
};
