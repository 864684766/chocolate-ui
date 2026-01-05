/**
 * 2D测量图层创建函数
 */

import { MEASUREMENT_CONFIG } from "../config";

/**
 * 创建距离测量图层
 */
export const createLineVectorLayer = async () => {
  const VectorSource = await import("ol/source/Vector");
  const VectorLayer = await import("ol/layer/Vector");
  const { Style, Fill, Stroke, Circle } = await import("ol/style");

  const source = new VectorSource.default();
  return new VectorLayer.default({
    source: source,
    style: new Style({
      fill: new Fill({
        color: MEASUREMENT_CONFIG.layerStyle.fill.color,
      }),
      stroke: new Stroke({
        color: MEASUREMENT_CONFIG.layerStyle.stroke.color,
        width: MEASUREMENT_CONFIG.layerStyle.stroke.width,
      }),
      image: new Circle({
        radius: MEASUREMENT_CONFIG.layerStyle.image.radius,
        fill: new Fill({
          color: MEASUREMENT_CONFIG.layerStyle.image.fillColor,
        }),
      }),
    }),
    zIndex: MEASUREMENT_CONFIG.layerStyle.zIndex,
  });
};

/**
 * 创建面积测量图层
 */
export const createAreaVectorLayer = async () => {
  const VectorSource = await import("ol/source/Vector");
  const VectorLayer = await import("ol/layer/Vector");
  const { Style, Fill, Stroke, Circle } = await import("ol/style");

  const source = new VectorSource.default();
  return new VectorLayer.default({
    source: source,
    style: new Style({
      fill: new Fill({
        color: MEASUREMENT_CONFIG.layerStyle.fill.color,
      }),
      stroke: new Stroke({
        color: MEASUREMENT_CONFIG.layerStyle.stroke.color,
        width: MEASUREMENT_CONFIG.layerStyle.stroke.width,
      }),
      image: new Circle({
        radius: MEASUREMENT_CONFIG.layerStyle.image.radius,
        fill: new Fill({
          color: MEASUREMENT_CONFIG.layerStyle.image.fillColor,
        }),
      }),
    }),
    zIndex: MEASUREMENT_CONFIG.layerStyle.zIndex,
  });
};

/**
 * 创建圆形测量图层
 */
export const createCircleVectorLayer = async () => {
  const VectorSource = await import("ol/source/Vector");
  const VectorLayer = await import("ol/layer/Vector");
  const { Style, Fill, Stroke, Circle } = await import("ol/style");

  const source = new VectorSource.default();
  return new VectorLayer.default({
    source: source,
    style: new Style({
      fill: new Fill({
        color: MEASUREMENT_CONFIG.layerStyle.fill.color,
      }),
      stroke: new Stroke({
        color: MEASUREMENT_CONFIG.layerStyle.stroke.color,
        width: MEASUREMENT_CONFIG.layerStyle.stroke.width,
      }),
      image: new Circle({
        radius: MEASUREMENT_CONFIG.layerStyle.image.radius,
        fill: new Fill({
          color: MEASUREMENT_CONFIG.layerStyle.image.fillColor,
        }),
      }),
    }),
    zIndex: MEASUREMENT_CONFIG.layerStyle.zIndex,
  });
};
