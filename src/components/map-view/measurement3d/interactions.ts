/**
 * 3D测量交互创建函数
 */

import * as CesiumLib from "cesium";
import { MEASUREMENT_CONFIG } from "../config";
import {
  createPointStyle,
  createLineStyle,
  createPolygonStyle,
  createLabelStyle,
  createAreaLabelStyle,
  createCircleLabelStyle,
} from "./styles";
import {
  calculateDistance,
  calculatePolygonArea,
  formatLength,
  formatArea,
  formatRadius,
  formatDiameter,
  tagAsMeasurement,
  twoPointsDistance,
} from "./utils";
import { TooltipTexts } from "./types";

/**
 * 创建距离测量交互
 */
export const createDistanceMeasurementInteraction = (
  viewer: any,
  tooltipTexts: TooltipTexts
) => {
  let activePoints: any[] = [];
  let activeEntity: any = null;
  let distanceLabelEntity: any = null;

  // 添加点击事件处理
  const handler = new CesiumLib.ScreenSpaceEventHandler(viewer.scene.canvas);

  handler.setInputAction(async (event: any) => {
    // 获取屏幕坐标对应的地理位置
    let pickedPosition = viewer.scene.pickPosition(event.position);
    if (!pickedPosition || !CesiumLib.defined(pickedPosition)) {
      pickedPosition = viewer.camera.pickEllipsoid(event.position);
    }

    if (pickedPosition && CesiumLib.defined(pickedPosition)) {
      const cartographic = CesiumLib.Cartographic.fromCartesian(pickedPosition);
      const longitude = CesiumLib.Math.toDegrees(cartographic.longitude);
      const latitude = CesiumLib.Math.toDegrees(cartographic.latitude);

      activePoints.push([longitude, latitude]);

      // 如果有两个或更多点，绘制线条
      if (activePoints.length >= 2) {
        const positions = activePoints.map((point) => {
          return CesiumLib.Cartesian3.fromDegrees(point[0], point[1]);
        });

        if (activeEntity) {
          if (activeEntity instanceof CesiumLib.Primitive) {
            viewer.scene.primitives.remove(activeEntity);
          } else {
            viewer.entities.remove(activeEntity);
          }
          activeEntity = null;
        }

        // 创建贴地线条
        activeEntity = tagAsMeasurement(
          viewer.entities.add({
            polyline: {
              positions: positions,
              ...createLineStyle(),
            },
          })
        );

        // 计算距离并创建或更新标签
        const distance = calculateDistance(positions);
        const lastPoint = positions[positions.length - 1];

        if (distanceLabelEntity) {
          // 更新现有标签
          distanceLabelEntity.position = lastPoint;
          distanceLabelEntity.label.text = formatLength(distance);
        } else {
          // 创建新标签（标记为测量实体）
          distanceLabelEntity = tagAsMeasurement(
            viewer.entities.add({
              position: lastPoint,
              label: {
                text: formatLength(distance),
                font: MEASUREMENT_CONFIG.tooltipStyle.fontSize + " sans-serif",
                fillColor: CesiumLib.Color.fromCssColorString(
                  MEASUREMENT_CONFIG.tooltipStyle.color
                ),
                backgroundColor: CesiumLib.Color.fromCssColorString(
                  MEASUREMENT_CONFIG.tooltipStyle.background
                ),
                showBackground: true, // 显示背景
                backgroundPadding: new CesiumLib.Cartesian2(8, 4),
                horizontalOrigin: CesiumLib.HorizontalOrigin.LEFT,
                verticalOrigin: CesiumLib.VerticalOrigin.BOTTOM,
                heightReference: CesiumLib.HeightReference.CLAMP_TO_GROUND,
                pixelOffset: new CesiumLib.Cartesian2(10, -10),
                scaleByDistance: new CesiumLib.NearFarScalar(
                  1.0,
                  1.0,
                  8000000.0,
                  0.8
                ),
                disableDepthTestDistance: Number.POSITIVE_INFINITY,
              },
            })
          );
        }
      }
    }
  }, CesiumLib.ScreenSpaceEventType.LEFT_CLICK);

  // 鼠标移动事件
  handler.setInputAction((event: any) => {
    if (activePoints.length > 0) {
      let pickedPosition = viewer.scene.pickPosition(event.endPosition);
      if (!pickedPosition || !CesiumLib.defined(pickedPosition)) {
        pickedPosition = viewer.camera.pickEllipsoid(event.endPosition);
      }

      if (pickedPosition && CesiumLib.defined(pickedPosition)) {
        const cartographic = CesiumLib.Cartographic.fromCartesian(
          pickedPosition
        );
        const longitude = CesiumLib.Math.toDegrees(cartographic.longitude);
        const latitude = CesiumLib.Math.toDegrees(cartographic.latitude);

        const tempPoints = [...activePoints, [longitude, latitude]];
        const positions = tempPoints.map((point) => {
          return CesiumLib.Cartesian3.fromDegrees(point[0], point[1]);
        });

        if (activeEntity) {
          if (activeEntity instanceof CesiumLib.Primitive) {
            viewer.scene.primitives.remove(activeEntity);
          } else {
            viewer.entities.remove(activeEntity);
          }
          activeEntity = null;
        }

        // 创建临时线条实体
        activeEntity = tagAsMeasurement(
          viewer.entities.add({
            polyline: {
              positions: positions,
              ...createLineStyle(),
            },
          })
        );
      }
    }
  }, CesiumLib.ScreenSpaceEventType.MOUSE_MOVE);

  return {
    handler,
    activePoints,
    activeEntity,
    distanceLabelEntity,
  };
};

/**
 * 创建面积测量交互
 */
export const createAreaMeasurementInteraction = (
  viewer: any,
  tooltipTexts: TooltipTexts
) => {
  let activePoints: any[] = [];
  let activeEntity: any = null;
  let activeOutlineEntity: any = null;
  let areaLabelEntity: any = null;

  // 添加点击事件处理
  const handler = new CesiumLib.ScreenSpaceEventHandler(viewer.scene.canvas);

  handler.setInputAction(async (event: any) => {
    // 获取屏幕坐标对应的地理位置
    let pickedPosition = viewer.scene.pickPosition(event.position);
    if (!pickedPosition || !CesiumLib.defined(pickedPosition)) {
      pickedPosition = viewer.camera.pickEllipsoid(event.position);
    }

    if (pickedPosition && CesiumLib.defined(pickedPosition)) {
      const cartographic = CesiumLib.Cartographic.fromCartesian(pickedPosition);
      const longitude = CesiumLib.Math.toDegrees(cartographic.longitude);
      const latitude = CesiumLib.Math.toDegrees(cartographic.latitude);

      activePoints.push([longitude, latitude]);

      // 如果有三个或更多点，绘制多边形
      if (activePoints.length >= 3) {
        const positions = activePoints.map((point) =>
          CesiumLib.Cartesian3.fromDegrees(point[0], point[1])
        );

        if (activeEntity) {
          if (activeEntity instanceof CesiumLib.Primitive) {
            viewer.scene.primitives.remove(activeEntity);
          } else {
            viewer.entities.remove(activeEntity);
          }
          activeEntity = null;
        }
        if (activeOutlineEntity) {
          viewer.entities.remove(activeOutlineEntity);
          activeOutlineEntity = null;
        }

        // 创建贴地多边形填充
        const polygonEntity = viewer.entities.add({
          polygon: {
            hierarchy: positions,
            ...createPolygonStyle(),
          },
        });

        // 创建贴地多边形边框线条
        const outlinePositions = [...positions, positions[0]]; // 闭合多边形
        const outlineEntity = viewer.entities.add({
          polyline: {
            positions: outlinePositions,
            ...createLineStyle(),
          },
        });

        activeEntity = polygonEntity;
        activeOutlineEntity = outlineEntity;

        // 计算面积并创建或更新标签
        try {
          const area = calculatePolygonArea(positions);
          const centerPosition = CesiumLib.BoundingSphere.fromPoints(
            positions
          ).center;

          if (areaLabelEntity) {
            // 更新现有标签
            areaLabelEntity.position = centerPosition;
            areaLabelEntity.label.text = formatArea(area);
          } else {
            // 创建新标签（标记为测量实体）
            areaLabelEntity = tagAsMeasurement(
              viewer.entities.add({
                position: centerPosition,
                label: {
                  text: formatArea(area),
                  font:
                    MEASUREMENT_CONFIG.tooltipStyle.fontSize + " sans-serif",
                  fillColor: CesiumLib.Color.fromCssColorString(
                    MEASUREMENT_CONFIG.tooltipStyle.color
                  ),
                  backgroundColor: CesiumLib.Color.fromCssColorString(
                    MEASUREMENT_CONFIG.tooltipStyle.background
                  ),
                  showBackground: true, // 显示背景
                  backgroundPadding: new CesiumLib.Cartesian2(8, 4),
                  horizontalOrigin: CesiumLib.HorizontalOrigin.CENTER,
                  verticalOrigin: CesiumLib.VerticalOrigin.BOTTOM,
                  heightReference: CesiumLib.HeightReference.CLAMP_TO_GROUND,
                  pixelOffset: new CesiumLib.Cartesian2(0, -10),
                  scaleByDistance: new CesiumLib.NearFarScalar(
                    1.0,
                    1.0,
                    8000000.0,
                    0.8
                  ),
                  disableDepthTestDistance: Number.POSITIVE_INFINITY,
                },
              })
            );
          }
        } catch (error) {
          console.warn("面积计算失败:", error);
          // 可以在这里处理或移除标签
          if (areaLabelEntity) {
            viewer.entities.remove(areaLabelEntity);
            areaLabelEntity = null;
          }
        }
      }
    }
  }, CesiumLib.ScreenSpaceEventType.LEFT_CLICK);

  // 鼠标移动事件
  handler.setInputAction((event: any) => {
    if (activePoints.length >= 1) {
      // 至少有1个点时就开始绘制
      let pickedPosition = viewer.scene.pickPosition(event.endPosition);
      if (!pickedPosition || !CesiumLib.defined(pickedPosition)) {
        pickedPosition = viewer.camera.pickEllipsoid(event.endPosition);
      }

      if (pickedPosition && CesiumLib.defined(pickedPosition)) {
        const cartographic = CesiumLib.Cartographic.fromCartesian(
          pickedPosition
        );
        const longitude = CesiumLib.Math.toDegrees(cartographic.longitude);
        const latitude = CesiumLib.Math.toDegrees(cartographic.latitude);

        const tempPoints = [...activePoints, [longitude, latitude]];
        const positions = tempPoints.map((point) =>
          CesiumLib.Cartesian3.fromDegrees(point[0], point[1])
        );

        if (activeEntity) {
          if (activeEntity instanceof CesiumLib.Primitive) {
            viewer.scene.primitives.remove(activeEntity);
          } else {
            viewer.entities.remove(activeEntity);
          }
          activeEntity = null;
        }
        if (activeOutlineEntity) {
          viewer.entities.remove(activeOutlineEntity);
          activeOutlineEntity = null;
        }

        if (tempPoints.length === 2) {
          // 只有两个点时，绘制临时线
          activeEntity = tagAsMeasurement(
            viewer.entities.add({
              polyline: {
                positions: positions,
                ...createLineStyle(),
              },
            })
          );
        } else if (tempPoints.length > 2) {
          // 超过两个点时，恢复使用Entity API配合高精度granularity进行渲染
          activeEntity = tagAsMeasurement(
            viewer.entities.add({
              polygon: {
                hierarchy: new CesiumLib.PolygonHierarchy(positions),
                material: CesiumLib.Color.fromCssColorString(
                  MEASUREMENT_CONFIG.layerStyle.fill.color
                ).withAlpha(0.3),
                clampToGround: true,
                granularity: CesiumLib.Math.toRadians(0.01),
              },
            })
          );

          // 单独创建边框实体
          const outlinePositions = [...positions, positions[0]];
          activeOutlineEntity = tagAsMeasurement(
            viewer.entities.add({
              polyline: {
                positions: outlinePositions,
                ...createLineStyle(),
              },
            })
          );
        }
      }
    }
  }, CesiumLib.ScreenSpaceEventType.MOUSE_MOVE);

  return {
    handler,
    activePoints,
    activeEntity,
    activeOutlineEntity,
    areaLabelEntity,
  };
};

/**
 * 创建圆形测量交互
 */
export const createCircleMeasurementInteraction = (
  viewer: any,
  tooltipTexts: TooltipTexts
) => {
  let circleCenterEntity: any = null;
  let temporaryCircleEntity: any = null;
  let circleResultEntity: any = null;
  let circleEndPoint: any = null;
  let circleCenterPoint: any = null;
  let handler: any = null;

  // 清除所有点击事件
  handler = new CesiumLib.ScreenSpaceEventHandler(viewer.scene.canvas);

  // 鼠标点击左键 - 设置圆心
  handler.setInputAction((event: any) => {
    // 如果已经有圆心了，不允许再次点击
    if (circleCenterEntity) {
      return;
    }

    // 屏幕坐标转为世界坐标
    let pickedPosition = viewer.scene.pickPosition(event.position);
    if (!pickedPosition || !CesiumLib.defined(pickedPosition)) {
      pickedPosition = viewer.camera.pickEllipsoid(event.position);
    }

    if (!pickedPosition || !CesiumLib.defined(pickedPosition)) return;

    const cartographic = CesiumLib.Cartographic.fromCartesian(pickedPosition);
    const lon = CesiumLib.Math.toDegrees(cartographic.longitude); // 经度
    const lat = CesiumLib.Math.toDegrees(cartographic.latitude); // 纬度

    // 设置中心点坐标和结束点坐标
    circleEndPoint = circleCenterPoint = {
      lon: lon,
      lat: lat,
      height: 0,
    };

    // 绘制圆心点
    createCircleCenterPoint([lon, lat]);

    // 开始绘制动态圆形
    drawDynamicCircle(circleCenterPoint);

    // 鼠标移动--实时绘制圆形
    handler.setInputAction((moveEvent: any) => {
      let movePickedPosition = viewer.scene.pickPosition(moveEvent.endPosition);
      if (!movePickedPosition || !CesiumLib.defined(movePickedPosition)) {
        movePickedPosition = viewer.camera.pickEllipsoid(moveEvent.endPosition);
      }

      if (movePickedPosition && CesiumLib.defined(movePickedPosition)) {
        const moveCartographic = CesiumLib.Cartographic.fromCartesian(
          movePickedPosition
        );
        const moveLon = CesiumLib.Math.toDegrees(moveCartographic.longitude);
        const moveLat = CesiumLib.Math.toDegrees(moveCartographic.latitude);

        if (temporaryCircleEntity) {
          // 修改结束点-用于动态绘制圆形
          circleEndPoint = {
            lon: moveLon,
            lat: moveLat,
            height: 0,
          };
        }
      }
    }, CesiumLib.ScreenSpaceEventType.MOUSE_MOVE);
  }, CesiumLib.ScreenSpaceEventType.LEFT_CLICK);

  // 双击事件 - 确定圆形范围
  handler.setInputAction((event: any) => {
    // 如果还没有圆心，先设置圆心
    if (!circleCenterEntity) {
      // 屏幕坐标转为世界坐标
      let pickedPosition = viewer.scene.pickPosition(event.position);
      if (!pickedPosition || !CesiumLib.defined(pickedPosition)) {
        pickedPosition = viewer.camera.pickEllipsoid(event.position);
      }

      if (!pickedPosition || !CesiumLib.defined(pickedPosition)) return;

      const cartographic = CesiumLib.Cartographic.fromCartesian(pickedPosition);
      const lon = CesiumLib.Math.toDegrees(cartographic.longitude);
      const lat = CesiumLib.Math.toDegrees(cartographic.latitude);

      // 设置中心点
      circleEndPoint = circleCenterPoint = {
        lon: lon,
        lat: lat,
        height: 0,
      };

      // 绘制圆心点
      createCircleCenterPoint([lon, lat]);

      // 设置一个默认半径并完成圆形
      circleEndPoint = {
        lon: lon + 0.001, // 大约100米的偏移
        lat: lat,
        height: 0,
      };
    }

    // 设置最终点（当前鼠标位置）
    let pickedPosition = viewer.scene.pickPosition(event.position);
    if (!pickedPosition || !CesiumLib.defined(pickedPosition)) {
      pickedPosition = viewer.camera.pickEllipsoid(event.position);
    }

    if (pickedPosition && CesiumLib.defined(pickedPosition)) {
      const cartographic = CesiumLib.Cartographic.fromCartesian(pickedPosition);
      const lon = CesiumLib.Math.toDegrees(cartographic.longitude);
      const lat = CesiumLib.Math.toDegrees(cartographic.latitude);

      circleEndPoint = {
        lon: lon,
        lat: lat,
        height: 0,
      };
    }

    // 清除事件
    handler.removeInputAction(CesiumLib.ScreenSpaceEventType.LEFT_CLICK);
    handler.removeInputAction(CesiumLib.ScreenSpaceEventType.MOUSE_MOVE);
    handler.removeInputAction(CesiumLib.ScreenSpaceEventType.LEFT_DOUBLE_CLICK);

    // 完全销毁原有的handler，防止与拖拽处理器冲突
    handler.destroy();
    handler = null;

    // 只清除临时圆，保留中心点
    if (temporaryCircleEntity) {
      viewer.entities.remove(temporaryCircleEntity);
      temporaryCircleEntity = null;
    }

    // 双击完成测量，直接调用完成测量功能
    requestAnimationFrame(() => {
      try {
        // 绘制结果圆
        drawFinalCircle();

        const radius = twoPointsDistance(circleCenterPoint, circleEndPoint);
        console.log("双击完成测量，半径:", radius);
      } catch (error: any) {
        console.error("完成测量时出错:", error.message);
      }
    });
  }, CesiumLib.ScreenSpaceEventType.LEFT_DOUBLE_CLICK);

  // 创建圆心点
  const createCircleCenterPoint = (pointArr: number[]) => {
    // 验证坐标有效性
    if (
      !pointArr ||
      pointArr.length < 2 ||
      !isFinite(pointArr[0]) ||
      !isFinite(pointArr[1])
    ) {
      console.error("无效的圆心坐标:", pointArr);
      return;
    }

    // 确保坐标值在有效范围内
    const lon = Math.max(-180, Math.min(180, pointArr[0]));
    const lat = Math.max(-90, Math.min(90, pointArr[1]));

    const pointStyle = createPointStyle();
    circleCenterEntity = tagAsMeasurement(
      viewer.entities.add({
        position: CesiumLib.Cartesian3.fromDegrees(lon, lat, 0),
        description: "circle-center", // 添加描述标识，避免被意外清理
        point: pointStyle,
      })
    );
  };

  // 绘制动态圆
  const drawDynamicCircle = (point: any) => {
    // 验证坐标有效性
    if (!point || !isFinite(point.lon) || !isFinite(point.lat)) {
      console.error("无效的圆心坐标:", point);
      return;
    }

    // 确保坐标值在有效范围内
    const lon = Math.max(-180, Math.min(180, point.lon));
    const lat = Math.max(-90, Math.min(90, point.lat));

    temporaryCircleEntity = tagAsMeasurement(
      viewer.entities.add({
        position: CesiumLib.Cartesian3.fromDegrees(lon, lat, 0),
        ellipse: {
          semiMinorAxis: new CesiumLib.CallbackProperty(() => {
            const radius = twoPointsDistance(point, circleEndPoint);
            // 确保半径为有效数值，最小值为0.1米避免Cesium错误
            return Math.max(radius || 0.1, 0.1);
          }, false),
          semiMajorAxis: new CesiumLib.CallbackProperty(() => {
            const radius = twoPointsDistance(point, circleEndPoint);
            // 确保半径为有效数值，最小值为0.1米避免Cesium错误
            return Math.max(radius || 0.1, 0.1);
          }, false),
          material: CesiumLib.Color.fromCssColorString(
            MEASUREMENT_CONFIG.layerStyle.fill.color
          ),
          outline: true,
          outlineColor: CesiumLib.Color.fromCssColorString(
            MEASUREMENT_CONFIG.layerStyle.stroke.color
          ),
          outlineWidth: MEASUREMENT_CONFIG.layerStyle.stroke.width,
          clampToGround: true,
          granularity: CesiumLib.Math.toRadians(0.1),
        },
      })
    );
  };

  // 绘制结果圆形
  const drawFinalCircle = () => {
    let radius = twoPointsDistance(circleCenterPoint, circleEndPoint);

    // 确保半径有效，最小值为0.1米避免Cesium错误
    if (!radius || radius <= 0 || !isFinite(radius)) {
      console.warn("半径无效，使用最小值0.1米");
      radius = 0.1; // 最小值0.1米，避免Cesium渲染错误
    } else {
      radius = Math.max(radius, 0.1); // 确保不小于0.1米
    }

    // 验证圆心坐标有效性
    if (
      !circleCenterPoint ||
      !isFinite(circleCenterPoint.lon) ||
      !isFinite(circleCenterPoint.lat)
    ) {
      console.error("无效的圆心坐标:", circleCenterPoint);
      return;
    }

    // 确保坐标值在有效范围内
    const centerLon = Math.max(-180, Math.min(180, circleCenterPoint.lon));
    const centerLat = Math.max(-90, Math.min(90, circleCenterPoint.lat));

    circleResultEntity = tagAsMeasurement(
      viewer.entities.add({
        position: CesiumLib.Cartesian3.fromDegrees(centerLon, centerLat, 0),
        ellipse: {
          semiMinorAxis: radius,
          semiMajorAxis: radius,
          material: CesiumLib.Color.fromCssColorString(
            MEASUREMENT_CONFIG.layerStyle.fill.color
          ),
          outline: true,
          outlineColor: CesiumLib.Color.fromCssColorString(
            MEASUREMENT_CONFIG.layerStyle.stroke.color
          ),
          outlineWidth: MEASUREMENT_CONFIG.layerStyle.stroke.width,
          clampToGround: true,
          granularity: CesiumLib.Math.toRadians(0.1),
        },
      })
    );

    // 创建最终标签
    const output = `${tooltipTexts.radius}: ${formatRadius(radius)} | ${
      tooltipTexts.diameter
    }: ${formatDiameter(radius * 2)}`;

    const labelEntity = tagAsMeasurement(
      viewer.entities.add({
        position: CesiumLib.Cartesian3.fromDegrees(centerLon, centerLat, 0),
        label: {
          text: output,
          font: MEASUREMENT_CONFIG.tooltipStyle.fontSize + " sans-serif",
          fillColor: CesiumLib.Color.fromCssColorString(
            MEASUREMENT_CONFIG.tooltipStyle.color
          ),
          backgroundColor: CesiumLib.Color.fromCssColorString(
            MEASUREMENT_CONFIG.tooltipStyle.background
          ),
          showBackground: true,
          backgroundPadding: new CesiumLib.Cartesian2(8, 4),
          horizontalOrigin: CesiumLib.HorizontalOrigin.CENTER,
          verticalOrigin: CesiumLib.VerticalOrigin.BOTTOM,
          heightReference: CesiumLib.HeightReference.CLAMP_TO_GROUND,
          pixelOffset: new CesiumLib.Cartesian2(0, -10),
          scaleByDistance: new CesiumLib.NearFarScalar(
            1.0,
            1.0,
            8000000.0,
            0.8
          ),
          disableDepthTestDistance: Number.POSITIVE_INFINITY,
        },
      })
    );

    // 为标签添加圆心坐标标识
    labelEntity.description = `circle-center:${centerLon},${centerLat}`;

    console.log("圆形绘制完成，半径:", formatRadius(radius));
  };

  return {
    handler,
    circleCenterEntity,
    temporaryCircleEntity,
    circleResultEntity,
    circleEndPoint,
    circleCenterPoint,
  };
};
