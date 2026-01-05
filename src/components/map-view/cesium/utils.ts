/**
 * Cesium 3D地图工具函数
 */

import * as Cesium from "cesium";
import { FeatureType, getFeatureTypeDisplayName } from "../config";
import { FeatureTypeResult3D, ImageLoadingConfig } from "./types";

/**
 * 识别Cesium实体类型
 */
export const identifyFeatureType = (entity: any): FeatureTypeResult3D => {
  if (!entity) {
    return { type: FeatureType.UNKNOWN };
  }
  try {
    // 获取实体的属性
    const properties = entity.properties || {};
    const entityData = entity.entityData || {};

    // 检查是否是聚合点（通过clusteredFeatures属性判断）
    const clusteredFeatures =
      entityData.clusteredFeatures || entity.clusteredFeatures;
    if (clusteredFeatures && clusteredFeatures.length > 1) {
      return {
        type: FeatureType.CLUSTER_POINT,
        data: {
          clusterSize: clusteredFeatures.length,
          layerType: entityData.layerType || "unknown",
        },
        clusteredFeatures,
      };
    }

    // 检查实体的featureType属性
    const featureType =
      properties.featureType || entityData.featureType || entity.featureType;
    if (featureType) {
      switch (featureType) {
        case "pipe_point":
          return { type: FeatureType.PIPE_POINT, data: properties };
        case "pipe_line":
          return { type: FeatureType.PIPE_LINE, data: properties };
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
        case "measurement_distance":
          return { type: FeatureType.MEASUREMENT_DISTANCE, data: properties };
        case "measurement_area":
          return { type: FeatureType.MEASUREMENT_AREA, data: properties };
        case "measurement_circle":
          return { type: FeatureType.MEASUREMENT_CIRCLE, data: properties };
      }
    }

    // 检查测量类型属性
    const measurementType =
      properties.measurementType || entityData.measurementType;
    if (measurementType) {
      switch (measurementType) {
        case "distance":
          return { type: FeatureType.MEASUREMENT_DISTANCE, data: properties };
        case "area":
          return { type: FeatureType.MEASUREMENT_AREA, data: properties };
        case "circle":
          return { type: FeatureType.MEASUREMENT_CIRCLE, data: properties };
      }
    }

    // 根据实体的几何类型推断
    if (entity.billboard) {
      // 有billboard的实体通常是点
      if (entity.id && entity.id.includes("marker")) {
        return { type: FeatureType.MARKER_POINT, data: properties };
      }
      return { type: FeatureType.CUSTOM_POINT, data: properties };
    }

    if (entity.polyline) {
      // 线要素
      if (entity.id && entity.id.includes("track")) {
        return { type: FeatureType.TRACK_LINE, data: properties };
      }
      return { type: FeatureType.CUSTOM_LINE, data: properties };
    }

    if (entity.polygon) {
      // 多边形要素
      if (entity.id && entity.id.includes("area")) {
        return { type: FeatureType.AREA_POLYGON, data: properties };
      }
      return { type: FeatureType.MEASUREMENT_AREA, data: properties };
    }

    if (entity.ellipse) {
      // 椭圆/圆形要素
      return { type: FeatureType.MEASUREMENT_CIRCLE, data: properties };
    }

    // 检查数据源来源
    const dataSource = entity.entityCollection?.owner;
    if (dataSource) {
      const dataSourceName = dataSource.name || "";
      if (dataSourceName.includes("pipeline")) {
        return { type: FeatureType.PIPE_POINT, data: properties };
      }
      if (dataSourceName.includes("markers")) {
        return { type: FeatureType.MARKER_POINT, data: properties };
      }
      if (dataSourceName.includes("tracks")) {
        return { type: FeatureType.TRACK_LINE, data: properties };
      }
      if (dataSourceName.includes("areas")) {
        return { type: FeatureType.AREA_POLYGON, data: properties };
      }
    }

    // 默认返回未知类型
    return { type: FeatureType.UNKNOWN, data: properties };
  } catch (error) {
    console.error("识别Cesium实体类型时出错:", error);
    return { type: FeatureType.UNKNOWN };
  }
};

/**
 * 设置实体的要素类型标识
 */
export const setFeatureType = (
  entity: any,
  type: FeatureType,
  additionalData?: any
): void => {
  if (!entity) return;

  try {
    // 设置要素类型
    if (!entity.properties) {
      entity.properties = {};
    }
    entity.properties.featureType = type;

    // 添加额外数据
    if (additionalData) {
      Object.keys(additionalData).forEach((key) => {
        entity.properties[key] = additionalData[key];
      });
    }

    // 设置实体数据（用于更方便的访问）
    entity.entityData = {
      featureType: type,
      ...additionalData,
    };

    console.log(
      `🏷️ 实体类型标识已设置: ${entity.id} -> ${getFeatureTypeDisplayName(
        type
      )}`
    );
  } catch (error) {
    console.error("设置实体类型标识失败:", error);
  }
};

/**
 * 创建安全的备用图像
 */
export const createSafeFallbackImage = (): Promise<HTMLCanvasElement> => {
  const canvas = document.createElement("canvas");
  canvas.width = 1;
  canvas.height = 1;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    ctx.clearRect(0, 0, 1, 1);
  }
  return Promise.resolve(canvas);
};

/**
 * 修复图像加载失败的问题
 */
export const fixImageLoading = (): void => {
  // 保存原始方法引用
  const originalFetchImage = (Cesium.Resource.prototype as any).fetchImage;
  const originalFetchArrayBuffer = (Cesium.Resource.prototype as any)
    .fetchArrayBuffer;
  const originalFetchText = (Cesium.Resource.prototype as any).fetchText;

  // 只在确实需要时重写 fetchImage 方法
  if (originalFetchImage) {
    (Cesium.Resource.prototype as any).fetchImage = function (options: any) {
      const url = (this as any)._url || (this as any).url || "";
      const isSvg = url.toLowerCase().includes(".svg");

      // 减少日志输出，只在特殊情况下输出
      if (isSvg || url.includes("problem")) {
        console.log("处理特殊图像:", url, { isSvg });
      }

      // 特殊处理 SVG 图像
      if (isSvg) {
        return new Promise((resolve) => {
          const image = new Image();

          image.onload = () => {
            try {
              const canvas = document.createElement("canvas");
              canvas.width = image.width || 64;
              canvas.height = image.height || 64;
              const ctx = canvas.getContext("2d");
              if (ctx) {
                ctx.drawImage(image, 0, 0, canvas.width, canvas.height);
                resolve(canvas);
              } else {
                resolve(image);
              }
            } catch (e) {
              console.warn("SVG转换失败，使用备用图像:", e);
              resolve(createSafeFallbackImage());
            }
          };

          image.onerror = () => {
            console.warn("SVG图像加载失败，使用备用图像:", url);
            resolve(createSafeFallbackImage());
          };

          image.crossOrigin = "anonymous";
          image.src = url;
        });
      }

      // 对于其他图像，先尝试原始方法
      try {
        const result = originalFetchImage.call(this, options);
        if (result && typeof result.then === "function") {
          return result.catch((error: any) => {
            // 只在特定错误类型时输出日志
            if (
              error.message &&
              error.message.includes("could not be decoded")
            ) {
              console.warn("检测到图像解码错误:", url, error.message);

              // 尝试重新加载图像
              return new Promise((resolve) => {
                const image = new Image();
                image.onload = () => resolve(image);
                image.onerror = () => {
                  console.warn("重新加载失败，使用备用图像:", url);
                  resolve(createSafeFallbackImage());
                };
                image.crossOrigin = "anonymous";
                image.src = url;
              });
            }

            // 对于其他类型的错误，静默处理
            return createSafeFallbackImage();
          });
        }
        return result;
      } catch (error) {
        console.warn("fetchImage 调用失败:", url, error);
        return createSafeFallbackImage();
      }
    };
  }

  // 简化其他方法的修复
  if (originalFetchArrayBuffer) {
    (Cesium.Resource.prototype as any).fetchArrayBuffer = function (
      options: any
    ) {
      try {
        const result = originalFetchArrayBuffer.call(this, options);
        if (result && typeof result.catch === "function") {
          return result.catch(() => new ArrayBuffer(0));
        }
        return result;
      } catch {
        return Promise.resolve(new ArrayBuffer(0));
      }
    };
  }

  if (originalFetchText) {
    (Cesium.Resource.prototype as any).fetchText = function (options: any) {
      try {
        const result = originalFetchText.call(this, options);
        if (result && typeof result.catch === "function") {
          return result.catch(() => "");
        }
        return result;
      } catch {
        return Promise.resolve("");
      }
    };
  }
};

/**
 * 自定义相机鼠标交互
 */
export const customCameraInteraction = (viewer: any): void => {
  // 1. 禁用默认的左键双击放大功能
  viewer.cesiumWidget.screenSpaceEventHandler.removeInputAction(
    Cesium.ScreenSpaceEventType.LEFT_DOUBLE_CLICK
  );

  // 2. 设置相机的倾斜操作为【鼠标右键拖动】
  viewer.scene.screenSpaceCameraController.tiltEventTypes = [
    Cesium.CameraEventType.RIGHT_DRAG,
  ];

  // 3. 设置相机的缩放操作为【鼠标中键拖动】和【滚轮滚动】
  viewer.scene.screenSpaceCameraController.zoomEventTypes = [
    Cesium.CameraEventType.MIDDLE_DRAG,
    Cesium.CameraEventType.WHEEL,
    Cesium.CameraEventType.PINCH, // (适用于触摸设备)
  ];

  // 4. 设置相机的平移操作为【鼠标左键拖动】
  viewer.scene.screenSpaceCameraController.rotateEventTypes = [
    Cesium.CameraEventType.LEFT_DRAG,
  ];

  // 5. 移除视角限制，允许用户自由倾斜相机
  const cameraController = viewer.scene.screenSpaceCameraController;

  // 移除最小和最大倾斜角度限制，允许完全自由的视角控制
  cameraController.minimumCollisionTimeToStop = 0.1;
  cameraController.enableCollisionDetection = true;
  cameraController.minimumCollisionTerrainHeight = 1;

  // 允许相机无限制倾斜（删除默认的角度限制）
  // Cesium默认会限制相机不能完全倾斜到地面以下，这里移除这个限制
  if (cameraController.constrainedAxis) {
    cameraController.constrainedAxis = undefined;
  }

  console.log("相机鼠标交互已自定义，视角限制已移除");
};

/**
 * 等待容器尺寸就绪
 */
export const waitForContainerSize = async (
  container: HTMLElement,
  maxAttempts = 50,
  interval = 100
): Promise<{ width: number; height: number }> => {
  for (let i = 0; i < maxAttempts; i++) {
    const rect = container.getBoundingClientRect();
    const computedStyle = window.getComputedStyle(container);

    console.log(`容器尺寸检查 (${i + 1}/${maxAttempts}):`, {
      width: rect.width,
      height: rect.height,
      display: computedStyle.display,
      visibility: computedStyle.visibility,
    });

    if (rect.width > 0 && rect.height > 0) {
      console.log("✅ 容器尺寸验证通过:", {
        width: rect.width,
        height: rect.height,
      });
      return { width: rect.width, height: rect.height };
    }

    // 如果容器被隐藏，尝试等待
    if (
      computedStyle.display === "none" ||
      computedStyle.visibility === "hidden"
    ) {
      console.warn(
        `⚠️ 容器被隐藏 (display: ${computedStyle.display}, visibility: ${computedStyle.visibility})，等待显示...`
      );
    }

    await new Promise((resolve) => setTimeout(resolve, interval));
  }

  throw new Error(
    `容器尺寸验证失败：在 ${
      maxAttempts * interval
    }ms 内容器尺寸仍为 0。当前尺寸: ${
      container.getBoundingClientRect().width
    }x${container.getBoundingClientRect().height}`
  );
};
