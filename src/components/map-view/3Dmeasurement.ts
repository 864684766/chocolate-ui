/**
 * Cesium 3D地图测量工具模块
 * 支持3D（Cesium）地图的距离、面积和圆形测量
 * 功能与2D测量模块完全一致，支持2D/3D切换时的数据保持
 */
import * as CesiumLib from 'cesium'

import { MEASUREMENT_CONFIG } from './config'

export interface MeasurementResult {
  type: 'distance' | 'area' | 'circle'
  value: number
  unit: string
  coordinates?: Array<[number, number]> // 用于面积测量，返回区域坐标
  formattedValue: string
  clickedPoints?: Array<[number, number]> // 测量过程中点击的点位坐标
  radius?: number // 用于圆形测量，返回半径值（米）
  center?: [number, number] // 用于圆形测量，返回圆心坐标 [经度, 纬度]
  diameter?: number // 用于圆形测量，返回直径值（米）
}

// 全局tooltip文字配置
let tooltipTexts = {
  distance: undefined as string | undefined,
  area: undefined as string | undefined,
  radius: '半径' as string,
  diameter: '直径' as string
}

// 设置tooltip文字配置的函数
export const setTooltipTexts = (texts: {
  distance?: string
  area?: string
  radius?: string
  diameter?: string
}) => {
  tooltipTexts = { ...tooltipTexts, ...texts }
}

/**
 * 设置测量完成回调函数
 */
export const setMeasurementCompleteCallback = (
  callback: (result: MeasurementResult) => void
) => {
  measurementCompleteCallback = callback
  console.log('3D测量完成回调函数已设置')
}

// 全局变量管理状态
let currentDrawingHandler: any = null
let currentMoveHandler: any = null
let currentClickedPoints: Array<[number, number]> = [] // 存储测量过程中点击的点位
let drawingMode: 'distance' | 'area' | 'circle' | null = null
let activePoints: any[] = []
let activeEntity: any = null
let activeOutlineEntity: any = null // 用于跟踪边框实体
let distanceLabelEntity: any = null // 用于跟踪距离测量的唯一标签
let areaLabelEntity: any = null // 用于跟踪面积测量的唯一标签
let circleLabelEntity: any = null // 用于跟踪圆形测量的唯一标签

// 测量完成回调函数，由Vue组件设置
let measurementCompleteCallback: ((result: MeasurementResult) => void) | null =
  null

// Cesium 相关全局变量
let viewer: any = null
// 圆形测量相关全局变量
let circleEntity: any = null

let isCircleEditing = false

// tooltip相关变量
let tooltipElement: any = null

// 格式化长度单位
const formatLength = (lengthInMeters: number) => {
  let output
  // 统一使用km单位，确保最小值为0.01km，避免显示0km
  const value = Math.max(0.01, Math.round((lengthInMeters / 1000) * 100) / 100)

  const customText = tooltipTexts.distance
  if (customText) {
    output = `${value} ${customText}`
  } else {
    output = `${value} km`
  }
  return output
}

// 格式化面积单位
const formatArea = (areaInSquareMeters: number) => {
  let output
  // 统一使用km²单位，确保最小值为0.01km²，避免显示0km²
  const value = Math.max(
    0.01,
    Math.round((areaInSquareMeters / 1000000) * 100) / 100
  )

  const customText = tooltipTexts.area
  if (customText) {
    output = `${value} ${customText}`
  } else {
    output = `${value} km²`
  }
  return output
}

// 格式化圆形半径单位
const formatRadius = (radius: number) => {
  // 统一使用km单位，确保最小值为0.01km，避免显示0km
  const value = Math.max(0.01, Math.round((radius / 1000) * 100) / 100)
  return `${value} km`
}

// 格式化圆形直径单位
const formatDiameter = (diameter: number) => {
  // 统一使用km单位，确保最小值为0.01km，避免显示0km
  const value = Math.max(0.01, Math.round((diameter / 1000) * 100) / 100)
  return `${value} km`
}

// 隐藏tooltip
const hideTooltip = () => {
  if (tooltipElement) {
    tooltipElement.style.display = 'none'
  }
}

// 计算距离
const calculateDistance = (positions: any[]) => {
  if (positions.length < 2) return 0

  let totalDistance = 0
  for (let i = 1; i < positions.length; i++) {
    const distance = CesiumLib.Cartesian3.distance(
      positions[i - 1],
      positions[i]
    )
    totalDistance += distance
  }
  return totalDistance
}

// 计算多边形面积
const calculatePolygonArea = (positions: any[]) => {
  if (positions.length < 3) return 0

  try {
    // 检查positions数组的有效性
    if (!Array.isArray(positions) || positions.length === 0) {
      console.warn('positions不是有效的数组或为空')
      return 0
    }

    // 将3D坐标转换为地理坐标进行面积计算
    const coordinates = positions.map((pos, index) => {
      if (!pos || !CesiumLib.defined(pos)) {
        console.warn(`位置${index}无效:`, pos)
        throw new Error(`Invalid position at index ${index}`)
      }

      let cartographic
      try {
        cartographic = CesiumLib.Cartographic.fromCartesian(pos)
      } catch (conversionError) {
        console.warn(`位置${index}坐标转换失败:`, pos, conversionError)
        throw new Error(`Cannot convert position ${index} to cartographic`)
      }

      if (!cartographic) {
        console.warn(`位置${index}转换结果为null:`, pos)
        throw new Error(
          `Cartographic conversion returned null for position ${index}`
        )
      }

      const longitude = CesiumLib.Math.toDegrees(cartographic.longitude)
      const latitude = CesiumLib.Math.toDegrees(cartographic.latitude)

      if (isNaN(longitude) || isNaN(latitude)) {
        console.warn(`位置${index}经纬度计算结果为NaN:`, longitude, latitude)
        throw new Error(`Invalid longitude/latitude for position ${index}`)
      }

      return [longitude, latitude]
    })

    // 验证坐标数据
    if (
      coordinates.some(
        (coord) =>
          !coord || coord.length !== 2 || isNaN(coord[0]) || isNaN(coord[1])
      )
    ) {
      throw new Error('Invalid coordinates for area calculation')
    }

    // 使用简化的球面面积计算
    let area = 0
    const n = coordinates.length

    // 确保多边形是闭合的
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n
      const xi = coordinates[i][0]
      const yi = coordinates[i][1]
      const xj = coordinates[j][0]
      const yj = coordinates[j][1]

      area += xi * yj
      area -= xj * yi
    }

    area = Math.abs(area) / 2.0

    // 转换为平方米（近似值，适用于小区域）
    // 经纬度转平方米的近似公式
    const avgLat =
      coordinates.reduce((sum, coord) => sum + coord[1], 0) / coordinates.length
    const latFactor = 111320 // 纬度1度的米数
    const lonFactor = 111320 * Math.cos((avgLat * Math.PI) / 180) // 经度1度的米数（考虑纬度）

    return area * latFactor * lonFactor
  } catch (error) {
    console.error('面积计算错误:', error)
    return 0
  }
}

// 清理绘制状态
const cleanupDrawing = (preserveCircleCenter = false) => {
  try {
    if (currentDrawingHandler) {
      currentDrawingHandler()
      currentDrawingHandler = null
    }

    if (currentMoveHandler) {
      currentMoveHandler()
      currentMoveHandler = null
    }

    drawingMode = null
    activePoints = []
    activeEntity = null
    activeOutlineEntity = null
    currentClickedPoints = []

    // 移除距离标签
    if (distanceLabelEntity) {
      viewer.entities.remove(distanceLabelEntity)
      distanceLabelEntity = null
    }

    // 移除面积标签
    if (areaLabelEntity) {
      viewer.entities.remove(areaLabelEntity)
      areaLabelEntity = null
    }

    // 移除圆形标签
    if (circleLabelEntity) {
      viewer.entities.remove(circleLabelEntity)
      circleLabelEntity = null
    }

    // 控制点功能已移除

    hideTooltip()

    console.log('绘制状态已清理', preserveCircleCenter ? '（保留圆心点）' : '')
  } catch (error) {
    console.warn('清理绘制状态时出错:', error)
  }
}

// 创建点样式
const createPointStyle = () => {
  const config = MEASUREMENT_CONFIG.layerStyle.image
  return {
    pixelSize: Math.max(config.radius, 8), // 确保点足够大，最小8像素
    color: CesiumLib.Color.fromCssColorString(config.fillColor),
    outlineColor: CesiumLib.Color.WHITE, // 改为白色外边框，更醒目
    outlineWidth: 3, // 增加外边框宽度，提高可见性
    heightReference: CesiumLib.HeightReference.CLAMP_TO_GROUND, // 贴地显示
    disableDepthTestDistance: Number.POSITIVE_INFINITY, // 禁用深度测试，确保点始终可见
    scaleByDistance: new CesiumLib.NearFarScalar(1.0, 1.2, 8000000.0, 0.8), // 距离缩放，近距离稍大
    // 添加发光效果
    distanceDisplayCondition: new CesiumLib.DistanceDisplayCondition(
      0.0,
      Number.MAX_VALUE
    )
  }
}

// 创建线条样式
const createLineStyle = () => {
  const strokeConfig = MEASUREMENT_CONFIG.layerStyle.stroke
  return {
    width: Math.max(strokeConfig.width, 4), // 确保线条足够粗，最小4像素
    clampToGround: true, // 贴地显示线条
    material: CesiumLib.Color.fromCssColorString(strokeConfig.color), // 简化材质
    arcType: CesiumLib.ArcType.GEODESIC, // 使用大圆弧类型，更好地贴合地形
    classificationType: CesiumLib.ClassificationType.BOTH, // 同时分类地形和3D瓦片
    depthFailMaterial: CesiumLib.Color.fromCssColorString(
      strokeConfig.color
    ).withAlpha(0.6) // 深度失败时的材质
  }
}

// 创建多边形样式
const createPolygonStyle = () => {
  const fillConfig = MEASUREMENT_CONFIG.layerStyle.fill

  return {
    material: CesiumLib.Color.fromCssColorString(fillConfig.color),
    outline: false, // 贴地模式下，自带边框不支持，所以禁用
    heightReference: CesiumLib.HeightReference.CLAMP_TO_GROUND, // 贴地显示
    height: 0, // 配合heightReference，必须设置height
    classificationType: CesiumLib.ClassificationType.BOTH, // 同时分类地形和3D瓦片
    // 再次增加粒度，使用极高密度确保多边形完美贴地。
    granularity: CesiumLib.Math.toRadians(0.01)
  }
}

// 移除圆形控制点
// 控制点功能已移除，圆形测量双击即完成

// 生成测量结果
const generateMeasurementResult = (
  type: 'distance' | 'area' | 'circle'
): MeasurementResult => {
  let result: MeasurementResult

  if (type === 'distance') {
    const positions = activePoints.map((point) =>
      CesiumLib.Cartesian3.fromDegrees(point[0], point[1])
    )
    const distance = calculateDistance(positions)

    result = {
      type: 'distance',
      value: distance,
      unit: 'km', // 统一使用km单位
      coordinates: [...currentClickedPoints],
      formattedValue: formatLength(distance),
      clickedPoints: [...currentClickedPoints]
    }
  } else if (type === 'area') {
    const positions = activePoints.map((point) =>
      CesiumLib.Cartesian3.fromDegrees(point[0], point[1])
    )
    const area = calculatePolygonArea(positions)

    result = {
      type: 'area',
      value: area,
      unit: 'km²', // 统一使用km²单位
      coordinates: [...currentClickedPoints],
      formattedValue: formatArea(area),
      clickedPoints: [...currentClickedPoints]
    }
  } else {
    // circle
    if (circleEntity && circleEntity.ellipse) {
      const center = activePoints[0]
      const radius = circleEntity.ellipse.semiMajorAxis._value
      const diameter = radius * 2

      result = {
        type: 'circle',
        value: radius,
        unit: 'km', // 统一使用km单位
        formattedValue: `${tooltipTexts.radius}: ${formatRadius(radius)} | ${
          tooltipTexts.diameter
        }: ${formatDiameter(diameter)}`,
        center: [center[0], center[1]] as [number, number],
        radius: radius,
        diameter: diameter,
        clickedPoints: [...currentClickedPoints]
      }
    } else {
      throw new Error('圆形实体未找到')
    }
  }

  return result
}

// 创建一个辅助函数，为所有测量相关的实体和图元添加标记，便于统一清理
const tagAsMeasurement = (thing: any) => {
  if (thing) {
    thing._isMeasurement = true
  }
  return thing
}

/**
 * 测量距离
 */
export const measureLine = async (map: any) => {
  viewer = map

  // 检查viewer是否是有效的Cesium viewer
  if (!viewer || !viewer.scene || !viewer.scene.canvas) {
    console.error('传入的map对象不是有效的Cesium viewer')
    console.log('传入的map对象:', map)
    return
  }

  // 停止当前测量
  await stopMeasurement(map)

  drawingMode = 'distance'
  activePoints = []
  currentClickedPoints = []

  console.log('开始距离测量')

  // 添加点击事件处理
  const handler = new CesiumLib.ScreenSpaceEventHandler(viewer.scene.canvas)

  handler.setInputAction(async (event: any) => {
    // 获取屏幕坐标对应的地理位置
    let pickedPosition = viewer.scene.pickPosition(event.position)
    if (!pickedPosition || !CesiumLib.defined(pickedPosition)) {
      pickedPosition = viewer.camera.pickEllipsoid(event.position)
    }

    if (pickedPosition && CesiumLib.defined(pickedPosition)) {
      const cartographic = CesiumLib.Cartographic.fromCartesian(pickedPosition)
      const longitude = CesiumLib.Math.toDegrees(cartographic.longitude)
      const latitude = CesiumLib.Math.toDegrees(cartographic.latitude)

      activePoints.push([longitude, latitude])
      currentClickedPoints.push([longitude, latitude])

      // 如果有两个或更多点，绘制线条
      if (activePoints.length >= 2) {
        const positions = activePoints.map((point) => {
          return CesiumLib.Cartesian3.fromDegrees(point[0], point[1])
        })

        if (activeEntity) {
          if (activeEntity instanceof CesiumLib.Primitive) {
            viewer.scene.primitives.remove(activeEntity)
          } else {
            viewer.entities.remove(activeEntity)
          }
          activeEntity = null
        }

        // 创建贴地线条
        activeEntity = tagAsMeasurement(
          viewer.entities.add({
            polyline: {
              positions: positions,
              ...createLineStyle()
            }
          })
        )

        // 计算距离并创建或更新标签
        const distance = calculateDistance(positions)
        const lastPoint = positions[positions.length - 1]

        if (distanceLabelEntity) {
          // 更新现有标签
          distanceLabelEntity.position = lastPoint
          distanceLabelEntity.label.text = formatLength(distance)
        } else {
          // 创建新标签（标记为测量实体）
          distanceLabelEntity = tagAsMeasurement(
            viewer.entities.add({
              position: lastPoint,
              label: {
                text: formatLength(distance),
                font: MEASUREMENT_CONFIG.tooltipStyle.fontSize + ' sans-serif',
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
                disableDepthTestDistance: Number.POSITIVE_INFINITY
              }
            })
          )
        }
      }
    }
  }, CesiumLib.ScreenSpaceEventType.LEFT_CLICK)

  // 鼠标移动事件
  handler.setInputAction((event: any) => {
    if (activePoints.length > 0) {
      let pickedPosition = viewer.scene.pickPosition(event.endPosition)
      if (!pickedPosition || !CesiumLib.defined(pickedPosition)) {
        pickedPosition = viewer.camera.pickEllipsoid(event.endPosition)
      }

      if (pickedPosition && CesiumLib.defined(pickedPosition)) {
        const cartographic =
          CesiumLib.Cartographic.fromCartesian(pickedPosition)
        const longitude = CesiumLib.Math.toDegrees(cartographic.longitude)
        const latitude = CesiumLib.Math.toDegrees(cartographic.latitude)

        const tempPoints = [...activePoints, [longitude, latitude]]
        const positions = tempPoints.map((point) => {
          return CesiumLib.Cartesian3.fromDegrees(point[0], point[1])
        })

        if (activeEntity) {
          if (activeEntity instanceof CesiumLib.Primitive) {
            viewer.scene.primitives.remove(activeEntity)
          } else {
            viewer.entities.remove(activeEntity)
          }
          activeEntity = null
        }

        // 创建临时线条实体
        activeEntity = tagAsMeasurement(
          viewer.entities.add({
            polyline: {
              positions: positions,
              ...createLineStyle()
            }
          })
        )
      }
    }
  }, CesiumLib.ScreenSpaceEventType.MOUSE_MOVE)

  currentDrawingHandler = () => handler.destroy()
}

/**
 * 测量面积
 */
export const measurePolygon = async (map: any) => {
  viewer = map

  // 使用辅助函数获取Cesium对象

  // 检查Cesium是否可用
  if (!CesiumLib.ScreenSpaceEventHandler) {
    console.error('Cesium未加载')
    return
  }

  // 检查viewer是否是有效的Cesium viewer
  if (!viewer || !viewer.scene || !viewer.scene.canvas) {
    console.error('传入的map对象不是有效的Cesium viewer')
    console.log('传入的map对象:', map)
    return
  }

  // 停止当前测量
  await stopMeasurement(map)

  drawingMode = 'area'
  activePoints = []
  currentClickedPoints = []

  console.log('开始面积测量')

  // 添加点击事件处理
  const handler = new CesiumLib.ScreenSpaceEventHandler(viewer.scene.canvas)

  handler.setInputAction(async (event: any) => {
    // 获取屏幕坐标对应的地理位置
    let pickedPosition = viewer.scene.pickPosition(event.position)
    if (!pickedPosition || !CesiumLib.defined(pickedPosition)) {
      pickedPosition = viewer.camera.pickEllipsoid(event.position)
    }

    if (pickedPosition && CesiumLib.defined(pickedPosition)) {
      const cartographic = CesiumLib.Cartographic.fromCartesian(pickedPosition)
      const longitude = CesiumLib.Math.toDegrees(cartographic.longitude)
      const latitude = CesiumLib.Math.toDegrees(cartographic.latitude)

      activePoints.push([longitude, latitude])
      currentClickedPoints.push([longitude, latitude])

      // 如果有三个或更多点，绘制多边形
      if (activePoints.length >= 3) {
        const positions = activePoints.map((point) =>
          CesiumLib.Cartesian3.fromDegrees(point[0], point[1])
        )

        if (activeEntity) {
          if (activeEntity instanceof CesiumLib.Primitive) {
            viewer.scene.primitives.remove(activeEntity)
          } else {
            viewer.entities.remove(activeEntity)
          }
          activeEntity = null
        }
        if (activeOutlineEntity) {
          viewer.entities.remove(activeOutlineEntity)
          activeOutlineEntity = null
        }

        // 创建贴地多边形填充
        const polygonEntity = viewer.entities.add({
          polygon: {
            hierarchy: positions,
            ...createPolygonStyle()
          }
        })

        // 创建贴地多边形边框线条
        const outlinePositions = [...positions, positions[0]] // 闭合多边形
        const outlineEntity = viewer.entities.add({
          polyline: {
            positions: outlinePositions,
            ...createLineStyle()
          }
        })

        activeEntity = polygonEntity
        activeOutlineEntity = outlineEntity

        // 计算面积并创建或更新标签
        try {
          const area = calculatePolygonArea(positions)
          const centerPosition =
            CesiumLib.BoundingSphere.fromPoints(positions).center

          if (areaLabelEntity) {
            // 更新现有标签
            areaLabelEntity.position = centerPosition
            areaLabelEntity.label.text = formatArea(area)
          } else {
            // 创建新标签（标记为测量实体）
            areaLabelEntity = tagAsMeasurement(
              viewer.entities.add({
                position: centerPosition,
                label: {
                  text: formatArea(area),
                  font:
                    MEASUREMENT_CONFIG.tooltipStyle.fontSize + ' sans-serif',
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
                  disableDepthTestDistance: Number.POSITIVE_INFINITY
                }
              })
            )
          }
        } catch (error) {
          console.warn('面积计算失败:', error)
          // 可以在这里处理或移除标签
          if (areaLabelEntity) {
            viewer.entities.remove(areaLabelEntity)
            areaLabelEntity = null
          }
        }
      }
    }
  }, CesiumLib.ScreenSpaceEventType.LEFT_CLICK)

  // 鼠标移动事件
  handler.setInputAction((event: any) => {
    if (activePoints.length >= 1) {
      // 至少有1个点时就开始绘制
      let pickedPosition = viewer.scene.pickPosition(event.endPosition)
      if (!pickedPosition || !CesiumLib.defined(pickedPosition)) {
        pickedPosition = viewer.camera.pickEllipsoid(event.endPosition)
      }

      if (pickedPosition && CesiumLib.defined(pickedPosition)) {
        const cartographic =
          CesiumLib.Cartographic.fromCartesian(pickedPosition)
        const longitude = CesiumLib.Math.toDegrees(cartographic.longitude)
        const latitude = CesiumLib.Math.toDegrees(cartographic.latitude)

        const tempPoints = [...activePoints, [longitude, latitude]]
        const positions = tempPoints.map((point) =>
          CesiumLib.Cartesian3.fromDegrees(point[0], point[1])
        )

        if (activeEntity) {
          if (activeEntity instanceof CesiumLib.Primitive) {
            viewer.scene.primitives.remove(activeEntity)
          } else {
            viewer.entities.remove(activeEntity)
          }
          activeEntity = null
        }
        if (activeOutlineEntity) {
          viewer.entities.remove(activeOutlineEntity)
          activeOutlineEntity = null
        }

        if (tempPoints.length === 2) {
          // 只有两个点时，绘制临时线
          activeEntity = tagAsMeasurement(
            viewer.entities.add({
              polyline: {
                positions: positions,
                ...createLineStyle()
              }
            })
          )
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
                granularity: CesiumLib.Math.toRadians(0.01)
              }
            })
          )

          // 单独创建边框实体
          const outlinePositions = [...positions, positions[0]]
          activeOutlineEntity = tagAsMeasurement(
            viewer.entities.add({
              polyline: {
                positions: outlinePositions,
                ...createLineStyle()
              }
            })
          )
        }
      }
    }
  }, CesiumLib.ScreenSpaceEventType.MOUSE_MOVE)

  currentDrawingHandler = () => handler.destroy()
}

/**
 * 测量圆形范围
 */
export const measureCircle = async (map: any) => {
  viewer = map

  // 检查Cesium是否可用
  if (!CesiumLib.ScreenSpaceEventHandler) {
    console.error('Cesium未正确加载')
    return
  }

  // 检查viewer是否是有效的Cesium viewer
  if (!viewer || !viewer.scene || !viewer.scene.canvas) {
    console.error('传入的map对象不是有效的Cesium viewer')
    return
  }

  // 停止当前测量
  await stopMeasurement(map)

  drawingMode = 'circle'
  activePoints = []
  currentClickedPoints = []

  console.log('开始圆形范围测量')

  // 圆形测量相关变量
  let handler: any = null
  let circleCenterEntity: any = null // 圆心点 entity
  let temporaryCircleEntity: any = null // 临时圆形entity
  let circleResultEntity: any = null // 结果圆形entity
  let circleEndPoint: any = null // 结束点
  let circleCenterPoint: any = null // 圆心点

  // 清除所有点击事件
  if (currentDrawingHandler) {
    currentDrawingHandler()
    currentDrawingHandler = null
  }

  handler = new CesiumLib.ScreenSpaceEventHandler(viewer.scene.canvas)

  // 鼠标点击左键 - 设置圆心
  handler.setInputAction((event: any) => {
    // 如果已经有圆心了，不允许再次点击
    if (circleCenterEntity) {
      return
    }

    // 屏幕坐标转为世界坐标
    let pickedPosition = viewer.scene.pickPosition(event.position)
    if (!pickedPosition || !CesiumLib.defined(pickedPosition)) {
      pickedPosition = viewer.camera.pickEllipsoid(event.position)
    }

    if (!pickedPosition || !CesiumLib.defined(pickedPosition)) return

    const cartographic = CesiumLib.Cartographic.fromCartesian(pickedPosition)
    const lon = CesiumLib.Math.toDegrees(cartographic.longitude) // 经度
    const lat = CesiumLib.Math.toDegrees(cartographic.latitude) // 纬度

    // 设置中心点坐标和结束点坐标
    circleEndPoint = circleCenterPoint = {
      lon: lon,
      lat: lat,
      height: 0
    }

    // 记录点击点位
    activePoints.push([lon, lat])
    currentClickedPoints.push([lon, lat])

    // 绘制圆心点
    createCircleCenterPoint([lon, lat])

    // 开始绘制动态圆形
    drawDynamicCircle(circleCenterPoint)

    // 鼠标移动--实时绘制圆形
    handler.setInputAction((moveEvent: any) => {
      let movePickedPosition = viewer.scene.pickPosition(moveEvent.endPosition)
      if (!movePickedPosition || !CesiumLib.defined(movePickedPosition)) {
        movePickedPosition = viewer.camera.pickEllipsoid(moveEvent.endPosition)
      }

      if (movePickedPosition && CesiumLib.defined(movePickedPosition)) {
        const moveCartographic =
          CesiumLib.Cartographic.fromCartesian(movePickedPosition)
        const moveLon = CesiumLib.Math.toDegrees(moveCartographic.longitude)
        const moveLat = CesiumLib.Math.toDegrees(moveCartographic.latitude)

        if (temporaryCircleEntity) {
          // 修改结束点-用于动态绘制圆形
          circleEndPoint = {
            lon: moveLon,
            lat: moveLat,
            height: 0
          }
        }
      }
    }, CesiumLib.ScreenSpaceEventType.MOUSE_MOVE)
  }, CesiumLib.ScreenSpaceEventType.LEFT_CLICK)

  // 双击事件 - 确定圆形范围
  handler.setInputAction((event: any) => {
    // 如果还没有圆心，先设置圆心
    if (!circleCenterEntity) {
      // 屏幕坐标转为世界坐标
      let pickedPosition = viewer.scene.pickPosition(event.position)
      if (!pickedPosition || !CesiumLib.defined(pickedPosition)) {
        pickedPosition = viewer.camera.pickEllipsoid(event.position)
      }

      if (!pickedPosition || !CesiumLib.defined(pickedPosition)) return

      const cartographic = CesiumLib.Cartographic.fromCartesian(pickedPosition)
      const lon = CesiumLib.Math.toDegrees(cartographic.longitude)
      const lat = CesiumLib.Math.toDegrees(cartographic.latitude)

      // 设置中心点
      circleEndPoint = circleCenterPoint = {
        lon: lon,
        lat: lat,
        height: 0
      }

      // 记录点击点位
      activePoints.push([lon, lat])
      currentClickedPoints.push([lon, lat])

      // 绘制圆心点
      createCircleCenterPoint([lon, lat])

      // 设置一个默认半径并完成圆形
      circleEndPoint = {
        lon: lon + 0.001, // 大约100米的偏移
        lat: lat,
        height: 0
      }
    }

    // 设置最终点（当前鼠标位置）
    let pickedPosition = viewer.scene.pickPosition(event.position)
    if (!pickedPosition || !CesiumLib.defined(pickedPosition)) {
      pickedPosition = viewer.camera.pickEllipsoid(event.position)
    }

    if (pickedPosition && CesiumLib.defined(pickedPosition)) {
      const cartographic = CesiumLib.Cartographic.fromCartesian(pickedPosition)
      const lon = CesiumLib.Math.toDegrees(cartographic.longitude)
      const lat = CesiumLib.Math.toDegrees(cartographic.latitude)

      circleEndPoint = {
        lon: lon,
        lat: lat,
        height: 0
      }
    }

    // 清除事件
    handler.removeInputAction(CesiumLib.ScreenSpaceEventType.LEFT_CLICK)
    handler.removeInputAction(CesiumLib.ScreenSpaceEventType.MOUSE_MOVE)
    handler.removeInputAction(CesiumLib.ScreenSpaceEventType.LEFT_DOUBLE_CLICK)

    // 完全销毁原有的handler，防止与拖拽处理器冲突
    handler.destroy()
    handler = null

    // 只清除临时圆，保留中心点
    if (temporaryCircleEntity) {
      viewer.entities.remove(temporaryCircleEntity)
      temporaryCircleEntity = null
    }

    // 双击完成测量，直接调用完成测量功能
    requestAnimationFrame(() => {
      try {
        // 绘制结果圆
        drawFinalCircle()

        const radius = twoPointsDistance(circleCenterPoint, circleEndPoint)
        console.log('双击完成测量，半径:', radius)

        // 直接调用完成测量功能
        setTimeout(() => {
          finishCurrentMeasurement(map).then((result) => {
            console.log('圆形测量完成:', result?.formattedValue)
          })
        }, 100)
      } catch (error: any) {
        console.error('完成测量时出错:', error.message)
      }
    })
  }, CesiumLib.ScreenSpaceEventType.LEFT_DOUBLE_CLICK)

  // 创建圆心点
  const createCircleCenterPoint = (pointArr: number[]) => {
    // 验证坐标有效性
    if (
      !pointArr ||
      pointArr.length < 2 ||
      !isFinite(pointArr[0]) ||
      !isFinite(pointArr[1])
    ) {
      console.error('无效的圆心坐标:', pointArr)
      return
    }

    // 确保坐标值在有效范围内
    const lon = Math.max(-180, Math.min(180, pointArr[0]))
    const lat = Math.max(-90, Math.min(90, pointArr[1]))

    const pointStyle = createPointStyle()
    circleCenterEntity = tagAsMeasurement(
      viewer.entities.add({
        position: CesiumLib.Cartesian3.fromDegrees(lon, lat, 0),
        description: 'circle-center', // 添加描述标识，避免被意外清理
        point: pointStyle
      })
    )
  }

  // 绘制动态圆
  const drawDynamicCircle = (point: any) => {
    // 验证坐标有效性
    if (!point || !isFinite(point.lon) || !isFinite(point.lat)) {
      console.error('无效的圆心坐标:', point)
      return
    }

    // 确保坐标值在有效范围内
    const lon = Math.max(-180, Math.min(180, point.lon))
    const lat = Math.max(-90, Math.min(90, point.lat))

    temporaryCircleEntity = tagAsMeasurement(
      viewer.entities.add({
        position: CesiumLib.Cartesian3.fromDegrees(lon, lat, 0),
        ellipse: {
          semiMinorAxis: new CesiumLib.CallbackProperty(() => {
            const radius = twoPointsDistance(point, circleEndPoint)
            // 确保半径为有效数值，最小值为0.1米避免Cesium错误
            return Math.max(radius || 0.1, 0.1)
          }, false),
          semiMajorAxis: new CesiumLib.CallbackProperty(() => {
            const radius = twoPointsDistance(point, circleEndPoint)
            // 确保半径为有效数值，最小值为0.1米避免Cesium错误
            return Math.max(radius || 0.1, 0.1)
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
          granularity: CesiumLib.Math.toRadians(0.1)
        }
      })
    )
  }

  // 绘制结果圆形
  const drawFinalCircle = () => {
    let radius = twoPointsDistance(circleCenterPoint, circleEndPoint)

    // 确保半径有效，最小值为0.1米避免Cesium错误
    if (!radius || radius <= 0 || !isFinite(radius)) {
      console.warn('半径无效，使用最小值0.1米')
      radius = 0.1 // 最小值0.1米，避免Cesium渲染错误
    } else {
      radius = Math.max(radius, 0.1) // 确保不小于0.1米
    }

    // 验证圆心坐标有效性
    if (
      !circleCenterPoint ||
      !isFinite(circleCenterPoint.lon) ||
      !isFinite(circleCenterPoint.lat)
    ) {
      console.error('无效的圆心坐标:', circleCenterPoint)
      return
    }

    // 确保坐标值在有效范围内
    const centerLon = Math.max(-180, Math.min(180, circleCenterPoint.lon))
    const centerLat = Math.max(-90, Math.min(90, circleCenterPoint.lat))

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
          granularity: CesiumLib.Math.toRadians(0.1)
        }
      })
    )

    // 创建最终标签
    const output = `${tooltipTexts.radius}: ${formatRadius(radius)} | ${
      tooltipTexts.diameter
    }: ${formatDiameter(radius * 2)}`

    const labelEntity = tagAsMeasurement(
      viewer.entities.add({
        position: CesiumLib.Cartesian3.fromDegrees(centerLon, centerLat, 0),
        label: {
          text: output,
          font: MEASUREMENT_CONFIG.tooltipStyle.fontSize + ' sans-serif',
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
          disableDepthTestDistance: Number.POSITIVE_INFINITY
        }
      })
    )

    // 为标签添加圆心坐标标识
    labelEntity.description = `circle-center:${centerLon},${centerLat}`

    // 设置全局变量用于后续操作
    circleEntity = circleResultEntity
    isCircleEditing = true

    console.log('圆形绘制完成，半径:', formatRadius(radius))
    console.log('circleEntity设置完成:', circleEntity ? '存在' : '不存在')
    console.log(
      'circleResultEntity设置完成:',
      circleResultEntity ? '存在' : '不存在'
    )
  }

  // 根据经纬度计算两点之间的直线距离
  const twoPointsDistance = (startPoint: any, endPoint: any) => {
    try {
      if (!startPoint || !endPoint) return 0.1 // 返回最小值避免Cesium错误

      // 检查坐标是否有效
      if (
        !isFinite(startPoint.lon) ||
        !isFinite(startPoint.lat) ||
        !isFinite(endPoint.lon) ||
        !isFinite(endPoint.lat)
      ) {
        return 0.1
      }

      // 确保坐标值在有效范围内
      const startLon = Math.max(-180, Math.min(180, startPoint.lon))
      const startLat = Math.max(-90, Math.min(90, startPoint.lat))
      const endLon = Math.max(-180, Math.min(180, endPoint.lon))
      const endLat = Math.max(-90, Math.min(90, endPoint.lat))

      const startPosition = CesiumLib.Cartesian3.fromDegrees(
        startLon,
        startLat,
        startPoint.height || 0
      )
      const endPosition = CesiumLib.Cartesian3.fromDegrees(
        endLon,
        endLat,
        endPoint.height || 0
      )

      const distance = CesiumLib.Cartesian3.distance(startPosition, endPosition)

      // 确保返回有效的距离值，最小为0.1米避免Cesium渲染错误
      return Math.max(distance || 0.1, 0.1)
    } catch (error) {
      console.warn('计算距离时出错:', error)
      return 0.1 // 返回最小值避免Cesium错误
    }
  }

  // 控制点功能已移除，双击即完成圆形测量

  // 保存清理函数
  currentDrawingHandler = () => {
    if (handler) {
      handler.destroy()
      handler = null
    }
  }
}

/**
 * 完成当前测量
 */
export const finishCurrentMeasurement = async (
  map: any
): Promise<MeasurementResult | null> => {
  if (!drawingMode) return null

  try {
    let result: MeasurementResult

    // 特殊处理圆形测量，因为它在双击时就已完成
    if (drawingMode === 'circle') {
      if (isCircleEditing && circleEntity) {
        // 控制点功能已移除，圆形已完成

        result = generateMeasurementResult('circle')

        // 对于圆形测量，不执行cleanupDrawing，保留圆心点和标签
        // 只清理绘制状态，但保持测量工具活跃状态
        drawingMode = null
        isCircleEditing = false // 重置圆形编辑状态
        circleEntity = null // 清空圆形实体引用

        if (currentDrawingHandler) {
          currentDrawingHandler()
          currentDrawingHandler = null
        }
        if (currentMoveHandler) {
          currentMoveHandler()
          currentMoveHandler = null
        }

        // 重置测量状态：activeMeasurementType为null，isMeasuring保持true
        // 这样用户可以继续进行其他类型的测量
        console.log('重置测量状态，允许继续测量')

        // 触发测量完成事件通知Vue组件更新UI状态
        try {
          // 调用回调函数通知Vue组件测量已完成
          if (measurementCompleteCallback) {
            measurementCompleteCallback(result)
            console.log('圆形测量完成，已通过回调函数通知Vue组件')
          } else {
            console.warn('测量完成回调函数未设置')
          }
        } catch (error: any) {
          console.warn('调用测量完成回调函数失败:', error.message)
        }

        console.log('圆形测量完成，控制点已移除，半径:', result.formattedValue)
        return result
      }
    }

    if (activePoints.length < 2 && drawingMode !== 'circle') {
      console.warn('测量点数不足，无法完成测量')
      await stopMeasurement(map)
      return null
    }

    // 生成测量结果
    result = generateMeasurementResult(drawingMode)

    // 清除所有临时的"幽灵"实体
    if (activeEntity) {
      if (activeEntity instanceof CesiumLib.Primitive) {
        viewer.scene.primitives.remove(activeEntity)
      } else {
        viewer.entities.remove(activeEntity)
      }
    }
    if (activeOutlineEntity) viewer.entities.remove(activeOutlineEntity)
    if (distanceLabelEntity) viewer.entities.remove(distanceLabelEntity)
    if (areaLabelEntity) viewer.entities.remove(areaLabelEntity)

    // 根据最终的点，重新创建永久的、干净的实体
    if (drawingMode === 'distance' && activePoints.length >= 2) {
      const positions = activePoints.map((point) =>
        CesiumLib.Cartesian3.fromDegrees(point[0], point[1])
      )
      // 绘制最终线（标记为测量实体）
      tagAsMeasurement(
        viewer.entities.add({
          polyline: {
            positions: positions,
            ...createLineStyle()
          }
        })
      )
      // 绘制最终标签（标记为测量实体）
      const lastPoint = positions[positions.length - 1]
      tagAsMeasurement(
        viewer.entities.add({
          position: lastPoint,
          label: {
            text: result.formattedValue,
            font: MEASUREMENT_CONFIG.tooltipStyle.fontSize + ' sans-serif',
            fillColor: CesiumLib.Color.fromCssColorString(
              MEASUREMENT_CONFIG.tooltipStyle.color
            ),
            backgroundColor: CesiumLib.Color.fromCssColorString(
              MEASUREMENT_CONFIG.tooltipStyle.background
            ),
            showBackground: true,
            backgroundPadding: new CesiumLib.Cartesian2(8, 4),
            horizontalOrigin: CesiumLib.HorizontalOrigin.LEFT,
            verticalOrigin: CesiumLib.VerticalOrigin.BOTTOM,
            heightReference: CesiumLib.HeightReference.CLAMP_TO_GROUND,
            pixelOffset: new CesiumLib.Cartesian2(10, -10),
            disableDepthTestDistance: Number.POSITIVE_INFINITY
          }
        })
      )
    } else if (drawingMode === 'area' && activePoints.length >= 3) {
      const positions = activePoints.map((point) =>
        CesiumLib.Cartesian3.fromDegrees(point[0], point[1])
      )
      // 恢复使用Entity API绘制最终多边形
      tagAsMeasurement(
        viewer.entities.add({
          polygon: {
            hierarchy: new CesiumLib.PolygonHierarchy(positions),
            material: CesiumLib.Color.fromCssColorString(
              MEASUREMENT_CONFIG.layerStyle.fill.color
            ).withAlpha(0.3),
            clampToGround: true,
            granularity: CesiumLib.Math.toRadians(0.01)
          }
        })
      )

      // 绘制最终边框
      const outlinePositions = [...positions, positions[0]]
      tagAsMeasurement(
        viewer.entities.add({
          polyline: {
            positions: outlinePositions,
            ...createLineStyle()
          }
        })
      )
      // 绘制最终面积标签（标记为测量实体）
      const centerPosition =
        CesiumLib.BoundingSphere.fromPoints(positions).center
      tagAsMeasurement(
        viewer.entities.add({
          position: centerPosition,
          label: {
            text: result.formattedValue,
            font: MEASUREMENT_CONFIG.tooltipStyle.fontSize + ' sans-serif',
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
            disableDepthTestDistance: Number.POSITIVE_INFINITY
          }
        })
      )
    }

    // 清理绘制状态（句柄、状态变量等）
    cleanupDrawing()

    // 触发测量完成事件（简化方式避免DataCloneError）
    try {
      if (map.scene && map.scene.postRender) {
        // 使用简单的事件触发方式
        setTimeout(() => {
          console.log('测量完成事件触发')
        }, 100)
      }
    } catch (error: any) {
      console.warn('事件触发失败:', error.message)
    }

    console.log('测量完成，类型:', result.type, '值:', result.formattedValue)
    return result
  } catch (error: any) {
    console.error('完成测量时出错:', error)
    await stopMeasurement(map)
    return null
  }
}

/**
 * 停止当前测量
 */
export const stopMeasurement = async (map: any) => {
  cleanupDrawing()
  console.log('停止测量（保留已有结果）', map)
}

/**
 * 清空所有测量结果
 */
export const clearMeasure = async (map: any) => {
  // 控制点功能已移除

  // 清除所有标记为测量的实体
  const entities = viewer.entities.values
  for (let i = entities.length - 1; i >= 0; i--) {
    const entity = entities[i]
    if (entity._isMeasurement) {
      viewer.entities.remove(entity)
    }
  }

  // 清除所有标记为测量的图元
  for (let i = viewer.scene.primitives.length - 1; i >= 0; i--) {
    const p = viewer.scene.primitives.get(i)
    if (p._isMeasurement) {
      viewer.scene.primitives.remove(p)
    }
  }

  // 清除所有tooltip（包括临时tooltip）
  const tooltips = document.querySelectorAll('.measurement-result-tooltip')
  tooltips.forEach((tooltip: any) => {
    if (tooltip.parentNode) {
      tooltip.parentNode.removeChild(tooltip)
    }
  })

  // 清除当前的临时tooltip
  if (tooltipElement && tooltipElement.parentNode) {
    tooltipElement.parentNode.removeChild(tooltipElement)
    tooltipElement = null
  }

  // 清理绘制状态
  cleanupDrawing()

  console.log('测量图层已清空', map)
}

/**
 * 获取圆形编辑状态
 */
export const getCircleEditingState = () => {
  return {
    isEditing: isCircleEditing,
    hasControlPoint: false // 控制点功能已移除
  }
}
