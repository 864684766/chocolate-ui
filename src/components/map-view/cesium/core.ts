/**
 * Cesium 3D地图核心功能
 */

import * as Cesium from "cesium";
import { CESIUM_CONFIG, MAP_CONFIG } from "../config";
import { getAltitudeFromZoomArray, zoomLevelsMap } from "../config";
import {
  createBaseMapProvider,
  createLabelsProvider,
  createMarkersDataSource,
  getLayers,
} from "./layers";
import { addMapClickHandler } from "./interactions";
import {
  fixImageLoading,
  customCameraInteraction,
  waitForContainerSize,
  setFeatureType,
} from "./utils";
import { FeatureType } from "../config";

/**
 * 初始化3D地图
 */
export const initMap = async (
  container: HTMLElement,
  props: any,
  emit: any,
  baseMapUrl: string = ""
) => {
  // ========== 容器验证和尺寸检查 ==========
  if (!container) {
    throw new Error("容器元素不能为空");
  }

  // 检查容器是否已附加到 DOM
  if (!document.body.contains(container)) {
    throw new Error("容器元素必须已附加到 DOM 中");
  }

  // 等待容器尺寸就绪
  try {
    await waitForContainerSize(container);
  } catch (sizeError: any) {
    console.error("容器尺寸验证失败:", sizeError);
    throw new Error(`3D地图初始化失败: ${sizeError.message}`);
  }

  // 设置默认zoom值（与配置文件保持一致）
  const defaultZoom = props.zoom || MAP_CONFIG.defaultZoom;
  console.log("Cesium 初始化 zoom 级别:", defaultZoom);

  // 获取minZoom配置
  const minZoom =
    props.minZoom !== undefined ? props.minZoom : MAP_CONFIG.minZoom;
  console.log("Cesium 最小缩放级别:", minZoom);

  // 计算最小缩放距离（基于更宽松的限制，满足用户放大需求）
  const defaultHeight = getAltitudeFromZoomArray(defaultZoom, zoomLevelsMap);

  // 当minZoom为负数时，允许极近距离的观察
  let minimumZoomDistance: number;
  if (minZoom < 0) {
    // minZoom为负数时，允许非常近的观察距离
    minimumZoomDistance = Math.max(
      0.1,
      defaultHeight / (1000 * Math.abs(minZoom) + 100)
    );
  } else {
    // 正常情况下，也大幅减少最小缩放距离
    minimumZoomDistance = Math.max(1, defaultHeight / (100 + minZoom * 10));
  }

  console.log(
    "Cesium 最小缩放距离:",
    minimumZoomDistance,
    "meters",
    `(基于 minZoom: ${minZoom}, defaultZoom: ${defaultZoom}，允许极近距离观察)`
  );

  try {
    // 设置 CESIUM_BASE_URL 以确保静态资源正确加载
    if (!(window as any).CESIUM_BASE_URL) {
      console.log("设置 CESIUM_BASE_URL 以确保静态资源正确加载");
      (window as any).CESIUM_BASE_URL = CESIUM_CONFIG.cesiumBaseUrl;
      console.log("设置 CESIUM_BASE_URL:", (window as any).CESIUM_BASE_URL);
    } else {
      console.log(
        "使用已存在的 CESIUM_BASE_URL:",
        (window as any).CESIUM_BASE_URL
      );
    }

    // 检查Cesium是否正确加载
    if (!Cesium || !Cesium.Viewer) {
      throw new Error("Cesium库未正确加载");
    }

    // 配置Cesium ion访问令牌（如果需要）
    if (Cesium.Ion && CESIUM_CONFIG.ionToken) {
      Cesium.Ion.defaultAccessToken = CESIUM_CONFIG.ionToken;
    }

    // 修复图像加载问题
    fixImageLoading();

    // 创建地形提供者（根据配置决定是否启用）
    let terrainProvider;
    const enableTerrain =
      props.enableTerrain !== undefined
        ? props.enableTerrain
        : CESIUM_CONFIG.terrain.enableByDefault;

    if (enableTerrain) {
      try {
        // 尝试使用Cesium World Terrain
        terrainProvider = await Cesium.createWorldTerrainAsync({
          requestWaterMask: CESIUM_CONFIG.terrain.provider.requestWaterMask,
          requestVertexNormals:
            CESIUM_CONFIG.terrain.provider.requestVertexNormals,
        });
        console.log("地形已启用");
      } catch (terrainError) {
        console.warn("地形加载失败，使用椭球体地形:", terrainError);
        terrainProvider = new Cesium.EllipsoidTerrainProvider();
      }
    } else {
      // 使用椭球体地形（平坦地球）
      terrainProvider = new Cesium.EllipsoidTerrainProvider();
      console.log("地形已禁用");
    }

    // 创建Cesium Viewer（简化配置，参考成功demo）
    const viewer = new Cesium.Viewer(container, {
      // 性能优化参数
      animation: false, // 动画控件
      baseLayerPicker: false, // 底图选择器
      fullscreenButton: false, // 全屏按钮
      vrButton: false, // VR按钮
      geocoder: false, // 地理编码器
      homeButton: false, // 主页按钮
      infoBox: false, // 信息框
      sceneModePicker: false, // 场景模式选择器
      selectionIndicator: false, // 选择指示器
      timeline: false, // 时间线
      navigationHelpButton: false, // 导航帮助按钮
      navigationInstructionsInitiallyVisible: false, // 导航说明初始可见性

      // 场景相关优化
      scene3DOnly: true, // 仅3D模式，禁用2D和哥伦布视图
      terrainProvider,
      requestRenderMode:
        props.requestRenderMode ?? (props.performanceMode ? true : false),

      // 其他优化
      contextOptions: {
        webgl: {
          alpha: true,
          depth: true,
          stencil: true,
          antialias: false, // 关闭抗锯齿，提高性能
          premultipliedAlpha: true,
          preserveDrawingBuffer: false,
          failIfMajorPerformanceCaveat: false,
        },
      },
    });

    viewer.scene.debugShowFramesPerSecond = true;

    // 大屏性能优化：降低渲染分辨率
    if (props.performanceMode) {
      const ratio = Math.min(
        1,
        Math.max(0.5, Number(props.pixelRatio ?? 0.85))
      );
      (viewer as any).useBrowserRecommendedResolution = true;
      viewer.resolutionScale = ratio;
      console.log(
        "[MapView] performanceMode enabled. resolutionScale =",
        ratio
      );
    }

    // 进一步针对"缩放卡顿"优化
    try {
      const ctrl = viewer.scene.screenSpaceCameraController;
      ctrl.inertiaZoom = 0.2;
    } catch (e) {
      console.warn("设置 inertiaZoom 失败，忽略", e);
    }

    // 地形细节动态调度
    const globe = viewer.scene.globe;
    try {
      globe.preloadSiblings = false;
      globe.preloadAncestors = false;
      globe.showGroundAtmosphere = false;
      globe.depthTestAgainstTerrain = true;
    } catch (e) {
      console.warn("globe 预设失败，忽略", e);
    }

    // 细节阈值
    const GLOBE_SSE_IDLE = 6;
    const GLOBE_SSE_ACTIVE = 14;

    let sseRestoreTimer: any = null;
    const setGlobeSSE = (value: number) => {
      try {
        if (Math.abs((globe.maximumScreenSpaceError ?? 0) - value) > 0.5) {
          globe.maximumScreenSpaceError = value;
          if (viewer.scene.requestRenderMode) viewer.scene.requestRender();
        }
      } catch {}
    };

    // 初始：按静止期设一次
    setGlobeSSE(GLOBE_SSE_IDLE);

    // 绑定相机事件
    try {
      viewer.camera.moveStart.addEventListener(() => {
        if (sseRestoreTimer) {
          clearTimeout(sseRestoreTimer);
          sseRestoreTimer = null;
        }
        setGlobeSSE(GLOBE_SSE_ACTIVE);
      });
      viewer.camera.moveEnd.addEventListener(() => {
        if (sseRestoreTimer) clearTimeout(sseRestoreTimer);
        sseRestoreTimer = setTimeout(() => setGlobeSSE(GLOBE_SSE_IDLE), 300);
      });
    } catch (e) {
      console.warn("相机事件绑定（SSE）失败，忽略", e);
    }

    // 自定义相机鼠标交互
    customCameraInteraction(viewer);

    // 设置相机的最小缩放距离
    viewer.scene.screenSpaceCameraController.minimumZoomDistance =
      minimumZoomDistance;
    console.log(
      "Cesium 相机最小缩放距离已设置:",
      minimumZoomDistance,
      "meters"
    );

    // 添加点击事件处理
    if (emit) {
      addMapClickHandler(viewer, emit);
    }

    // 移除Cesium默认的Bing Maps图层
    viewer.imageryLayers.removeAll();

    // 根据传入的baseMapUrl决定是否添加底图
    if (baseMapUrl) {
      // 添加底图图层
      console.log("开始添加底图图层...");
      const baseMap = createBaseMapProvider(baseMapUrl);
      if (baseMap) {
        viewer.imageryLayers.addImageryProvider(baseMap);
        console.log(`Cesium底图图层已添加: ${baseMapUrl}`);
      }

      // 标注图层不再自动添加，由外部控制

      console.log("Cesium图层添加完成");
    } else {
      console.log("跳过Cesium底图设置，等待后续底图切换");
    }

    // 设置初始视角
    let height = Math.max(1000, (18 - defaultZoom) * 5000); // 根据zoom级别计算高度

    // 确保初始高度不低于最小缩放距离，避免后续被强制调整
    if (height < minimumZoomDistance) {
      height = minimumZoomDistance * 1.1; // 稍微高于最小距离
      console.log(
        `初始化时相机高度已调整为最小缩放距离的1.1倍: ${height}m (原计算值: ${Math.max(
          1000,
          (18 - defaultZoom) * 5000
        )}m, 最小距离: ${minimumZoomDistance}m)`
      );
    }

    // 获取相机角度配置
    const heading =
      props.heading !== undefined
        ? props.heading
        : CESIUM_CONFIG.camera.defaultHeading;
    const pitch =
      props.pitch !== undefined
        ? props.pitch
        : CESIUM_CONFIG.camera.defaultPitch;
    const roll =
      props.roll !== undefined ? props.roll : CESIUM_CONFIG.camera.defaultRoll;

    console.log("Cesium 计算出的相机高度:", height, "meters");
    console.log("Cesium 相机角度配置:", {
      heading: `${((heading * 180) / Math.PI).toFixed(1)}°`,
      pitch: `${((pitch * 180) / Math.PI).toFixed(1)}°`,
      roll: `${((roll * 180) / Math.PI).toFixed(1)}°`,
    });

    viewer.camera.setView({
      destination: Cesium.Cartesian3.fromDegrees(
        props.center[0], // 经度
        props.center[1], // 纬度
        height // 使用计算出的高度
      ),
      orientation: {
        heading: heading, // 方向角度
        pitch: pitch, // 俯仰角度
        roll: roll, // 翻滚角度
      },
    });

    // 启用深度测试以获得更好的3D效果（特别是在启用地形时）
    viewer.scene.globe.depthTestAgainstTerrain = enableTerrain;

    console.log("3D地图初始化完成");
    console.log("地形状态:", enableTerrain ? "已启用" : "已禁用");
    return viewer;
  } catch (error) {
    console.error("3D地图初始化失败:", error);
    throw error;
  }
};

/**
 * 飞到指定位置
 */
export const flyTo = async (
  map: any,
  center: [number, number],
  zoom: number,
  cameraOptions?: { heading?: number; pitch?: number; roll?: number }
) => {
  if (!map || !map.camera) return;

  try {
    // 与 tilt-photography.ts 保持一致的高度计算
    const defaultZoom = zoom || MAP_CONFIG.defaultZoom;
    const height = getAltitudeFromZoomArray(defaultZoom, zoomLevelsMap);
    const destination = Cesium.Cartesian3.fromDegrees(
      center[0], // 经度
      center[1], // 纬度
      height // 高度（米）
    );

    const flyOptions: any = {
      destination: destination,
      duration: 1.5,
    };

    // 若提供了相机姿态，则与 tilt-photography.ts 保持一致，统一在此处做弧度转换
    if (cameraOptions) {
      flyOptions.orientation = {
        heading: Cesium.Math.toRadians(cameraOptions.heading ?? 0),
        pitch: Cesium.Math.toRadians(cameraOptions.pitch ?? 0),
        roll: Cesium.Math.toRadians(cameraOptions.roll ?? 0),
      };
    }

    await map.camera.flyTo(flyOptions);

    console.log(
      `3D地图飞行到: [${center[0]}, ${center[1]}], zoom: ${defaultZoom}, 高度: ${height}m`
    );
  } catch (error) {
    console.error("3D地图飞行失败:", error);
  }
};

/**
 * 还原到默认视角 - 重置角度和位置到与OpenLayers一致的状态
 */
export const resetToHome = async (
  map: any,
  center: [number, number],
  zoom: number,
  cameraOptions?: { heading?: number; pitch?: number; roll?: number }
) => {
  if (!map || !map.camera) return;

  try {
    // 确保zoom使用默认值（与initMap和配置文件保持一致）
    const defaultZoom = zoom || MAP_CONFIG.defaultZoom;
    // 根据zoom级别计算3D高度
    let height = Math.max(1000, (18 - defaultZoom) * 5000);

    // 确保高度不低于最小缩放距离，避免相机被强制调整
    const minimumZoomDistance =
      map.scene.screenSpaceCameraController.minimumZoomDistance;
    if (minimumZoomDistance && height < minimumZoomDistance) {
      height = minimumZoomDistance * 1.1; // 稍微高于最小距离
      console.log(
        `复原时相机高度已调整为最小缩放距离的1.1倍: ${height}m (原计算值: ${Math.max(
          1000,
          (18 - defaultZoom) * 5000
        )}m, 最小距离: ${minimumZoomDistance}m)`
      );
    }
    const destination = Cesium.Cartesian3.fromDegrees(
      center[0], // 经度
      center[1], // 纬度
      height // 高度（米）
    );

    // 获取相机角度配置（优先使用传入参数，其次使用默认配置）
    const heading =
      cameraOptions?.heading !== undefined
        ? cameraOptions.heading
        : CESIUM_CONFIG.camera.defaultHeading;
    const pitch =
      cameraOptions?.pitch !== undefined
        ? cameraOptions.pitch
        : CESIUM_CONFIG.camera.defaultPitch;
    const roll =
      cameraOptions?.roll !== undefined
        ? cameraOptions.roll
        : CESIUM_CONFIG.camera.defaultRoll;

    // 重置到默认视角，包括角度
    await map.camera.flyTo({
      destination: destination,
      orientation: {
        heading: heading, // 方向角度
        pitch: pitch, // 俯仰角度
        roll: roll, // 翻滚角度
      },
      duration: 2.0,
      easingFunction: Cesium.EasingFunction.CUBIC_IN_OUT,
    });

    console.log(
      `3D地图还原到默认视角: [${center[0]}, ${
        center[1]
      }], zoom: ${defaultZoom}, 高度: ${height}m, 角度: heading=${(
        (heading * 180) /
        Math.PI
      ).toFixed(1)}°, pitch=${((pitch * 180) / Math.PI).toFixed(1)}°, roll=${(
        (roll * 180) /
        Math.PI
      ).toFixed(1)}°`
    );
  } catch (error) {
    console.error("3D地图还原失败:", error);
  }
};

/**
 * 显示区域 (TODO: 实现3D区域显示)
 */
export const showArea = async (
  _map: any,
  areaId: string,
  coordinates: Array<[number, number]>,
  style: any = {}
) => {
  console.log("3D区域显示功能待实现:", areaId, coordinates.length, style);
  // TODO: 实现3D区域显示逻辑
};

/**
 * 隐藏区域 (TODO: 实现3D区域隐藏)
 */
export const hideArea = (_map: any, areaId?: string) => {
  console.log("3D区域隐藏功能待实现:", areaId);
  // TODO: 实现3D区域隐藏逻辑
};

/**
 * 显示轨迹 (TODO: 实现3D轨迹显示)
 */
export const showTrack = async (
  _map: any,
  trackId: string | number,
  trackPoints: any[],
  style: any = {}
) => {
  console.log("3D轨迹显示功能待实现:", trackId, trackPoints.length, style);
  // TODO: 实现3D轨迹显示逻辑
};

/**
 * 隐藏轨迹 (TODO: 实现3D轨迹隐藏)
 */
export const hideTrack = (_map: any, trackId?: string | number) => {
  console.log("3D轨迹隐藏功能待实现:", trackId);
  // TODO: 实现3D轨迹隐藏逻辑
};

/**
 * 打开弹窗 (TODO: 实现3D弹窗)
 */
export const openPopup = (_map: any, markerId: string | number) => {
  console.log("3D弹窗功能待实现:", markerId);
  // TODO: 实现3D弹窗逻辑
};

/**
 * 销毁地图
 */
export const destroy = (map: any) => {
  if (map) {
    try {
      // 清理所有实体
      if (map.entities) {
        map.entities.removeAll();
      }

      // 清理所有图像图层
      if (map.imageryLayers) {
        map.imageryLayers.removeAll();
      }

      // 清理所有数据源
      if (map.dataSources) {
        map.dataSources.removeAll();
      }

      // 清理管线和管点数据源
      const existingPipelineDataSource =
        map.dataSources.getByName("pipeline_lines")?.[0];
      const existingPointDataSource =
        map.dataSources.getByName("pipeline_points")?.[0];

      if (existingPipelineDataSource) {
        map.dataSources.remove(existingPipelineDataSource);
      }
      if (existingPointDataSource) {
        map.dataSources.remove(existingPointDataSource);
      }

      // 清理Primitive集合
      const { pointPrimitiveCollection, polylinePrimitiveCollection } =
        getLayers();
      if (map.scene.primitives) {
        if (pointPrimitiveCollection) {
          map.scene.primitives.remove(pointPrimitiveCollection);
        }
        if (polylinePrimitiveCollection && !map.scene.globe.terrainProvider) {
          map.scene.primitives.remove(polylinePrimitiveCollection);
        }
      }

      // 清理GroundPrimitive集合
      if (map.scene.groundPrimitives) {
        if (polylinePrimitiveCollection && map.scene.globe.terrainProvider) {
          map.scene.groundPrimitives.remove(polylinePrimitiveCollection);
        }
      }

      // 销毁viewer
      if (typeof map.destroy === "function") {
        map.destroy();
      }

      console.log("3D地图已销毁");
    } catch (error) {
      console.error("销毁3D地图时出错:", error);
    }
  }
};

/**
 * 添加标记点
 */
export const addMarkers = async (map: any, markers: any[], _emit?: any) => {
  if (!map) return;

  try {
    const { markersDataSource } = getLayers();

    // 清除现有标记点
    if (markersDataSource) {
      map.dataSources.remove(markersDataSource);
    }

    // 创建新的数据源
    const newMarkersDataSource = createMarkersDataSource();
    map.dataSources.add(newMarkersDataSource);

    // 添加标记点
    for (const marker of markers) {
      const position = Cesium.Cartesian3.fromDegrees(
        marker.position[0], // 经度
        marker.position[1] // 纬度
      );

      const entity = newMarkersDataSource.entities.add({
        id: `marker-${marker.id}`,
        position: position,
        billboard: {
          image: marker.icon || "/placeholder-logo.png", // 使用自定义图标或默认图标
          scale: marker.scale || (marker.size ? marker.size[0] / 32 : 1), // 优先使用scale，否则基于size计算
          verticalOrigin: Cesium.VerticalOrigin.BOTTOM,
          horizontalOrigin: Cesium.HorizontalOrigin.CENTER,
          heightReference: Cesium.HeightReference.CLAMP_TO_GROUND,
          disableDepthTestDistance: Number.POSITIVE_INFINITY, // 禁用深度测试，防止被地形遮挡
          scaleByDistance: new Cesium.NearFarScalar(1.0, 1.0, 8000000.0, 0.5), // 根据距离缩放，远处变小
        },
        label: marker.popupContent
          ? {
              text: marker.popupContent.replace(/<[^>]*>/g, ""), // 移除HTML标签
              font: "12pt sans-serif",
              fillColor: Cesium.Color.WHITE,
              outlineColor: Cesium.Color.BLACK,
              outlineWidth: 2,
              style: Cesium.LabelStyle.FILL_AND_OUTLINE,
              pixelOffset: new Cesium.Cartesian2(0, -40),
              heightReference: Cesium.HeightReference.CLAMP_TO_GROUND,
              disableDepthTestDistance: Number.POSITIVE_INFINITY, // 禁用深度测试，防止被地形遮挡
              scaleByDistance: new Cesium.NearFarScalar(
                1.0,
                1.0,
                8000000.0,
                0.5
              ),
              show: false, // 默认不显示，点击时显示
            }
          : undefined,
      });

      // 设置要素类型和数据
      setFeatureType(entity, FeatureType.MARKER_POINT, {
        markerId: marker.id,
        markerData: marker,
        coordinate: marker.position,
        icon: marker.icon,
        popupContent: marker.popupContent,
      });

      // 保存原始数据（保持兼容性）
      entity.markerData = marker;
    }

    // 添加点击事件处理（保持兼容性）
    map.selectedEntityChanged.addEventListener((selectedEntity: any) => {
      if (selectedEntity && selectedEntity.markerData) {
        // 触发标记点点击事件
        if (_emit) {
          _emit("marker-click", selectedEntity.markerData);
        }

        // 显示标签
        if (selectedEntity.label) {
          selectedEntity.label.show = true;

          // 3秒后隐藏标签
          setTimeout(() => {
            if (selectedEntity.label) {
              selectedEntity.label.show = false;
            }
          }, 3000);
        }
      }
    });

    console.log(`3D地图添加了 ${markers.length} 个标记点`);
  } catch (error) {
    console.error("3D标记点添加失败:", error);
  }
};

/**
 * 清除标记点
 */
export const clearMarkers = (map: any) => {
  const { markersDataSource } = getLayers();

  if (!map || !markersDataSource) return;

  try {
    map.dataSources.remove(markersDataSource);
    console.log("3D标记点已清除");
  } catch (error) {
    console.error("3D标记点清除失败:", error);
  }
};

/**
 * 创建带类型的标记点
 */
export const createTypedMarker = async (
  viewer: any,
  markerId: string | number,
  coordinate: [number, number],
  style: any = {},
  additionalData?: any
): Promise<any> => {
  if (!viewer) return null;

  try {
    const position = Cesium.Cartesian3.fromDegrees(
      coordinate[0],
      coordinate[1]
    );

    const entity = viewer.entities.add({
      id: `marker-${markerId}`,
      position: position,
      billboard: {
        image: style.icon || "/placeholder-logo.png",
        scale: style.scale || 1,
        verticalOrigin: Cesium.VerticalOrigin.BOTTOM,
        horizontalOrigin: Cesium.HorizontalOrigin.CENTER,
        heightReference: Cesium.HeightReference.CLAMP_TO_GROUND,
        disableDepthTestDistance: Number.POSITIVE_INFINITY,
      },
      label: style.label
        ? {
            text: style.label,
            font: "12pt sans-serif",
            fillColor: Cesium.Color.WHITE,
            outlineColor: Cesium.Color.BLACK,
            outlineWidth: 2,
            style: Cesium.LabelStyle.FILL_AND_OUTLINE,
            pixelOffset: new Cesium.Cartesian2(0, -40),
            heightReference: Cesium.HeightReference.CLAMP_TO_GROUND,
            disableDepthTestDistance: Number.POSITIVE_INFINITY,
            show: false,
          }
        : undefined,
    });

    // 设置要素类型
    setFeatureType(entity, FeatureType.MARKER_POINT, {
      markerId,
      coordinate,
      ...additionalData,
    });

    console.log(`📍 带类型的标记点已创建: ${markerId}`);
    return entity;
  } catch (error) {
    console.error("创建带类型的标记点失败:", error);
    return null;
  }
};

/**
 * 创建带类型的测量要素
 */
export const createMeasurementFeature = async (
  viewer: any,
  geometry: any,
  measurementType: "distance" | "area" | "circle",
  result: any,
  additionalData?: any
): Promise<any> => {
  if (!viewer || !geometry) return null;

  try {
    let entity: any = null;

    switch (measurementType) {
      case "distance":
        entity = viewer.entities.add({
          id: `measurement-distance-${Date.now()}`,
          polyline: {
            positions: geometry.positions,
            clampToGround: true,
            width: 3,
            material: Cesium.Color.YELLOW,
          },
        });
        break;

      case "area":
        entity = viewer.entities.add({
          id: `measurement-area-${Date.now()}`,
          polygon: {
            hierarchy: geometry.hierarchy,
            fill: true,
            material: Cesium.Color.BLUE.withAlpha(0.3),
            outline: true,
            outlineColor: Cesium.Color.BLUE,
          },
        });
        break;

      case "circle":
        entity = viewer.entities.add({
          id: `measurement-circle-${Date.now()}`,
          position: geometry.center,
          ellipse: {
            semiMajorAxis: geometry.radius,
            semiMinorAxis: geometry.radius,
            fill: true,
            material: Cesium.Color.GREEN.withAlpha(0.3),
            outline: true,
            outlineColor: Cesium.Color.GREEN,
          },
        });
        break;
    }

    if (entity) {
      // 设置要素类型
      const featureType =
        measurementType === "distance"
          ? FeatureType.MEASUREMENT_DISTANCE
          : measurementType === "area"
          ? FeatureType.MEASUREMENT_AREA
          : FeatureType.MEASUREMENT_CIRCLE;

      setFeatureType(entity, featureType, {
        measurementType,
        result,
        ...additionalData,
      });

      console.log(`📏 带类型的测量要素已创建: ${measurementType}`);
    }

    return entity;
  } catch (error) {
    console.error("创建带类型的测量要素失败:", error);
    return null;
  }
};
