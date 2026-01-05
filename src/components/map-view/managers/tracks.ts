/**
 * 轨迹管理模块
 * 负责轨迹的显示和隐藏功能（2D/3D）
 */

import type { Ref } from "vue";
import type { ITrackPoint, ITrackStyle } from "../type";

/**
 * 轨迹数据接口
 */
interface TrackData {
  features: any[];
  style: ITrackStyle;
  originalTrackPoints?: ITrackPoint[];
  originalStyle?: ITrackStyle;
}

/**
 * OpenLayers 轨迹展示实现
 * @param trackId 轨迹ID
 * @param trackPoints 轨迹点数组
 * @param style 轨迹样式
 * @param mapInstance 地图实例引用
 * @param tracksLayer 轨迹图层引用
 * @param tracksData 轨迹数据Map引用
 */
export const showTrackOpenLayers = async (
  trackId: string | number,
  trackPoints: ITrackPoint[],
  style: ITrackStyle,
  mapInstance: Ref<any>,
  tracksLayer: Ref<any>,
  tracksData: Ref<Map<string | number, TrackData>>
): Promise<void> => {
  if (!mapInstance.value || !tracksLayer.value) return;

  try {
    // 动态导入OpenLayers相关模块
    const { Feature } = await import("ol");
    const { LineString, Point } = await import("ol/geom");
    const { Style, Stroke, Icon, Circle, Fill } = await import("ol/style");
    const { fromLonLat } = await import("ol/proj");

    const source = tracksLayer.value.getSource();

    // 移除已存在的轨迹
    if (tracksData.value.has(trackId)) {
      const existingTrack = tracksData.value.get(trackId);
      if (existingTrack) {
        existingTrack.features.forEach((feature) =>
          source.removeFeature(feature)
        );
      }
    }

    // 转换坐标点（注意：trackPoints中的position是[lat, lng]格式，需要转换为[lng, lat]）
    const coordinates = trackPoints.map((point) => {
      return fromLonLat([point.position[1], point.position[0]]); // fromLonLat需要[lng, lat]格式
    });

    const features: any[] = [];

    // 创建轨迹线
    if (coordinates.length > 1) {
      const lineFeature = new Feature({
        geometry: new LineString(coordinates),
        type: "track-line",
        trackId: trackId,
      });

      // 设置线条样式
      const strokeColor = style.lineColor || "#ff4d4f";
      const strokeOpacity = style.lineOpacity || 0.8;
      // 将颜色和透明度结合
      const colorWithOpacity = strokeColor.includes("rgba")
        ? strokeColor
        : `rgba(${parseInt(strokeColor.slice(1, 3), 16)}, ${parseInt(
            strokeColor.slice(3, 5),
            16
          )}, ${parseInt(strokeColor.slice(5, 7), 16)}, ${strokeOpacity})`;

      // 创建线条样式配置
      const strokeConfig: any = {
        color: colorWithOpacity,
        width: style.lineWidth || 3,
      };

      // 如果设置了虚线，添加虚线样式
      if (style.lineDash) {
        strokeConfig.lineDash = style.lineDashArray || [5, 5];
      }

      lineFeature.setStyle(
        new Style({
          stroke: new Stroke(strokeConfig),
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

      if (style.startPointIcon) {
        startPointFeature.setStyle(
          new Style({
            image: new Icon({
              src: style.startPointIcon,
              scale: style.startPointIconScale || 0.5,
              anchor: [0.5, 0.5],
            }),
          })
        );
      } else {
        startPointFeature.setStyle(
          new Style({
            image: new Circle({
              radius: 6,
              fill: new Fill({ color: "#52c41a" }),
              stroke: new Stroke({ color: "#fff", width: 2 }),
            }),
          })
        );
      }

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

      // 如果有自定义终点图标
      if (style.endPointIcon) {
        endPointFeature.setStyle(
          new Style({
            image: new Icon({
              src: style.endPointIcon,
              scale: style.endPointIconScale || 0.5,
              anchor: [0.5, 1],
            }),
          })
        );
      } else {
        // 默认终点样式
        endPointFeature.setStyle(
          new Style({
            image: new Circle({
              radius: 5,
              fill: new Fill({ color: "#ff4d4f" }),
              stroke: new Stroke({ color: "#fff", width: 2 }),
            }),
          })
        );
      }

      features.push(endPointFeature);
      source.addFeature(endPointFeature);
    }

    // 保存轨迹数据和原始参数
    tracksData.value.set(trackId, {
      features,
      style,
      originalTrackPoints: trackPoints,
      originalStyle: style,
    } as TrackData);

    console.log(
      `OpenLayers 显示轨迹 ${trackId}，包含 ${trackPoints.length} 个点`
    );
  } catch (error) {
    console.error("OpenLayers 显示轨迹失败:", error);
  }
};

/**
 * Cesium 轨迹展示实现
 * @param trackId 轨迹ID
 * @param trackPoints 轨迹点数组
 * @param style 轨迹样式
 * @param mapInstance 地图实例引用
 * @param currentMapType 当前地图类型引用
 * @param tracksData 轨迹数据Map引用
 */
export const showTrackCesium = async (
  trackId: string | number,
  trackPoints: ITrackPoint[],
  style: ITrackStyle,
  mapInstance: Ref<any>,
  currentMapType: Ref<"2d" | "3d">,
  tracksData: Ref<Map<string | number, TrackData>>
): Promise<void> => {
  // 如果地图实例不是 Cesium 类型，直接返回
  if (!mapInstance.value || currentMapType.value !== "3d") {
    console.warn("Cesium 地图未初始化或当前不是3D模式");
    return;
  }

  try {
    // 动态导入 Cesium
    const Cesium =
      (window as any).Cesium ||
      (await import("cesium" as any).catch(() => null));

    if (!Cesium) {
      console.warn("Cesium 库未找到，请确保已正确安装");
      return;
    }

    const viewer = mapInstance.value;

    // 移除已存在的轨迹
    if (tracksData.value.has(trackId)) {
      const existingTrack = tracksData.value.get(trackId);
      if (existingTrack && existingTrack.features) {
        existingTrack.features.forEach((entity: any) => {
          viewer.entities.remove(entity);
        });
      }
    }

    const entities: any[] = [];

    // 转换坐标点格式
    const positions = trackPoints.map((point) =>
      Cesium.Cartesian3.fromDegrees(point.position[1], point.position[0], 0)
    );

    // 创建轨迹线（参考3D测量距离的贴地实现）
    if (positions.length > 1) {
      // 创建基础材质
      let material: any = Cesium.Color.fromCssColorString(
        style.lineColor || "#ff4d4f"
      ).withAlpha(style.lineOpacity || 0.8);

      // 如果设置了虚线，尝试创建虚线材质（Cesium支持虚线）
      if (style.lineDash) {
        material = new Cesium.PolylineDashMaterialProperty({
          color: Cesium.Color.fromCssColorString(
            style.lineColor || "#ff4d4f"
          ).withAlpha(style.lineOpacity || 0.8),
          dashLength: 16.0,
          dashPattern: 255,
        });
      }

      const trackLineEntity = viewer.entities.add({
        id: `track-line-${trackId}`,
        polyline: {
          positions: positions,
          width: Math.max(style.lineWidth || 3, 4),
          clampToGround: true,
          material: material,
          arcType: Cesium.ArcType.GEODESIC,
          classificationType: Cesium.ClassificationType.BOTH,
          depthFailMaterial: Cesium.Color.fromCssColorString(
            style.lineColor || "#ff4d4f"
          ).withAlpha((style.lineOpacity || 0.8) * 0.6),
        },
      });
      entities.push(trackLineEntity);
    }

    // 创建起点标记
    if (positions.length > 0) {
      const startEntity = viewer.entities.add({
        id: `track-start-${trackId}`,
        position: positions[0],
      });

      if (style.startPointIcon) {
        startEntity.billboard = new Cesium.BillboardGraphics({
          image: style.startPointIcon,
          scale: style.startPointIconScale || 0.4,
          verticalOrigin: Cesium.VerticalOrigin.CENTER,
          heightReference: Cesium.HeightReference.CLAMP_TO_GROUND,
          scaleByDistance: new Cesium.NearFarScalar(1.0, 1.0, 8000000.0, 0.5),
          disableDepthTestDistance: Number.POSITIVE_INFINITY,
        });
      } else {
        startEntity.point = new Cesium.PointGraphics({
          pixelSize: 8,
          color: Cesium.Color.LIME,
          outlineColor: Cesium.Color.WHITE,
          outlineWidth: 2,
          heightReference: Cesium.HeightReference.CLAMP_TO_GROUND,
          scaleByDistance: new Cesium.NearFarScalar(1.0, 1.0, 8000000.0, 0.5),
          disableDepthTestDistance: Number.POSITIVE_INFINITY,
        });
      }

      startEntity.label = new Cesium.LabelGraphics({
        text: "起点",
        font: "10px sans-serif",
        fillColor: Cesium.Color.WHITE,
        outlineColor: Cesium.Color.BLACK,
        outlineWidth: 1,
        style: Cesium.LabelStyle.FILL_AND_OUTLINE,
        pixelOffset: new Cesium.Cartesian2(0, -20),
        heightReference: Cesium.HeightReference.CLAMP_TO_GROUND,
        scaleByDistance: new Cesium.NearFarScalar(1.0, 1.0, 8000000.0, 0.5),
      });

      entities.push(startEntity);
    }

    // 创建终点标记
    if (positions.length > 1) {
      const endPosition = positions[positions.length - 1];
      const endEntity = viewer.entities.add({
        id: `track-end-${trackId}`,
        position: endPosition,
      });

      if (style.endPointIcon) {
        endEntity.billboard = new Cesium.BillboardGraphics({
          image: style.endPointIcon,
          scale: style.endPointIconScale || 0.4,
          verticalOrigin: Cesium.VerticalOrigin.BOTTOM,
          heightReference: Cesium.HeightReference.CLAMP_TO_GROUND,
          scaleByDistance: new Cesium.NearFarScalar(1.0, 1.0, 8000000.0, 0.5),
          disableDepthTestDistance: Number.POSITIVE_INFINITY,
        });
      } else {
        endEntity.point = new Cesium.PointGraphics({
          pixelSize: 10,
          color: Cesium.Color.RED,
          outlineColor: Cesium.Color.WHITE,
          outlineWidth: 2,
          heightReference: Cesium.HeightReference.CLAMP_TO_GROUND,
          scaleByDistance: new Cesium.NearFarScalar(1.0, 1.0, 8000000.0, 0.5),
          disableDepthTestDistance: Number.POSITIVE_INFINITY,
        });
      }

      endEntity.label = new Cesium.LabelGraphics({
        text: "终点",
        font: "10px sans-serif",
        fillColor: Cesium.Color.WHITE,
        outlineColor: Cesium.Color.BLACK,
        outlineWidth: 1,
        style: Cesium.LabelStyle.FILL_AND_OUTLINE,
        pixelOffset: new Cesium.Cartesian2(0, -20),
        heightReference: Cesium.HeightReference.CLAMP_TO_GROUND,
        scaleByDistance: new Cesium.NearFarScalar(1.0, 1.0, 8000000.0, 0.5),
      });
      entities.push(endEntity);
    }

    // 保存轨迹数据和原始参数
    tracksData.value.set(trackId, {
      features: entities,
      style,
      originalTrackPoints: trackPoints,
      originalStyle: style,
    } as TrackData);

    console.log(`Cesium 显示轨迹 ${trackId}，包含 ${trackPoints.length} 个点`);
  } catch (error) {
    console.error("Cesium 显示轨迹失败:", error);
    console.warn("请确保已正确安装和配置 Cesium 库");
  }
};

/**
 * 显示轨迹（统一入口）
 * @param trackId 轨迹ID
 * @param trackPoints 轨迹点数组
 * @param style 轨迹样式
 * @param flyToTrack 是否自动飞行到轨迹起点
 * @param mapInstance 地图实例引用
 * @param currentMapType 当前地图类型引用
 * @param tracksLayer 轨迹图层引用（2D模式）
 * @param tracksData 轨迹数据Map引用
 * @param flyToFn 飞行函数
 * @param zoom 缩放级别
 */
export const showTrack = async (
  trackId: string | number,
  trackPoints: ITrackPoint[],
  style: ITrackStyle,
  flyToTrack: boolean,
  mapInstance: Ref<any>,
  currentMapType: Ref<"2d" | "3d">,
  tracksLayer: Ref<any>,
  tracksData: Ref<Map<string | number, TrackData>>,
  flyToFn: (center: [number, number], zoom: number) => Promise<void>,
  zoom: number
): Promise<void> => {
  if (!trackPoints || trackPoints.length === 0) {
    console.warn("轨迹点数据为空");
    return;
  }

  console.log("显示轨迹:", {
    trackId,
    pointCount: trackPoints.length,
    mapType: currentMapType.value,
    flyToTrack,
  });

  // 根据当前地图类型调用对应的实现
  if (currentMapType.value === "3d") {
    await showTrackCesium(trackId, trackPoints, style, mapInstance, currentMapType, tracksData);
  } else {
    await showTrackOpenLayers(trackId, trackPoints, style, mapInstance, tracksLayer, tracksData);
  }

  // 根据参数决定是否飞行到轨迹起点
  if (flyToTrack && trackPoints.length > 0) {
    const firstPoint = trackPoints[0];
    // 注意：trackPoints中的position是[lat, lng]格式，flyTo需要[lng, lat]格式
    await flyToFn(
      [firstPoint.position[1], firstPoint.position[0]],
      zoom + 2
    );
  }
};

/**
 * OpenLayers 隐藏轨迹实现
 * @param trackId 轨迹ID，如果不提供则隐藏所有轨迹
 * @param tracksLayer 轨迹图层引用
 * @param tracksData 轨迹数据Map引用
 */
export const hideTrackOpenLayers = (
  trackId: string | number | undefined,
  tracksLayer: Ref<any>,
  tracksData: Ref<Map<string | number, TrackData>>
): void => {
  if (!tracksLayer.value) return;

  const source = tracksLayer.value.getSource();

  if (trackId !== undefined) {
    // 隐藏指定轨迹
    const trackData = tracksData.value.get(trackId);
    if (trackData) {
      trackData.features.forEach((feature) => source.removeFeature(feature));
      tracksData.value.delete(trackId);
      console.log(`OpenLayers 隐藏轨迹 ${trackId}`);
    }
  } else {
    // 隐藏所有轨迹
    source.clear();
    tracksData.value.clear();
    console.log("OpenLayers 隐藏所有轨迹");
  }
};

/**
 * Cesium 隐藏轨迹实现
 * @param trackId 轨迹ID，如果不提供则隐藏所有轨迹
 * @param mapInstance 地图实例引用
 * @param currentMapType 当前地图类型引用
 * @param tracksData 轨迹数据Map引用
 */
export const hideTrackCesium = (
  trackId: string | number | undefined,
  mapInstance: Ref<any>,
  currentMapType: Ref<"2d" | "3d">,
  tracksData: Ref<Map<string | number, TrackData>>
): void => {
  if (!mapInstance.value || currentMapType.value !== "3d") return;

  const viewer = mapInstance.value;

  if (trackId !== undefined) {
    // 隐藏指定轨迹
    const trackData = tracksData.value.get(trackId);
    if (trackData && trackData.features) {
      trackData.features.forEach((entity: any) => {
        viewer.entities.remove(entity);
      });
      tracksData.value.delete(trackId);
      console.log(`Cesium 隐藏轨迹 ${trackId}`);
    }
  } else {
    // 隐藏所有轨迹
    tracksData.value.forEach((trackData) => {
      if (trackData.features) {
        trackData.features.forEach((entity: any) => {
          viewer.entities.remove(entity);
        });
      }
    });
    tracksData.value.clear();
    console.log("Cesium 隐藏所有轨迹");
  }
};

/**
 * 隐藏轨迹（统一入口）
 * @param trackId 轨迹ID，如果不提供则隐藏所有轨迹
 * @param mapInstance 地图实例引用
 * @param currentMapType 当前地图类型引用
 * @param tracksLayer 轨迹图层引用（2D模式）
 * @param tracksData 轨迹数据Map引用
 */
export const hideTrack = (
  trackId: string | number | undefined,
  mapInstance: Ref<any>,
  currentMapType: Ref<"2d" | "3d">,
  tracksLayer: Ref<any>,
  tracksData: Ref<Map<string | number, TrackData>>
): void => {
  console.log("隐藏轨迹:", { trackId, mapType: currentMapType.value });

  // 根据当前地图类型调用对应的实现
  if (currentMapType.value === "3d") {
    hideTrackCesium(trackId, mapInstance, currentMapType, tracksData);
  } else {
    hideTrackOpenLayers(trackId, tracksLayer, tracksData);
  }
};

