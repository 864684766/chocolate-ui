/**
 * OpenLayers 2D地图核心功能
 */

import { MAP_CONFIG } from "../config";
import { initializeLayers, getLayers, getDataStorage } from "./layers";
import { addMapClickHandler } from "./interactions";
import { setFeatureType } from "./utils";
import { FeatureType } from "../config";

/**
 * 初始化2D地图
 */
export const initMap = async (
  container: HTMLElement,
  props: any,
  emit: any,
  baseMapUrl: string = ""
) => {
  try {
    // 动态导入OpenLayers
    const ol = await import("ol/Map");
    const View = await import("ol/View");
    const { fromLonLat } = await import("ol/proj");

    // 初始化所有图层
    const layers = await initializeLayers(baseMapUrl);

    // 创建地图图层数组，过滤掉null值（标注图层不再自动创建）
    const mapLayers = [
      layers.baseLayer,
      layers.labelsLayer,
      layers.areasLayer,
      layers.tracksLayer,
      layers.markersLayer,
    ].filter((layer) => layer !== null);

    // 创建地图
    const map = new ol.default({
      target: container,
      layers: mapLayers,
      view: new View.default({
        projection: MAP_CONFIG.projection,
        center: fromLonLat(props.center),
        zoom: props.zoom,
        minZoom: props.minZoom || MAP_CONFIG.minZoom,
        maxZoom: props.maxZoom || MAP_CONFIG.maxZoom,
      }),
    });

    // 添加点击事件处理
    addMapClickHandler(map, emit);

    console.log("2D地图初始化完成");

    // 返回地图实例和图层引用
    return {
      map,
      areasLayer: layers.areasLayer,
      tracksLayer: layers.tracksLayer,
      markersLayer: layers.markersLayer,
      baseLayer: layers.baseLayer,
      labelsLayer: layers.labelsLayer,
    };
  } catch (error) {
    console.error("2D地图初始化失败:", error);
    throw error;
  }
};

/**
 * 飞到指定位置
 */
export const flyTo = async (
  map: any,
  center: [number, number],
  zoom: number
) => {
  if (!map) return;

  try {
    const { fromLonLat } = await import("ol/proj");
    const view = map.getView();
    view.animate({
      center: fromLonLat(center),
      zoom: zoom,
      duration: 1000,
    });

    console.log(`2D地图飞行到: [${center[0]}, ${center[1]}], 缩放: ${zoom}`);
  } catch (error) {
    console.error("2D地图飞行失败:", error);
  }
};

/**
 * 还原到默认位置
 */
export const resetToHome = async (
  map: any,
  center: [number, number],
  zoom: number
) => {
  if (!map) return;

  try {
    const { fromLonLat } = await import("ol/proj");
    const view = map.getView();
    view.animate({
      center: fromLonLat(center),
      zoom: zoom,
      duration: 1000,
    });

    console.log(`2D地图还原到: [${center[0]}, ${center[1]}], 缩放: ${zoom}`);
  } catch (error) {
    console.error("2D地图还原失败:", error);
  }
};

/**
 * 显示区域
 */
export const showArea = async (
  map: any,
  areaId: string,
  coordinates: Array<[number, number]>,
  style: any = {}
) => {
  const { areasLayer } = getLayers();
  if (!map || !areasLayer) return;

  try {
    const { Feature } = await import("ol");
    const { Polygon } = await import("ol/geom");
    const { Style, Stroke, Fill, Text } = await import("ol/style");
    const { fromLonLat } = await import("ol/proj");

    const source = areasLayer.getSource();
    const { areasData } = getDataStorage();

    // 移除已存在的区域
    if (areasData.has(areaId)) {
      const existingArea = areasData.get(areaId);
      if (existingArea) {
        source.removeFeature(existingArea.feature);
      }
    }

    // 转换坐标系
    const olCoordinates = coordinates.map((coord) => fromLonLat(coord));

    // 确保多边形闭合
    if (olCoordinates.length > 0) {
      const firstPoint = olCoordinates[0];
      const lastPoint = olCoordinates[olCoordinates.length - 1];
      if (firstPoint[0] !== lastPoint[0] || firstPoint[1] !== lastPoint[1]) {
        olCoordinates.push([...firstPoint]);
      }
    }

    // 创建多边形要素
    const polygonFeature = new Feature({
      geometry: new Polygon([olCoordinates]),
      name: style.name || areaId,
    });

    // 设置区域属性
    polygonFeature.set("areaId", areaId);
    polygonFeature.set("areaName", style.name || areaId);
    polygonFeature.set("areaData", style);

    // 创建样式配置
    const styleConfig: any = {
      fill: new Fill({
        color: style.fillColor || "rgba(24, 144, 255, 0.2)",
      }),
      stroke: new Stroke({
        color: style.borderColor || "#1890ff",
        width: style.borderWidth || 2,
      }),
    };

    // 如果需要显示标签，添加文本样式
    if (style.showLabel && style.name) {
      styleConfig.text = new Text({
        text: style.name,
        font: `${style.labelStyle?.fontWeight || "bold"} ${
          style.labelStyle?.fontSize || "14px"
        } Arial`,
        fill: new Fill({
          color: style.labelStyle?.color || "#333",
        }),
        stroke: new Stroke({
          color: "#fff",
          width: 2,
        }),
        placement: "point",
        overflow: true,
      });
    }

    // 设置样式
    polygonFeature.setStyle(new Style(styleConfig));

    // 添加到图层
    source.addFeature(polygonFeature);

    // 保存区域数据
    areasData.set(areaId, { feature: polygonFeature, style });

    console.log(`显示区域 ${areaId}，包含 ${coordinates.length} 个坐标点`);
  } catch (error) {
    console.error("显示区域失败:", error);
  }
};

/**
 * 隐藏区域
 */
export const hideArea = (areaId?: string) => {
  const { areasLayer } = getLayers();
  const { areasData } = getDataStorage();

  if (!areasLayer) return;

  const source = areasLayer.getSource();

  if (areaId !== undefined) {
    // 隐藏指定区域
    const areaData = areasData.get(areaId);
    if (areaData) {
      source.removeFeature(areaData.feature);
      areasData.delete(areaId);
      console.log(`隐藏区域 ${areaId}`);
    }
  } else {
    // 隐藏所有区域
    source.clear();
    areasData.clear();
    console.log("隐藏所有区域");
  }
};

/**
 * 显示轨迹
 */
export const showTrack = async (
  map: any,
  trackId: string | number,
  trackPoints: any[],
  style: any = {}
) => {
  const { tracksLayer } = getLayers();
  const { tracksData } = getDataStorage();

  if (!map || !tracksLayer) return;

  try {
    const { Feature } = await import("ol");
    const { LineString, Point } = await import("ol/geom");
    const { Style, Stroke, Icon, Circle, Fill } = await import("ol/style");
    const { fromLonLat } = await import("ol/proj");

    const source = tracksLayer.getSource();

    // 移除已存在的轨迹
    if (tracksData.has(trackId)) {
      const existingTrack = tracksData.get(trackId);
      if (existingTrack) {
        existingTrack.features.forEach((feature) =>
          source.removeFeature(feature)
        );
      }
    }

    // 转换坐标点
    const coordinates = trackPoints.map((point) => {
      return fromLonLat([point.position[1], point.position[0]]);
    });

    const features: any[] = [];

    // 创建轨迹线
    if (coordinates.length > 1) {
      const lineFeature = new Feature({
        geometry: new LineString(coordinates),
        type: "track-line",
        trackId: trackId,
      });

      const strokeColor = style.lineColor || "#ff4d4f";
      const strokeOpacity = style.lineOpacity || 0.8;
      const colorWithOpacity = strokeColor.includes("rgba")
        ? strokeColor
        : `rgba(${parseInt(strokeColor.slice(1, 3), 16)}, ${parseInt(
            strokeColor.slice(3, 5),
            16
          )}, ${parseInt(strokeColor.slice(5, 7), 16)}, ${strokeOpacity})`;

      lineFeature.setStyle(
        new Style({
          stroke: new Stroke({
            color: colorWithOpacity,
            width: style.lineWidth || 3,
          }),
        })
      );

      features.push(lineFeature);
      source.addFeature(lineFeature);
    }

    // 创建起点标记
    if (coordinates.length > 0) {
      const startPointFeature = new Feature({
        geometry: new Point(coordinates[0]),
        type: "track-start",
        trackId: trackId,
      });

      startPointFeature.setStyle(
        new Style({
          image: new Circle({
            radius: 6,
            fill: new Fill({ color: "#52c41a" }),
            stroke: new Stroke({ color: "#fff", width: 2 }),
          }),
        })
      );

      features.push(startPointFeature);
      source.addFeature(startPointFeature);
    }

    // 创建终点标记
    if (coordinates.length > 1) {
      const endPoint = coordinates[coordinates.length - 1];
      const endPointFeature = new Feature({
        geometry: new Point(endPoint),
        type: "track-end",
        trackId: trackId,
      });

      if (style.endPointIcon) {
        endPointFeature.setStyle(
          new Style({
            image: new Icon({
              src: style.endPointIcon,
              scale: 0.8,
              anchor: [0.5, 1],
            }),
          })
        );
      } else {
        endPointFeature.setStyle(
          new Style({
            image: new Circle({
              radius: 8,
              fill: new Fill({ color: "#ff4d4f" }),
              stroke: new Stroke({ color: "#fff", width: 2 }),
            }),
          })
        );
      }

      features.push(endPointFeature);
      source.addFeature(endPointFeature);
    }

    // 保存轨迹数据
    tracksData.set(trackId, { features, style });

    console.log(`显示轨迹 ${trackId}，包含 ${trackPoints.length} 个轨迹点`);
  } catch (error) {
    console.error("显示轨迹失败:", error);
  }
};

/**
 * 隐藏轨迹
 */
export const hideTrack = (trackId?: string | number) => {
  const { tracksLayer } = getLayers();
  const { tracksData } = getDataStorage();

  if (!tracksLayer) return;

  const source = tracksLayer.getSource();

  if (trackId !== undefined) {
    const trackData = tracksData.get(trackId);
    if (trackData) {
      trackData.features.forEach((feature) => source.removeFeature(feature));
      tracksData.delete(trackId);
      console.log(`隐藏轨迹 ${trackId}`);
    }
  } else {
    source.clear();
    tracksData.clear();
    console.log("隐藏所有轨迹");
  }
};

/**
 * 打开弹窗
 */
export const openPopup = (markerId: string | number) => {
  console.log("Open popup for marker:", markerId);
  // TODO: 实现弹窗逻辑
};

/**
 * 销毁地图
 */
export const destroy = (map: any) => {
  if (map && typeof map.setTarget === "function") {
    map.setTarget(undefined);
  }
};

/**
 * 添加标记点
 */
export const addMarkers = async (_map: any, markers: any[]) => {
  const { markersLayer } = getLayers();
  const { markersData } = getDataStorage();

  if (!_map || !markersLayer) return;

  try {
    const { Feature } = await import("ol");
    const { Point } = await import("ol/geom");
    const { Style, Icon, Circle, Fill, Stroke } = await import("ol/style");
    const { fromLonLat } = await import("ol/proj");

    const source = markersLayer.getSource();

    // 清除现有标记点
    source.clear();
    markersData.clear();

    // 添加新标记点
    for (const marker of markers) {
      const coordinate = fromLonLat([marker.position[0], marker.position[1]]);

      const pointFeature = new Feature({
        geometry: new Point(coordinate),
        type: "marker",
        markerId: marker.id,
        markerData: marker,
      });

      // 设置标记点样式
      if (marker.icon) {
        // 使用自定义图标
        const iconStyle = new Style({
          image: new Icon({
            src: marker.icon,
            scale: marker.scale || (marker.size ? marker.size[0] / 32 : 1), // 优先使用scale，否则基于size计算
            anchor: [0.5, 1], // 图标锚点在底部中心
            anchorXUnits: "fraction",
            anchorYUnits: "fraction",
          }),
        });
        pointFeature.setStyle(iconStyle);
      } else {
        // 使用默认圆形样式
        const circleStyle = new Style({
          image: new Circle({
            radius: 8,
            fill: new Fill({ color: "#1890ff" }),
            stroke: new Stroke({ color: "#fff", width: 2 }),
          }),
        });
        pointFeature.setStyle(circleStyle);
      }

      source.addFeature(pointFeature);
      markersData.set(marker.id, pointFeature);
    }

    console.log(`添加了 ${markers.length} 个标记点`);
  } catch (error) {
    console.error("添加标记点失败:", error);
  }
};

/**
 * 清除标记点
 */
export const clearMarkers = () => {
  const { markersLayer } = getLayers();
  const { markersData } = getDataStorage();

  if (!markersLayer) return;

  const source = markersLayer.getSource();
  source.clear();
  markersData.clear();
  console.log("清除所有标记点");
};

/**
 * 创建带类型标识的标记点
 */
export const createTypedMarker = async (
  markerId: string | number,
  coordinate: [number, number],
  style: any = {},
  additionalData?: any
): Promise<any> => {
  try {
    const { Feature } = await import("ol");
    const { Point } = await import("ol/geom");
    const { fromLonLat } = await import("ol/proj");

    // 创建点要素
    const pointFeature = new Feature({
      geometry: new Point(fromLonLat(coordinate)),
      markerId: markerId,
      name: style.name || `标记点-${markerId}`,
    });

    // 设置类型标识
    setFeatureType(pointFeature, FeatureType.MARKER_POINT, {
      markerId,
      markerStyle: style,
      ...additionalData,
    });

    return pointFeature;
  } catch (error) {
    console.error("创建带类型标识的标记点失败:", error);
    throw error;
  }
};

/**
 * 创建带类型标识的测量要素
 */
export const createMeasurementFeature = async (
  geometry: any,
  measurementType: "distance" | "area" | "circle",
  result: any,
  additionalData?: any
): Promise<any> => {
  try {
    const { Feature } = await import("ol");

    // 创建测量要素
    const measurementFeature = new Feature({
      geometry: geometry,
      measurementResult: result,
      measurementId: `${measurementType}-${Date.now()}-${Math.random()
        .toString(36)
        .slice(2, 9)}`,
    });

    // 根据测量类型设置对应的要素类型
    let featureType: FeatureType;
    switch (measurementType) {
      case "distance":
        featureType = FeatureType.MEASUREMENT_DISTANCE;
        break;
      case "area":
        featureType = FeatureType.MEASUREMENT_AREA;
        break;
      case "circle":
        featureType = FeatureType.MEASUREMENT_CIRCLE;
        break;
      default:
        featureType = FeatureType.UNKNOWN;
    }

    // 设置类型标识
    setFeatureType(measurementFeature, featureType, {
      measurementType,
      result,
      ...additionalData,
    });

    return measurementFeature;
  } catch (error) {
    console.error("创建测量要素失败:", error);
    throw error;
  }
};
