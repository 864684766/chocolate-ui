/**
 * 2D测量交互创建函数
 */

import { MEASUREMENT_CONFIG } from "../config";
import {
  createDrawStyle,
  addClickedPoint,
  handleGeometryChange,
} from "./utils";
import { getMeasurementCompleteCallback } from "./core";

/**
 * 创建距离测量交互
 */
export const createLineDrawInteraction = async (
  map: any,
  source: any,
  tooltipElement: HTMLElement,
  tooltip: any
) => {
  const Draw = await import("ol/interaction/Draw");
  const drawStyle = await createDrawStyle();

  const draw = new Draw.default({
    source: source,
    type: "LineString",
    style: drawStyle,
    finishCondition: (evt: any) => {
      console.log("finishCondition", evt);
      return false;
    },
  });

  // 处理绘制开始事件
  const handleDrawStart = (evt: any) => {
    const currentSketch = evt.feature;
    const geom = currentSketch.getGeometry();
    const currentListener = geom.on("change", (changeEvt: any) =>
      handleGeometryChange(changeEvt, tooltipElement, tooltip)
    );

    // 存储监听器以便后续清理
    (draw as any)._currentListener = currentListener;
  };

  draw.on("drawstart", handleDrawStart);

  // 监听地图点击事件，记录点击的坐标
  const clickHandler = async (evt: any) => {
    await addClickedPoint(evt.coordinate);
  };

  map.on("click", clickHandler);

  // 存储点击处理器以便后续清理
  (draw as any)._clickHandler = clickHandler;

  return draw;
};

/**
 * 创建面积测量交互
 */
export const createAreaDrawInteraction = async (
  map: any,
  source: any,
  tooltipElement: HTMLElement,
  tooltip: any
) => {
  const Draw = await import("ol/interaction/Draw");
  const drawStyle = await createDrawStyle();

  const draw = new Draw.default({
    source: source,
    type: "Polygon",
    style: drawStyle,
    finishCondition: (evt: any) => {
      console.log("finishCondition", evt);
      return false;
    },
  });

  // 处理绘制开始事件
  const handleDrawStart = (evt: any) => {
    const currentSketch = evt.feature;
    const geom = currentSketch.getGeometry();
    const currentListener = geom.on("change", (changeEvt: any) =>
      handleGeometryChange(changeEvt, tooltipElement, tooltip)
    );

    // 存储监听器以便后续清理
    (draw as any)._currentListener = currentListener;
  };

  draw.on("drawstart", handleDrawStart);

  // 监听地图点击事件，记录点击的坐标
  const clickHandler = async (evt: any) => {
    await addClickedPoint(evt.coordinate);
  };

  map.on("click", clickHandler);

  // 存储点击处理器以便后续清理
  (draw as any)._clickHandler = clickHandler;

  return draw;
};

/**
 * 自定义圆形测量交互
 */
export const createCustomCircleMeasurement = async (
  map: any,
  source: any,
  tooltipElement: HTMLElement,
  tooltip: any
) => {
  const { Feature } = await import("ol");
  const { Point, Circle } = await import("ol/geom");
  const { Style, Circle: CircleStyle, Fill, Stroke } = await import("ol/style");

  let isDrawing = false;
  let centerCoordinate: any = null;
  let centerFeature: any = null;
  let circleFeature: any = null;
  let currentClickedPoints: Array<[number, number]> = [];

  // 第一次点击 - 设置圆心
  const clickHandler = async (evt: any) => {
    if (!isDrawing) {
      // 开始绘制：设置圆心
      isDrawing = true;
      centerCoordinate = evt.coordinate;

      // 记录点击点位
      const clickedPoint = await addClickedPoint(evt.coordinate);
      currentClickedPoints.push(clickedPoint);

      // 创建圆心点
      centerFeature = new Feature({
        geometry: new Point(centerCoordinate),
      });

      centerFeature.setStyle(
        new Style({
          image: new CircleStyle({
            radius: 5,
            fill: new Fill({
              color: MEASUREMENT_CONFIG.layerStyle.image.fillColor,
            }),
            stroke: new Stroke({
              color: MEASUREMENT_CONFIG.layerStyle.stroke.color,
              width: 2,
            }),
          }),
        })
      );

      source.addFeature(centerFeature);

      // 创建初始圆形（半径为0）
      circleFeature = new Feature({
        geometry: new Circle(centerCoordinate, 1), // 初始半径1米
      });

      source.addFeature(circleFeature);

      // 开始跟踪鼠标移动
      map.on("pointermove", mouseMoveHandler);

      console.log("圆心已设置，移动鼠标调整半径");
    }
  };

  // 鼠标移动 - 实时更新圆形大小
  const mouseMoveHandler = async (evt: any) => {
    if (isDrawing && centerCoordinate && circleFeature) {
      const currentCoordinate = evt.coordinate;

      // 计算投影坐标系中的半径（用于显示圆形）
      const dx = currentCoordinate[0] - centerCoordinate[0];
      const dy = currentCoordinate[1] - centerCoordinate[1];
      const radiusInProjection = Math.sqrt(dx * dx + dy * dy);

      // 更新圆形（使用投影坐标）
      circleFeature.getGeometry().setRadius(Math.max(radiusInProjection, 1));

      // 计算真实的地理距离用于显示
      const { getDistance } = await import("ol/sphere");
      const { toLonLat } = await import("ol/proj");

      const centerLonLat = toLonLat(centerCoordinate);
      const currentLonLat = toLonLat(currentCoordinate);

      // 使用球面距离计算真实距离
      const radiusInMeters = getDistance(centerLonLat, currentLonLat);

      // 更新tooltip（使用地理距离）
      if (tooltipElement && tooltip) {
        const { formatRadius, formatDiameter } = await import("./utils");
        const output = `半径: ${formatRadius(
          radiusInMeters
        )} | 直径: ${formatDiameter(radiusInMeters * 2)}`;
        tooltipElement.innerHTML = output;
        tooltip.setPosition(centerCoordinate);
      }
    }
  };

  // 双击 - 完成圆形测量
  const doubleClickHandler = async (evt: any) => {
    if (isDrawing) {
      // 阻止地图的默认双击放大行为
      evt.preventDefault();
      evt.stopPropagation();
      if (evt.originalEvent) {
        evt.originalEvent.preventDefault();
        evt.originalEvent.stopPropagation();
      }

      // 停止绘制
      isDrawing = false;
      map.un("click", clickHandler);
      map.un("pointermove", mouseMoveHandler);
      map.un("dblclick", doubleClickHandler);

      console.log("双击完成圆形测量");

      // 记录最终点击位置
      const finalPoint = await addClickedPoint(evt.coordinate);
      currentClickedPoints.push(finalPoint);

      // 将当前的临时tooltip转换为永久的测量结果tooltip
      if (tooltipElement) {
        tooltipElement.className = "measurement-result-tooltip";
        if (centerCoordinate) {
          tooltipElement.setAttribute(
            "data-circle-center",
            `${centerCoordinate[0]},${centerCoordinate[1]}`
          );
        }
      }

      // 生成测量结果
      if (circleFeature) {
        const geom = circleFeature.getGeometry();
        const result = await generateCircleMeasurementResult(
          geom,
          currentClickedPoints
        );

        // 通过回调函数通知Vue组件
        const callback = getMeasurementCompleteCallback();
        if (callback) {
          callback(result);
          console.log("圆形测量完成，已通过回调函数通知Vue组件:", result.formattedValue);
        } else {
          console.warn("测量完成回调函数未设置");
        }
      }
    }
  };

  // 绑定事件监听器
  map.on("click", clickHandler);
  map.on("dblclick", doubleClickHandler);

  // 阻止地图默认的双击放大行为（只在自定义圆形测量期间）
  const preventDefaultDblClick = (evt: any) => {
    if (isDrawing) {
      evt.preventDefault();
      evt.stopPropagation();
    }
  };

  // 在DOM级别阻止双击事件的默认行为
  const mapElement = map.getTargetElement();
  if (mapElement) {
    mapElement.addEventListener("dblclick", preventDefaultDblClick);
  }

  // 保存清理函数
  const cleanup = () => {
    map.un("click", clickHandler);
    map.un("pointermove", mouseMoveHandler);
    map.un("dblclick", doubleClickHandler);

    // 移除DOM级别的双击事件监听器
    if (mapElement) {
      mapElement.removeEventListener("dblclick", preventDefaultDblClick);
    }
  };

  return { cleanup, currentClickedPoints };
};

/**
 * 生成圆形测量结果
 */
const generateCircleMeasurementResult = async (
  geom: any,
  clickedPoints: Array<[number, number]>
) => {
  const { toLonLat } = await import("ol/proj");
  const center = geom.getCenter();
  const radius = geom.getRadius();
  const diameter = radius * 2;

  // 转换圆心坐标为经纬度
  const centerLonLat = toLonLat(center);

  const { formatRadius, formatDiameter } = await import("./utils");

  return {
    type: "circle" as const,
    value: radius, // 主要值为半径
    unit: "km",
    formattedValue: `半径: ${formatRadius(radius)} | 直径: ${formatDiameter(
      diameter
    )}`,
    center: [centerLonLat[0], centerLonLat[1]] as [number, number],
    radius: radius,
    diameter: diameter,
    clickedPoints: [...clickedPoints], // 复制点击点位数组
  };
};
