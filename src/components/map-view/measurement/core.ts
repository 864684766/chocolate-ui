/**
 * 2D测量核心功能
 */

import { ref } from "vue";
import {
  MeasurementResult,
  MeasurementState,
  LayerRefs,
  DrawRefs,
  CleanupOptions,
} from "./types";
import {
  createLineVectorLayer,
  createAreaVectorLayer,
  createCircleVectorLayer,
} from "./layers";
import {
  createLineDrawInteraction,
  createAreaDrawInteraction,
  createCustomCircleMeasurement,
} from "./interactions";
import {
  createMeasureTooltipElement,
  resetMouseStyle,
  formatLength,
  formatArea,
} from "./utils";

// 全局状态管理
let measurementState: MeasurementState = {
  currentSketch: null,
  currentListener: null,
  currentDraw: null,
  currentDrawingHandler: null,
  currentClickedPoints: [],
  globalMeasureTooltipElement: null,
  globalMeasureTooltip: null,
};

// 图层引用
const layerRefs: LayerRefs = {
  lineVectorLayer: ref(null),
  areaVectorLayer: ref(null),
  circleVectorLayer: ref(null),
};

// 绘制交互引用
const drawRefs: DrawRefs = {
  lineDraw: ref(null),
  areaDraw: ref(null),
  circleDraw: ref(null),
};

// 测量完成回调函数
let measurementCompleteCallback: ((result: MeasurementResult) => void) | null =
  null;

/**
 * 设置测量完成回调函数
 */
export const setMeasurementCompleteCallback = (
  callback: (result: MeasurementResult) => void
) => {
  measurementCompleteCallback = callback;
  console.log("2D测量完成回调函数已设置");
};

/**
 * 获取测量完成回调函数
 */
export const getMeasurementCompleteCallback = () => {
  return measurementCompleteCallback;
};

/**
 * 创建全局测量提示
 */
const createGlobalMeasureTooltip = async (map: any) => {
  const Overlay = await import("ol/Overlay");

  // 清理可能存在的旧临时tooltip元素
  if (
    measurementState.globalMeasureTooltipElement &&
    measurementState.globalMeasureTooltipElement.parentNode
  ) {
    measurementState.globalMeasureTooltipElement.parentNode.removeChild(
      measurementState.globalMeasureTooltipElement
    );
  }

  // 移除之前的临时tooltip overlay
  if (measurementState.globalMeasureTooltip) {
    map.removeOverlay(measurementState.globalMeasureTooltip);
  }

  measurementState.globalMeasureTooltipElement = createMeasureTooltipElement();
  measurementState.globalMeasureTooltip = new Overlay.default({
    element: measurementState.globalMeasureTooltipElement,
    offset: [0, -15],
    positioning: "bottom-center",
  });

  map.addOverlay(measurementState.globalMeasureTooltip);
};

/**
 * 将当前的临时tooltip转换为永久的测量结果tooltip
 */
const convertToResultTooltip = async (circleCenter?: [number, number]) => {
  if (
    measurementState.globalMeasureTooltipElement &&
    measurementState.globalMeasureTooltip
  ) {
    // 为当前tooltip元素添加结果标记类
    measurementState.globalMeasureTooltipElement.className =
      "measurement-result-tooltip";

    // 如果是圆形测量，为tooltip添加圆心坐标标识
    if (circleCenter) {
      measurementState.globalMeasureTooltipElement.setAttribute(
        "data-circle-center",
        `${circleCenter[0]},${circleCenter[1]}`
      );
    }

    // 清空全局tooltip引用，这样下次测量会创建新的tooltip
    measurementState.globalMeasureTooltipElement = null;
    measurementState.globalMeasureTooltip = null;

    console.log("临时tooltip已转换为永久测量结果tooltip");
  }
};

/**
 * 清理测量状态
 */
const cleanupMeasurementState = async (map: any, options: CleanupOptions) => {
  const { unByKey } = await import("ol/Observable");

  // 清理当前监听器
  if (measurementState.currentListener) {
    unByKey(measurementState.currentListener);
    measurementState.currentListener = null;
  }

  // 移除绘制交互
  if (options.removeInteractions) {
    if (drawRefs.lineDraw.value) {
      map.removeInteraction(drawRefs.lineDraw.value);
      drawRefs.lineDraw.value = null;
    }

    if (drawRefs.areaDraw.value) {
      map.removeInteraction(drawRefs.areaDraw.value);
      drawRefs.areaDraw.value = null;
    }

    if (drawRefs.circleDraw.value) {
      map.removeInteraction(drawRefs.circleDraw.value);
      drawRefs.circleDraw.value = null;
    }
  }

  // 重置当前绘制引用
  measurementState.currentDraw = null;

  // 清理自定义绘制处理器
  if (measurementState.currentDrawingHandler) {
    measurementState.currentDrawingHandler();
    measurementState.currentDrawingHandler = null;
  }

  // 移除图层（仅clearMeasure时使用）
  if (options.removeLayers) {
    if (layerRefs.lineVectorLayer.value) {
      const lineSource = layerRefs.lineVectorLayer.value.getSource();
      if (lineSource) {
        lineSource.clear();
      }
      map.removeLayer(layerRefs.lineVectorLayer.value);
      layerRefs.lineVectorLayer.value = null;
      console.log("距离测量图层已清除");
    }

    if (layerRefs.areaVectorLayer.value) {
      const areaSource = layerRefs.areaVectorLayer.value.getSource();
      if (areaSource) {
        areaSource.clear();
      }
      map.removeLayer(layerRefs.areaVectorLayer.value);
      layerRefs.areaVectorLayer.value = null;
      console.log("面积测量图层已清除");
    }

    if (layerRefs.circleVectorLayer.value) {
      const circleSource = layerRefs.circleVectorLayer.value.getSource();
      if (circleSource) {
        circleSource.clear();
      }
      map.removeLayer(layerRefs.circleVectorLayer.value);
      layerRefs.circleVectorLayer.value = null;
      console.log("圆形测量图层已清除");
    }
  }

  // 清理overlays
  if (options.clearOverlays) {
    if (options.removeLayers) {
      // 清除所有overlays（clearMeasure）
      map.getOverlays().clear();

      // 同时清除所有DOM中的测量结果tooltip
      const tooltips = document.querySelectorAll(".measurement-result-tooltip");
      tooltips.forEach((tooltip: any) => {
        if (tooltip.parentNode) {
          tooltip.parentNode.removeChild(tooltip);
        }
      });

      console.log("已清除所有测量overlays和tooltips");
    } else {
      // 只清除临时的绘制tooltip，保留已完成测量的tooltips（stopMeasurement）
      const overlays = map.getOverlays().getArray().slice();
      overlays.forEach((overlay: any) => {
        const element = overlay.getElement();
        if (element) {
          // 保留标记为测量结果的tooltip
          if (element.className === "measurement-result-tooltip") {
            return; // 跳过，不删除测量结果tooltip
          }

          // 删除临时的帮助提示和绘制中的tooltip
          const classList = element.classList;
          if (
            classList.contains("hidden") ||
            element.innerHTML.includes("测距") ||
            element.innerHTML.includes("测面") ||
            element.innerHTML.includes("测圆") ||
            element.innerHTML.includes("请点击") ||
            element.innerHTML.includes("继续点击") ||
            overlay === measurementState.globalMeasureTooltip // 删除当前的临时tooltip
          ) {
            map.removeOverlay(overlay);
          }
        }
      });
    }
  }

  // 重置鼠标样式
  resetMouseStyle(map);

  // 重置全局变量
  measurementState.currentSketch = null;
  measurementState.currentListener = null;
  // 只有在清除所有图层时才重置tooltip变量（clearMeasure）
  if (options.removeLayers) {
    measurementState.globalMeasureTooltipElement = null;
    measurementState.globalMeasureTooltip = null;
  }
  measurementState.currentClickedPoints = [];
};

/**
 * 清理绘制交互
 */
const cleanupDrawInteraction = async (map: any, draw: any) => {
  // 移除交互
  if (draw) {
    console.log("cleanupDrawInteraction", draw);

    // 清理点击事件监听器
    if ((draw as any)._clickHandler) {
      map.un("click", (draw as any)._clickHandler);
      (draw as any)._clickHandler = null;
    }

    // 清理几何变化监听器
    if ((draw as any)._currentListener) {
      const { unByKey } = await import("ol/Observable");
      unByKey((draw as any)._currentListener);
      (draw as any)._currentListener = null;
    }

    map.removeInteraction(draw);
  }

  // 彻底重置鼠标样式
  resetMouseStyle(map);
};

/**
 * 生成测量结果
 */
const generateMeasurementResult = async (
  geom: any
): Promise<MeasurementResult> => {
  const { LineString, Polygon, Circle } = await import("ol/geom");
  const { toLonLat } = await import("ol/proj");

  if (geom instanceof LineString) {
    // 距离测量结果
    const coordinates = geom.getCoordinates();
    const lonLatCoords = coordinates.map((coord: any) => {
      const lonLat = toLonLat(coord);
      return [lonLat[0], lonLat[1]] as [number, number];
    });

    const length = geom.getLength();
    return {
      type: "distance",
      value: length,
      unit: "km",
      coordinates: lonLatCoords,
      formattedValue: formatLength(geom),
      clickedPoints: [...measurementState.currentClickedPoints],
    };
  } else if (geom instanceof Polygon) {
    // 面积测量结果
    const coordinates = geom.getCoordinates()[0];
    const lonLatCoords = coordinates.map((coord: any) => {
      const lonLat = toLonLat(coord);
      return [lonLat[0], lonLat[1]] as [number, number];
    });

    const area = geom.getArea();
    return {
      type: "area",
      value: area,
      unit: "km²",
      coordinates: lonLatCoords.slice(0, -1), // 移除最后一个重复坐标
      formattedValue: formatArea(geom),
      clickedPoints: [...measurementState.currentClickedPoints],
    };
  } else if (geom instanceof Circle) {
    // 圆形测量结果
    const center = geom.getCenter();
    const radius = geom.getRadius();
    const diameter = radius * 2;

    // 转换圆心坐标为经纬度
    const centerLonLat = toLonLat(center);

    const { formatRadius, formatDiameter } = await import("./utils");

    return {
      type: "circle",
      value: radius, // 主要值为半径
      unit: "km",
      formattedValue: `半径: ${formatRadius(radius)} | 直径: ${formatDiameter(
        diameter
      )}`,
      center: [centerLonLat[0], centerLonLat[1]] as [number, number],
      radius: radius,
      diameter: diameter,
      clickedPoints: [...measurementState.currentClickedPoints],
    };
  }

  throw new Error("不支持的几何类型");
};

/**
 * 测量距离
 */
export const measureLine = async (map: any) => {
  // 停止当前测量（如果有的话），但保留已有结果
  await stopMeasurement(map);

  // 创建或复用距离测量图层
  if (!layerRefs.lineVectorLayer.value) {
    layerRefs.lineVectorLayer.value = await createLineVectorLayer();
    map.addLayer(layerRefs.lineVectorLayer.value);
  }

  const source = layerRefs.lineVectorLayer.value.getSource();

  // 使用全局变量，避免闭包
  await createGlobalMeasureTooltip(map);

  // 创建并添加距离测量交互
  drawRefs.lineDraw.value = await createLineDrawInteraction(
    map,
    source,
    measurementState.globalMeasureTooltipElement,
    measurementState.globalMeasureTooltip
  );
  measurementState.currentDraw = drawRefs.lineDraw.value;
  if (drawRefs.lineDraw.value) {
    drawRefs.lineDraw.value.on("drawstart", (event: any) => {
      measurementState.currentSketch = event.feature;
    });

    drawRefs.lineDraw.value.on("drawend", (event: any) => {
      measurementState.currentSketch = event.feature;
    });
  }
  map.addInteraction(drawRefs.lineDraw.value);
};

/**
 * 测量面积
 */
export const measurePolygon = async (map: any) => {
  // 停止当前测量（如果有的话），但保留已有结果
  await stopMeasurement(map);

  // 创建或复用面积测量图层
  if (!layerRefs.areaVectorLayer.value) {
    layerRefs.areaVectorLayer.value = await createAreaVectorLayer();
    map.addLayer(layerRefs.areaVectorLayer.value);
  }

  const source = layerRefs.areaVectorLayer.value.getSource();

  // 使用全局变量，避免闭包
  await createGlobalMeasureTooltip(map);

  // 创建并添加面积测量交互
  drawRefs.areaDraw.value = await createAreaDrawInteraction(
    map,
    source,
    measurementState.globalMeasureTooltipElement,
    measurementState.globalMeasureTooltip
  );
  measurementState.currentDraw = drawRefs.areaDraw.value;
  if (drawRefs.areaDraw.value) {
    drawRefs.areaDraw.value.on("drawstart", (event: any) => {
      measurementState.currentSketch = event.feature;
    });

    drawRefs.areaDraw.value.on("drawend", (event: any) => {
      measurementState.currentSketch = event.feature;
    });
  }
  map.addInteraction(drawRefs.areaDraw.value);
};

/**
 * 测量圆形范围
 */
export const measureCircle = async (map: any) => {
  // 停止当前测量（如果有的话），但保留已有结果
  await stopMeasurement(map);

  // 创建或复用圆形测量图层
  if (!layerRefs.circleVectorLayer.value) {
    layerRefs.circleVectorLayer.value = await createCircleVectorLayer();
    map.addLayer(layerRefs.circleVectorLayer.value);
  }

  const source = layerRefs.circleVectorLayer.value.getSource();

  // 使用全局变量，避免闭包
  await createGlobalMeasureTooltip(map);

  console.log(
    "开始圆形范围测量 - 单击设置圆心，移动鼠标设置半径，双击完成测量"
  );

  // 自定义圆形测量交互逻辑
  const { cleanup, currentClickedPoints } = await createCustomCircleMeasurement(
    map,
    source,
    measurementState.globalMeasureTooltipElement,
    measurementState.globalMeasureTooltip
  );

  measurementState.currentDrawingHandler = cleanup;
  measurementState.currentClickedPoints = currentClickedPoints;
};

/**
 * 完成当前测量（手动结束绘制）
 */
export const finishCurrentMeasurement = async (
  map: any
): Promise<MeasurementResult | null> => {
  if (measurementState.currentDraw && measurementState.currentSketch) {
    try {
      // 手动结束绘制：调用Draw的finishDrawing方法
      if (typeof measurementState.currentDraw.finishDrawing === "function") {
        measurementState.currentDraw.finishDrawing();
        console.log("手动完成测量绘制");

        // 获取测量结果
        const geom = measurementState.currentSketch.getGeometry();
        const result = await generateMeasurementResult(geom);

        // 将当前的临时tooltip转换为永久的测量结果tooltip
        // 只有圆形测量需要传递圆心坐标
        const { Circle } = await import("ol/geom");
        if (geom instanceof Circle) {
          const center = geom.getCenter();
          await convertToResultTooltip([center[0], center[1]]);
        } else {
          await convertToResultTooltip();
        }

        // 立即执行清理逻辑，不等待drawend事件
        await cleanupDrawInteraction(map, measurementState.currentDraw);

        // 调用回调函数通知Vue组件更新UI状态
        if (measurementCompleteCallback) {
          measurementCompleteCallback(result);
          console.log("测量完成，已通过回调函数通知Vue组件");
        } else {
          console.warn("测量完成回调函数未设置");
        }

        return result;
      } else {
        console.warn("Draw对象没有finishDrawing方法");
        await stopMeasurement(map);
        return null;
      }
    } catch (error) {
      console.warn("无法手动完成绘制，可能没有足够的点:", error);
      // 如果无法完成绘制，则停止测量
      await stopMeasurement(map);
      return null;
    }
  } else {
    // 如果没有正在绘制的内容，直接停止测量
    await stopMeasurement(map);
    return null;
  }
};

/**
 * 停止当前测量（不清除已有结果）
 */
export const stopMeasurement = async (map: any) => {
  // 使用公共清理逻辑
  await cleanupMeasurementState(map, {
    removeInteractions: true,
    removeLayers: false,
    clearOverlays: true,
  });

  console.log("停止测量（保留已有结果）");
};

/**
 * 清空测量图层
 */
export const clearMeasure = async (map: any) => {
  // 使用公共清理逻辑
  await cleanupMeasurementState(map, {
    removeInteractions: true,
    removeLayers: true,
    clearOverlays: true,
  });

  console.log("测量图层已清空");
};

/**
 * 获取圆形编辑状态（已移除控制点功能）
 */
export const getCircleEditingState = () => {
  return {
    isEditing: false, // 2D圆形测量已改为直接完成，无编辑状态
    hasControlPoint: false,
    hasModifyInteraction: false,
  };
};
