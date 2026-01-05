/**
 * 高亮功能管理模块
 * 负责地图要素的高亮显示和清除
 */

import type { Ref } from "vue";

/**
 * 高亮图层管理变量
 */
let highlightLayer: any = null;
let highlightDataSource3D: any = null;

/**
 * 初始化3D高亮数据源
 * @param mapInstance 地图实例引用
 */
export const init3DHighlightDataSource = async (
  mapInstance: Ref<any>
): Promise<void> => {
  if (highlightDataSource3D || !mapInstance.value) {
    return;
  }

  try {
    const Cesium = (window as any).Cesium || (await import("cesium"));

    // 创建高亮数据源
    highlightDataSource3D = new Cesium.CustomDataSource("highlight-datasource");

    // 将数据源添加到场景中
    await mapInstance.value.dataSources.add(highlightDataSource3D);

    console.log("✅ 3D高亮数据源初始化完成");
  } catch (error) {
    console.error("❌ 3D高亮数据源初始化失败:", error);
  }
};

/**
 * 2D高亮实现
 * @param features 要高亮的要素数组
 * @param style 高亮样式
 * @param mapInstance 地图实例引用
 */
export const highlightFeatures2D = async (
  features: any[],
  style: any,
  mapInstance: Ref<any>
): Promise<void> => {
  try {
    const { Feature } = await import("ol");
    const { Point, LineString, Polygon } = await import("ol/geom");
    const { Style, Stroke, Fill, Circle } = await import("ol/style");
    const { fromLonLat } = await import("ol/proj");
    const VectorLayer = await import("ol/layer/Vector");
    const VectorSource = await import("ol/source/Vector");

    // 创建高亮图层
    const highlightSource = new VectorSource.default();
    highlightLayer = new VectorLayer.default({
      source: highlightSource,
      zIndex: 999, // 确保在最顶层
    });

    mapInstance.value.addLayer(highlightLayer);

    // 处理每个要素
    features.forEach((geoJsonFeature) => {
      try {
        const geometry = geoJsonFeature.geometry;
        if (!geometry) return;

        let olGeometry: any = null;

        switch (geometry.type) {
          case "Point": {
            const coords = fromLonLat(geometry.coordinates);
            olGeometry = new Point(coords);
            break;
          }
          case "LineString":
            {
              const lineCoords = geometry.coordinates.map((coord: any) =>
                fromLonLat(coord)
              );
              olGeometry = new LineString(lineCoords);
            }
            break;
          case "Polygon":
            {
              const polyCoords = geometry.coordinates[0].map((coord: any) =>
                fromLonLat(coord)
              );
              olGeometry = new Polygon([polyCoords]);
            }
            break;
        }

        if (olGeometry) {
          const feature = new Feature({ geometry: olGeometry });

          // 设置高亮样式
          const highlightStyle = new Style({
            stroke: new Stroke({
              color: style.color || "#ff0000",
              width: style.width || 4,
            }),
            fill: new Fill({
              color: "rgba(255, 0, 0, 0.1)",
            }),
            image: new Circle({
              radius: 8,
              fill: new Fill({ color: style.color || "#ff0000" }),
              stroke: new Stroke({ color: "#fff", width: 2 }),
            }),
          });

          feature.setStyle(highlightStyle);
          highlightSource.addFeature(feature);
        }
      } catch (error) {
        console.warn("处理单个要素高亮失败:", error);
      }
    });

    console.log("2D高亮完成，要素数量:", features.length);
  } catch (error) {
    console.error("2D高亮失败:", error);
  }
};

/**
 * 3D高亮实现
 * @param features 要高亮的要素数组
 * @param style 高亮样式
 * @param mapInstance 地图实例引用
 */
export const highlightFeatures3D = async (
  features: any[],
  style: any,
  mapInstance: Ref<any>
): Promise<void> => {
  console.log("🎯 开始3D高亮显示");
  console.log("要高亮的features数量:", features.length);
  console.log("3D高亮样式:", style);

  if (!mapInstance.value) {
    console.error("❌ mapInstance不存在");
    return;
  }

  if (!highlightDataSource3D) {
    console.error("❌ highlightDataSource3D不存在");
    return;
  }

  try {
    const Cesium = (window as any).Cesium || (await import("cesium"));

    // 处理每个要素
    features.forEach((feature, index) => {
      if (feature.geometry && feature.geometry.type === "LineString") {
        const coordinates = feature.geometry.coordinates;
        const positions = coordinates.map((coord: number[]) =>
          Cesium.Cartesian3.fromDegrees(coord[0], coord[1], coord[2] || 0)
        );

        console.log(`创建3D高亮线要素 ${index}:`, {
          坐标点数: coordinates.length,
          起点: coordinates[0],
          终点: coordinates[coordinates.length - 1],
        });

        const entity = highlightDataSource3D.entities.add({
          id: `highlight-pipe-${index}-${Date.now()}`,
          polyline: {
            positions: positions,
            width: style.width || 8, // 增加线宽，确保可见
            material: Cesium.Color.fromCssColorString(
              style.color || "#ff0000"
            ).withAlpha(0.9),
            clampToGround: true, // 贴地显示
            arcType: Cesium.ArcType.GEODESIC,
            depthFailMaterial: Cesium.Color.fromCssColorString(
              style.color || "#ff0000"
            ).withAlpha(0.6), // 被遮挡时的颜色
            distanceDisplayCondition: undefined, // 确保在所有距离都可见
            zIndex: 1000, // 确保在最上层
          },
        });

        console.log(`✅ 3D高亮线要素 ${index} 创建成功:`, entity.id);
      } else if (feature.geometry && feature.geometry.type === "Point") {
        // 处理点要素
        const coordinates = feature.geometry.coordinates;
        const position = Cesium.Cartesian3.fromDegrees(
          coordinates[0],
          coordinates[1],
          coordinates[2] || 0
        );

        const entity = highlightDataSource3D.entities.add({
          id: `highlight-point-${index}-${Date.now()}`,
          position: position,
          point: {
            pixelSize: 12,
            color: Cesium.Color.fromCssColorString(style.color || "#ff0000"),
            outlineColor: Cesium.Color.WHITE,
            outlineWidth: 2,
            heightReference: Cesium.HeightReference.CLAMP_TO_GROUND,
            disableDepthTestDistance: Number.POSITIVE_INFINITY,
          },
        });

        console.log(`✅ 3D高亮点要素 ${index} 创建成功:`, entity.id);
      }
    });

    console.log("✅ 3D高亮显示完成");
  } catch (error) {
    console.error("❌ 3D高亮显示失败:", error);
  }
};

/**
 * 高亮要素（统一入口）
 * @param features 要高亮的要素数组
 * @param style 高亮样式
 * @param mapInstance 地图实例引用
 * @param currentMapType 当前地图类型引用
 */
export const highlightFeatures = async (
  features: any[],
  style: any,
  mapInstance: Ref<any>,
  currentMapType: Ref<"2d" | "3d">
): Promise<void> => {
  console.log(
    "高亮要素，数量:",
    features?.length,
    "当前地图类型:",
    currentMapType.value
  );

  if (!features || features.length === 0) {
    console.warn("没有要素需要高亮");
    return;
  }

  // 先清除之前的高亮
  await clearHighlight(mapInstance, currentMapType);

  if (currentMapType.value === "2d" && mapInstance.value) {
    await highlightFeatures2D(features, style, mapInstance);
  } else if (currentMapType.value === "3d" && mapInstance.value) {
    // 初始化3D高亮数据源（如果还没有的话）
    await init3DHighlightDataSource(mapInstance);
    await highlightFeatures3D(features, style, mapInstance);
  }
};

/**
 * 清除高亮
 * @param mapInstance 地图实例引用
 * @param currentMapType 当前地图类型引用
 */
export const clearHighlight = async (
  mapInstance: Ref<any>,
  currentMapType: Ref<"2d" | "3d">
): Promise<void> => {
  console.log("🧹 开始清除高亮显示，当前地图类型:", currentMapType.value);

  if (currentMapType.value === "2d") {
    // 清除2D高亮
    if (highlightLayer && mapInstance.value) {
      const source = highlightLayer.getSource();
      const featureCount = source.getFeatures().length;
      source.clear();
      console.log(`✅ 已清除2D高亮图层中的${featureCount}个要素`);

      // 移除图层
      mapInstance.value.removeLayer(highlightLayer);
      highlightLayer = null;
    } else {
      console.warn("⚠️ 2D高亮图层不存在");
    }
  } else {
    console.log("🧹 清除3D高亮显示");
    if (highlightDataSource3D) {
      const entityCount = highlightDataSource3D.entities.values.length;
      console.log(`准备清除${entityCount}个3D高亮实体`);
      highlightDataSource3D.entities.removeAll();
      console.log(`✅ 已清除3D高亮数据源中的${entityCount}个实体`);
    } else {
      console.warn("⚠️ 3D高亮数据源不存在");
    }
  }
};

