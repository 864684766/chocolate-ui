// pipe-analysis.ts
import { PIPE_ANALYSIS_CONFIG, TILE_SERVICES } from "./config";

/**
 * 爆管分析API
 * @param {string} gxbm 管线编码
 * @returns {Promise<{edges: any[], nodes: any[]}>}
 */
export async function doPipeAnalysisApi(gxbm: string) {
  const url = TILE_SERVICES.explosionAnalysis;
  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      edgeId: gxbm,
      facilities: PIPE_ANALYSIS_CONFIG.facilities,
      fieldName: PIPE_ANALYSIS_CONFIG.fieldName,
    }),
  });
  if (!res.ok) throw new Error("爆管分析请求失败");
  const data = await res.json();
  return { edges: data.data?.edges || [], nodes: data.data?.nodes || [] };
}

/**
 * 通过编码集合查询关键点
 * @param {string[]} codes 编码数组
 * @returns {Promise<any[]>}
 */
export async function doKeyPointByCodesApi(codes: string[]) {
  const url = TILE_SERVICES.keyPointByCodes;
  const latias = null as any;
  const res = await fetch(url, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Latias: latias.token as string,
    },
    body: JSON.stringify(codes),
  });
  if (!res.ok) throw new Error("关键点查询失败");
  const data = await res.json();
  return data.data || [];
}

/**
 * 通过编码集合查管点/管线
 * @param {string[]} codes 编码数组
 * @returns {Promise<any[]>}
 */
export async function doPointByCodesApi(codes: string[]) {
  const url = TILE_SERVICES.pointByCodes;
  const latias = null as any;
  const res = await fetch(url, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Latias: latias.token as string,
    },
    body: JSON.stringify(codes),
  });
  if (!res.ok) throw new Error("管点/管线查询失败");
  const data = await res.json();
  return data.data || [];
}

/**
 * 爆管分析主流程：自动调用API并高亮
 * @param gxbm 管线编码
 * @param mapType '2d' | '3d'
 * @param highlightFn 高亮方法(features, style)
 * @param clearHighlightFn 清除高亮方法
 * @param messageFn 消息提示方法
 * @returns {Promise<{edges: any[], nodes: any[], features: any[]}>}
 */
export async function doPipeAnalysisAndHighlight({
  gxbm,
  highlightFn,
  clearHighlightFn,
  messageFn,
}: {
  gxbm: string;
  mapType: "2d" | "3d";
  highlightFn: (features: any[], style?: any) => Promise<void> | void;
  clearHighlightFn: () => Promise<void> | void;
  messageFn?: (msg: string, type?: "info" | "success" | "error") => void;
}) {
  try {
    const { edges, nodes } = await doPipeAnalysisApi(gxbm);
    if (edges.length === 0 && nodes.length === 0) {
      messageFn?.("未分析出受影响的管线或关键节点", "info");
      clearHighlightFn();
      return { edges: [], nodes: [], features: [] };
    }
    const pipes = edges.length
      ? await doPointByCodesApi(edges.map((e) => e.id))
      : [];
    const points = nodes.length ? await doKeyPointByCodesApi(nodes) : [];
    // 组装高亮features
    const highlightFeatures: any[] = [];
    [...pipes, ...points].forEach((item) => {
      if (item.geojson) {
        try {
          const parsed = JSON.parse(item.geojson);
          highlightFeatures.push({
            type: "Feature",
            geometry: parsed.geometry || parsed,
            properties: parsed.properties || item,
          });
        } catch {
          console.error("高亮出现错误");
        }
      }
    });
    if (highlightFeatures.length > 0) {
      await highlightFn(highlightFeatures, { color: "#ff0000", width: 6 });
    }
    messageFn?.(
      `分析完成，共影响${edges.length}条管线，${nodes.length}个节点`,
      "success"
    );
    return { pipes, points, features: highlightFeatures };
  } catch (e: any) {
    messageFn?.("爆管分析失败", "error");
    clearHighlightFn();
    return { edges: [], nodes: [], features: [] };
  }
}
