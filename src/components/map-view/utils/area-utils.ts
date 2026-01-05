/**
 * 区域相关工具函数
 * 用于计算区域中心点、面积等
 */

/**
 * 计算区域中心点
 * @param coordinates 坐标数组 [[lng, lat], [lng, lat], ...]
 * @returns 中心点坐标 [lng, lat]
 */
export const calculateAreaCenter = (
  coordinates: Array<[number, number]>
): [number, number] => {
  if (coordinates.length === 0) {
    return [0, 0];
  }

  const sum = coordinates.reduce(
    (acc, coord) => [acc[0] + coord[0], acc[1] + coord[1]],
    [0, 0]
  );

  return [sum[0] / coordinates.length, sum[1] / coordinates.length];
};

/**
 * 计算区域面积（使用球面几何）
 * @param coordinates 坐标数组 [[lng, lat], [lng, lat], ...]
 * @returns 面积（平方米）
 */
export const calculateAreaFromCoordinates = (
  coordinates: Array<[number, number]>
): number => {
  if (coordinates.length < 3) return 0;

  try {
    // 使用简化的球面面积计算
    let area = 0;
    const n = coordinates.length;

    // 确保多边形是闭合的
    const closedCoords = [...coordinates];
    if (closedCoords.length > 0) {
      const firstPoint = closedCoords[0];
      const lastPoint = closedCoords[closedCoords.length - 1];
      if (firstPoint[0] !== lastPoint[0] || firstPoint[1] !== lastPoint[1]) {
        closedCoords.push([...firstPoint]);
      }
    }

    // 使用Shoelace公式计算面积
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n;
      const xi = closedCoords[i][0];
      const yi = closedCoords[i][1];
      const xj = closedCoords[j][0];
      const yj = closedCoords[j][1];

      area += xi * yj;
      area -= xj * yi;
    }

    area = Math.abs(area) / 2.0;

    // 转换为平方米（近似值，适用于小区域）
    const avgLat =
      closedCoords.reduce((sum, coord) => sum + coord[1], 0) /
      closedCoords.length;
    const latFactor = 111320; // 纬度1度的米数
    const lonFactor = 111320 * Math.cos((avgLat * Math.PI) / 180); // 经度1度的米数

    return area * latFactor * lonFactor;
  } catch (error) {
    console.error("面积计算错误:", error);
    return 0;
  }
};

/**
 * 格式化面积大小
 * @param areaInSquareMeters 面积（平方米）
 * @returns 格式化后的面积字符串
 */
export const formatAreaSize = (areaInSquareMeters: number): string => {
  if (areaInSquareMeters > 1000000) {
    return `${Math.round((areaInSquareMeters / 1000000) * 100) / 100} km²`;
  } else {
    return `${Math.round(areaInSquareMeters * 100) / 100} m²`;
  }
};

