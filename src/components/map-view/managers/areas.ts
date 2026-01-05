/**
 * 区域管理模块
 * 负责区域的显示和隐藏功能（2D/3D）
 */

import type { Ref } from "vue";
import type { IAreaStyle } from "../type";
import { calculateAreaCenter, calculateAreaFromCoordinates, formatAreaSize } from "../utils/area-utils";

/**
 * 区域数据接口
 */
interface AreaData {
  feature: any;
  style: IAreaStyle;
  outlineEntity?: any; // 3D模式下的边框实体
  labelEntity?: any; // 3D模式下的标签实体
  originalCoordinates?: Array<[number, number]>;
  originalStyle?: IAreaStyle;
}

/**
 * 2D模式显示区域 - OpenLayers实现
 * @param areaId 区域ID
 * @param coordinates 区域坐标数组 [[lng, lat], [lng, lat], ...]
 * @param style 区域样式
 * @param areasLayer 区域图层引用
 * @param areasData 区域数据Map引用
 */
export const showArea2D = async (
  areaId: string,
  coordinates: Array<[number, number]>,
  style: IAreaStyle,
  areasLayer: Ref<any>,
  areasData: Ref<Map<string, AreaData>>
): Promise<void> => {
  if (!areasLayer.value) {
    console.warn("2D区域图层不存在");
    return;
  }

  try {
    // 动态导入OpenLayers相关模块
    const { Feature } = await import("ol");
    const { Polygon } = await import("ol/geom");
    const { fromLonLat } = await import("ol/proj");
    const { Style, Fill, Stroke, Text } = await import("ol/style");

    const source = areasLayer.value.getSource();

    // 移除已存在的区域
    const existingArea = areasData.value.get(areaId);
    if (existingArea) {
      source.removeFeature(existingArea.feature);
    }

    // 转换坐标格式为OpenLayers需要的格式
    const olCoordinates = coordinates.map((coord) =>
      fromLonLat([coord[0], coord[1]])
    );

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

    // 计算并显示面积
    const area = calculateAreaFromCoordinates(coordinates);
    const areaText = formatAreaSize(area);

    // 保存区域数据，包含面积信息和原始参数
    areasData.value.set(areaId, {
      feature: polygonFeature,
      style: { ...style, area, areaText },
      originalCoordinates: coordinates,
      originalStyle: style,
    } as AreaData);

    console.log(`2D区域 ${areaId} 显示完成，面积: ${areaText}`);
  } catch (error) {
    console.error("2D区域显示失败:", error);
  }
};

/**
 * 3D模式显示区域 - Cesium实现（贴地显示）
 * @param areaId 区域ID
 * @param coordinates 区域坐标数组 [[lng, lat], [lng, lat], ...]
 * @param style 区域样式
 * @param mapInstance 地图实例引用
 * @param areasData 区域数据Map引用
 */
export const showArea3D = async (
  areaId: string,
  coordinates: Array<[number, number]>,
  style: IAreaStyle,
  mapInstance: Ref<any>,
  areasData: Ref<Map<string, AreaData>>
): Promise<void> => {
  try {
    // 动态导入Cesium
    const Cesium = (window as any).Cesium || (await import("cesium"));
    if (!Cesium) {
      throw new Error("Cesium未加载");
    }

    // 移除已存在的区域
    const existingArea = areasData.value.get(areaId);
    if (existingArea && existingArea.feature) {
      mapInstance.value.scene.primitives.remove(existingArea.feature);
      if (existingArea.outlineEntity) {
        mapInstance.value.scene.primitives.remove(existingArea.outlineEntity);
      }
      if (existingArea.labelEntity) {
        mapInstance.value.entities.remove(existingArea.labelEntity);
      }
    }

    // 确保多边形闭合
    const closedCoordinates = [...coordinates];
    if (closedCoordinates.length > 0) {
      const firstPoint = closedCoordinates[0];
      const lastPoint = closedCoordinates[closedCoordinates.length - 1];
      if (firstPoint[0] !== lastPoint[0] || firstPoint[1] !== lastPoint[1]) {
        closedCoordinates.push([...firstPoint]);
      }
    }

    // 转换坐标为Cesium格式
    const cesiumCoordinates = closedCoordinates.map((coord) =>
      Cesium.Cartesian3.fromDegrees(coord[0], coord[1])
    );

    // 创建贴地多边形实体（使用 GroundPrimitive 实现完美贴地）
    const polygonInstance = new Cesium.GeometryInstance({
      geometry: new Cesium.PolygonGeometry({
        polygonHierarchy: new Cesium.PolygonHierarchy(cesiumCoordinates),
        perPositionHeight: true,
        vertexFormat: Cesium.PolylineMaterialAppearance.VERTEX_FORMAT,
      }),
      id: `area-${areaId}`,
    });

    const polygonPrimitive = mapInstance.value.scene.primitives.add(
      new Cesium.GroundPrimitive({
        geometryInstances: [polygonInstance],
        appearance: new Cesium.MaterialAppearance({
          material: Cesium.Material.fromType("Color", {
            color: Cesium.Color.fromCssColorString(
              style.fillColor || "rgba(24, 144, 255, 0.2)"
            ),
          }),
        }),
      })
    );

    // 创建边框线条（单独创建，确保可见性）
    const outlineInstance = new Cesium.GeometryInstance({
      geometry: new Cesium.GroundPolylineGeometry({
        positions: cesiumCoordinates,
        width: Math.max(style.borderWidth || 2, 4), // 确保线条足够粗
      }),
      id: `area-outline-${areaId}`,
    });

    const outlinePrimitive = mapInstance.value.scene.primitives.add(
      new Cesium.GroundPolylinePrimitive({
        geometryInstances: [outlineInstance],
        appearance: new Cesium.PolylineMaterialAppearance({
          material: Cesium.Material.fromType("Color", {
            color: Cesium.Color.fromCssColorString(
              style.borderColor || "#1890ff"
            ),
          }),
        }),
      })
    );

    // 创建标签（如果需要）
    let labelEntity = null;
    if (style.showLabel && style.name) {
      const centerPoint = calculateAreaCenter(coordinates);
      labelEntity = mapInstance.value.entities.add({
        id: `area-label-${areaId}`,
        position: Cesium.Cartesian3.fromDegrees(centerPoint[0], centerPoint[1]),
        label: {
          text: style.name,
          font: `${style.labelStyle?.fontWeight || "bold"} ${
            style.labelStyle?.fontSize || "14px"
          } Arial`,
          fillColor: Cesium.Color.fromCssColorString(
            style.labelStyle?.color || "#333"
          ),
          outlineColor: Cesium.Color.WHITE,
          outlineWidth: 2,
          style: Cesium.LabelStyle.FILL_AND_OUTLINE,
          verticalOrigin: Cesium.VerticalOrigin.BOTTOM,
          pixelOffset: new Cesium.Cartesian2(0, -20),
          heightReference: Cesium.HeightReference.CLAMP_TO_GROUND,
          scaleByDistance: new Cesium.NearFarScalar(1.0, 1.0, 8000000.0, 0.5),
          disableDepthTestDistance: Number.POSITIVE_INFINITY,
        },
      });
    }

    // 计算并显示面积
    const area = calculateAreaFromCoordinates(coordinates);
    const areaText = formatAreaSize(area);

    // 保存区域数据（Primitives）和原始参数
    areasData.value.set(areaId, {
      feature: polygonPrimitive,
      outlineEntity: outlinePrimitive,
      labelEntity: labelEntity,
      style: { ...style, area, areaText },
      originalCoordinates: coordinates,
      originalStyle: style,
    } as AreaData);

    console.log(`3D区域 ${areaId} 显示完成，面积: ${areaText}`);
  } catch (error) {
    console.error("3D区域显示失败:", error);
  }
};

/**
 * 显示区域（统一入口）
 * @param areaId 区域ID
 * @param coordinates 区域坐标数组 [[lng, lat], [lng, lat], ...]
 * @param style 区域样式
 * @param flyToArea 是否自动飞行到区域中心
 * @param mapInstance 地图实例引用
 * @param currentMapType 当前地图类型引用
 * @param areasLayer 区域图层引用（2D模式）
 * @param areasData 区域数据Map引用
 * @param flyToFn 飞行函数
 * @param zoom 缩放级别
 */
export const showArea = async (
  areaId: string,
  coordinates: Array<[number, number]>,
  style: IAreaStyle,
  flyToArea: boolean,
  mapInstance: Ref<any>,
  currentMapType: Ref<"2d" | "3d">,
  areasLayer: Ref<any>,
  areasData: Ref<Map<string, AreaData>>,
  flyToFn: (center: [number, number], zoom: number) => Promise<void>,
  zoom: number
): Promise<void> => {
  if (!mapInstance.value || !coordinates || coordinates.length < 3) {
    console.warn("地图实例不存在或坐标数据不足");
    return;
  }

  try {
    if (currentMapType.value === "3d") {
      // 3D模式 - 使用Cesium
      await showArea3D(areaId, coordinates, style, mapInstance, areasData);
    } else {
      // 2D模式 - 使用OpenLayers
      await showArea2D(areaId, coordinates, style, areasLayer, areasData);
    }

    // 根据参数决定是否飞行到区域中心
    if (flyToArea) {
      const centerPoint = calculateAreaCenter(coordinates);
      await flyToFn(centerPoint, zoom + 1);
    }

    console.log(
      `${currentMapType.value.toUpperCase()}模式下显示区域 ${areaId}，包含 ${
        coordinates.length
      } 个坐标点${style.showLabel ? "，已显示名称标签" : ""}${
        flyToArea ? "，已飞行到区域中心" : ""
      }`
    );
  } catch (error) {
    console.error("显示区域失败:", error);
  }
};

/**
 * 隐藏区域 - 支持2D和3D模式
 * @param areaId 区域ID，如果不提供则隐藏所有区域
 * @param mapInstance 地图实例引用
 * @param currentMapType 当前地图类型引用
 * @param areasLayer 区域图层引用（2D模式）
 * @param areasData 区域数据Map引用
 */
export const hideArea = (
  areaId: string | undefined,
  mapInstance: Ref<any>,
  currentMapType: Ref<"2d" | "3d">,
  areasLayer: Ref<any>,
  areasData: Ref<Map<string, AreaData>>
): void => {
  if (!mapInstance.value) return;

  if (areaId !== undefined) {
    // 隐藏指定区域
    const areaData = areasData.value.get(areaId);
    if (areaData) {
      if (currentMapType.value === "3d") {
        // 3D模式 - 从Cesium Primitives集合中移除
        mapInstance.value.scene.primitives.remove(areaData.feature);
        if (areaData.outlineEntity) {
          mapInstance.value.scene.primitives.remove(areaData.outlineEntity);
        }
        if (areaData.labelEntity) {
          mapInstance.value.entities.remove(areaData.labelEntity);
        }
      } else {
        // 2D模式 - 从OpenLayers图层中移除
        if (areasLayer.value) {
          const source = areasLayer.value.getSource();
          source.removeFeature(areaData.feature);
        }
      }
      areasData.value.delete(areaId);
      console.log(
        `${currentMapType.value.toUpperCase()}模式下隐藏区域 ${areaId}`
      );
    }
  } else {
    // 隐藏所有区域
    areasData.value.forEach((areaData) => {
      if (currentMapType.value === "3d") {
        // 3D模式 - 移除所有区域相关Primitives和Entities
        mapInstance.value.scene.primitives.remove(areaData.feature);
        if (areaData.outlineEntity) {
          mapInstance.value.scene.primitives.remove(areaData.outlineEntity);
        }
        if (areaData.labelEntity) {
          mapInstance.value.entities.remove(areaData.labelEntity);
        }
      } else {
        // 2D模式 - 清空图层
        if (areasLayer.value) {
          const source = areasLayer.value.getSource();
          source.removeFeature(areaData.feature);
        }
      }
    });
    areasData.value.clear();
    console.log(`${currentMapType.value.toUpperCase()}模式下隐藏所有区域`);
  }
};

