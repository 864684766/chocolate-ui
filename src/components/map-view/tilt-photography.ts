/**
 * 倾斜摄影建模图层管理器
 * 负责倾斜摄影3D模型的加载、显示和清除功能
 */

import * as Cesium from "cesium";

// 倾斜摄影3D Tileset全局变量Map，用于管理多个倾斜摄影图层
// key: modelId (建模ID), value: Cesium.Cesium3DTileset
let tiltPhotography3DTilesets: Map<string, Cesium.Cesium3DTileset> = new Map();

/**
 * 加载倾斜摄影3D建模图层
 * @param map Cesium.Viewer 实例
 * @param baseUrl 倾斜摄影服务基础地址或 tileset.json URL
 * @param modelId 建模唯一标识符，用于后续移除图层。如果不提供，将使用 baseUrl 作为ID
 * @returns Promise<void>
 */
export const loadTiltPhotography3DTileset = async (
  map: Cesium.Viewer,
  baseUrl: string,
  modelId?: string
) => {
  if (!map) {
    console.warn("地图实例不存在");
    return;
  }

  if (!baseUrl) {
    console.warn("倾斜摄影服务地址为空，无法加载");
    return;
  }

  try {
    if (!map.scene || !map.scene.primitives) {
      throw new Error("Cesium场景未正确初始化");
    }

    // 生成或使用提供的 modelId
    const finalModelId = modelId || baseUrl;

    // 检查是否已存在该ID的模型，如果已存在则直接返回
    if (tiltPhotography3DTilesets.has(finalModelId)) {
      console.log(`3D建模图层 ${finalModelId} 已存在，无需重复加载`);
      return;
    }

    // 检查是否是直接的 tileset.json URL（用于管网建模等单个模型）
    if (baseUrl.endsWith("tileset.json") || baseUrl.endsWith("tileset.json/")) {
      // 直接加载单个 tileset
      const tilesetUrl = baseUrl.endsWith("/") ? baseUrl.slice(0, -1) : baseUrl;
      console.log(`开始加载单个3D Tileset (ID: ${finalModelId}):`, tilesetUrl);
      await loadSingleTiltPhotography3DTileset(map, tilesetUrl, finalModelId);
      console.log(`3D Tileset加载完成 (ID: ${finalModelId})`);
      return;
    }

    // 原有的倾斜摄影多模型加载逻辑
    console.log("开始加载倾斜摄影3D建模图层...");
    const titles = await loadBaseTitles(baseUrl);
    if (!titles || titles.length === 0) {
      console.warn("未获取到有效的倾斜摄影数据源");
      return;
    }

    console.log(`共需要加载 ${titles.length} 个倾斜摄影3D模型`);

    // 逐个加载tileset，使用 baseUrl + index 作为 modelId
    for (let i = 0; i < titles.length; i++) {
      const titleObj = titles[i];
      const singleTitle = buildSingleTitle(baseUrl, titleObj.url);
      const singleModelId = `${finalModelId}-${i}`;

      // 检查单个模型是否已存在
      if (tiltPhotography3DTilesets.has(singleModelId)) {
        console.log(`3D建模图层 ${singleModelId} 已存在，跳过`);
        continue;
      }

      await loadSingleTiltPhotography3DTileset(map, singleTitle, singleModelId);
    }

    console.log("所有倾斜摄影3D建模图层加载完成");
  } catch (error) {
    console.error("加载倾斜摄影3D模型失败:", error);
    throw error;
  }
};

/**
 * 加载单个倾斜摄影3D模型
 * @param map Cesium.Viewer 实例
 * @param tilesetUrl 3D Tileset 服务地址
 * @param modelId 建模唯一标识符
 * @returns Promise<void>
 */
const loadSingleTiltPhotography3DTileset = async (
  map: Cesium.Viewer,
  tilesetUrl: string,
  modelId: string
) => {
  let tileset: Cesium.Cesium3DTileset | null = null;

  try {
    if (!map) {
      console.warn("地图实例不存在");
      return;
    }

    console.log(`正在加载倾斜摄影3D模型 (ID: ${modelId}): ${tilesetUrl}`);
    // 高性能/低卡顿加载参数（结合生产经验与官方建议）
    const options: any = {
      // 基础精度与内存
      maximumScreenSpaceError: 24, // 提高误差容忍，先保证流畅
      // maximumMemoryUsage: 512, // 旧版属性，部分类型定义未暴露，按需放开

      // 跳级加载 + 叶子优先，尽快看到细节
      skipLevelOfDetail: true,
      baseScreenSpaceError: 1024,
      skipScreenSpaceErrorFactor: 16,
      skipLevels: 1,
      preferLeaves: true,

      // 视线内优先 + 移动时剔除请求，减少抖动
      cullRequestsWhileMoving: true,
      cullRequestsWhileMovingMultiplier: 10,
      cullWithChildrenBounds: true,

      // 动态SSE与中心优先（foveated），减小加载压力
      dynamicScreenSpaceError: true,
      dynamicScreenSpaceErrorDensity: 0.00278,
      dynamicScreenSpaceErrorFactor: 8,
      foveatedScreenSpaceError: true,
      foveatedConeSize: 0.1,
      foveatedMinimumScreenSpaceErrorRelaxation: 1.0,
      foveatedTimeDelay: 0.05,

      // 其他
      preloadWhenHidden: false,
      backFaceCulling: true,
      enableShowOutline: false,
      maximumNumberOfLoadedTiles: 256, // 限制加载瓦片数量，防抖
    };
    tileset = await Cesium.Cesium3DTileset.fromUrl(tilesetUrl, options);

    // 设置 tileset 的 ID 标识
    (tileset as any).modelId = modelId;

    map.scene.primitives.add(tileset);

    // 将新加载的图层添加到Map中，使用modelId作为key
    tiltPhotography3DTilesets.set(modelId, tileset);

    // 高度偏差，正数为向上偏，负数为向下偏，根据真实的模型位置不断进行调整
    const heightOffset = -25;

    // 计算tileset的绑定范围并应用模型矩阵变换
    const boundingSphere = tileset.boundingSphere;
    if (boundingSphere) {
      // 计算中心点位置
      const cartographic = Cesium.Cartographic.fromCartesian(
        boundingSphere.center
      );
      // 计算中心点位置坐标
      const surface = Cesium.Cartesian3.fromRadians(
        cartographic.longitude,
        cartographic.latitude,
        0
      );
      // 偏移后的三维坐标
      const offset = Cesium.Cartesian3.fromRadians(
        cartographic.longitude,
        cartographic.latitude,
        heightOffset
      );
      const translation = Cesium.Cartesian3.subtract(
        offset,
        surface,
        new Cesium.Cartesian3()
      );
      // tileset.modelMatrix转换
      tileset.modelMatrix = Cesium.Matrix4.fromTranslation(translation);
    }

    console.log(`倾斜摄影3D建模图层加载成功 (ID: ${modelId})`);
  } catch (error) {
    console.error(`加载倾斜摄影3D建模图层失败 (ID: ${modelId}):`, error);
    if (tileset) {
      map.scene.primitives.remove(tileset);
      // 从Map中移除失败的图层
      tiltPhotography3DTilesets.delete(modelId);
    }
    throw error;
  }
};

/**
 * 加载基础的倾斜摄影titles列表
 * @param baseUrl 倾斜摄影服务基础地址
 * @returns titles列表
 */
const loadBaseTitles = async (baseUrl: string) => {
  const res = await fetch(baseUrl);
  const json = await res.json();
  return json;
};

/**
 * 构建单个倾斜摄影标题的URL
 * @param baseUrl 倾斜摄影服务基础地址
 * @param title 倾斜摄影标题
 * @returns 完整的URL
 */
const buildSingleTitle = (baseUrl: string, title: any) => {
  return `${baseUrl}${title.replace("/", "")}`;
};

/**
 * 根据建模ID移除单个倾斜摄影3D建模图层
 * @param map Cesium.Viewer 实例
 * @param modelId 建模唯一标识符
 * @returns Promise<void>
 */
export const removeTiltPhotography3DTilesetById = (
  map: Cesium.Viewer,
  modelId: string
): void => {
  if (!map) {
    console.warn("地图实例不存在");
    return;
  }

  if (!modelId) {
    console.warn("建模ID为空，无法移除");
    return;
  }

  try {
    const tileset = tiltPhotography3DTilesets.get(modelId);
    if (tileset) {
      if (map.scene.primitives.contains(tileset)) {
        map.scene.primitives.remove(tileset);
      }
      tiltPhotography3DTilesets.delete(modelId);
      console.log(`倾斜摄影3D建模图层已移除 (ID: ${modelId})`);
    } else {
      console.warn(`未找到ID为 ${modelId} 的倾斜摄影3D建模图层`);
    }
  } catch (error) {
    console.error(`移除倾斜摄影3D建模图层失败 (ID: ${modelId}):`, error);
    throw error;
  }
};

/**
 * 清除所有倾斜摄影3D建模图层
 * @param map Cesium.Viewer 实例
 */
export const clearTiltPhotography3DTileset = (map: Cesium.Viewer) => {
  if (!map) {
    console.warn("地图实例不存在");
    return;
  }

  try {
    if (tiltPhotography3DTilesets.size > 0) {
      console.log(
        `正在清除 ${tiltPhotography3DTilesets.size} 个倾斜摄影3D建模图层...`
      );

      // 遍历并移除所有倾斜摄影3D Tileset
      tiltPhotography3DTilesets.forEach((tileset, modelId) => {
        if (map.scene.primitives.contains(tileset)) {
          map.scene.primitives.remove(tileset);
        }
      });

      console.log("所有倾斜摄影3D建模图层已清除");
    } else {
      console.log("没有需要清除的倾斜摄影3D建模图层");
    }
  } catch (error) {
    console.error("清除倾斜摄影3D建模图层失败:", error);
    throw error; // 向上抛出错误，让调用者知道
  } finally {
    // 无论成功与否，都重置全局变量Map
    tiltPhotography3DTilesets.clear();
  }
};

/**
 * 获取当前倾斜摄影3D Tileset实例数组
 * @returns 倾斜摄影3D Tileset实例数组
 */
export const getTiltPhotography3DTilesets = (): Cesium.Cesium3DTileset[] => {
  return Array.from(tiltPhotography3DTilesets.values());
};

/**
 * 根据建模ID获取倾斜摄影3D Tileset实例
 * @param modelId 建模唯一标识符
 * @returns 倾斜摄影3D Tileset实例，如果不存在则返回undefined
 */
export const getTiltPhotography3DTilesetById = (
  modelId: string
): Cesium.Cesium3DTileset | undefined => {
  return tiltPhotography3DTilesets.get(modelId);
};

/**
 * 检查指定建模ID的倾斜摄影3D建模图层是否已加载
 * @param modelId 建模唯一标识符
 * @returns 是否已加载
 */
export const isTiltPhotography3DTilesetLoadedById = (
  modelId: string
): boolean => {
  const tileset = tiltPhotography3DTilesets.get(modelId);
  return tileset !== undefined && (tileset as any).ready === true;
};

/**
 * 检查倾斜摄影3D建模图层是否已加载（检查是否有任何图层）
 * @returns 是否已加载
 */
export const isTiltPhotography3DTilesetLoaded = (): boolean => {
  return (
    tiltPhotography3DTilesets.size > 0 &&
    Array.from(tiltPhotography3DTilesets.values()).every(
      (tileset: any) => tileset.ready
    )
  );
};
