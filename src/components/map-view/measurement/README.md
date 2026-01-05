# 2D 测量工具模块

## 文件结构

```
measurement/
├── index.ts          # 主入口文件，统一导出所有功能
├── types.ts          # 类型定义和接口
├── utils.ts          # 工具函数
├── layers.ts         # 图层创建函数
├── interactions.ts   # 交互创建函数
├── core.ts          # 核心测量功能
└── README.md        # 说明文档
```

## 模块说明

### types.ts

- `MeasurementResult`: 测量结果接口
- `TooltipTexts`: 提示文字配置接口
- `MeasurementState`: 测量状态管理接口
- `LayerRefs`: 图层引用接口
- `DrawRefs`: 绘制交互引用接口
- `CleanupOptions`: 清理选项接口

### utils.ts

- `setTooltipTexts`: 设置提示文字配置
- `formatLength`: 格式化长度单位
- `formatArea`: 格式化面积单位
- `formatRadius`: 格式化圆形半径单位
- `formatDiameter`: 格式化圆形直径单位
- `addClickedPoint`: 添加点击点位记录
- `createMeasureTooltipElement`: 创建测量提示元素
- `createDrawStyle`: 创建绘制样式
- `handleGeometryChange`: 处理几何变化事件
- `resetMouseStyle`: 重置鼠标样式

### layers.ts

- `createLineVectorLayer`: 创建距离测量图层
- `createAreaVectorLayer`: 创建面积测量图层
- `createCircleVectorLayer`: 创建圆形测量图层

### interactions.ts

- `createLineDrawInteraction`: 创建距离测量交互
- `createAreaDrawInteraction`: 创建面积测量交互
- `createCustomCircleMeasurement`: 创建自定义圆形测量交互

### core.ts

- `setMeasurementCompleteCallback`: 设置测量完成回调函数
- `measureLine`: 测量距离
- `measurePolygon`: 测量面积
- `measureCircle`: 测量圆形范围
- `finishCurrentMeasurement`: 完成当前测量
- `stopMeasurement`: 停止当前测量
- `clearMeasure`: 清空测量图层
- `getCircleEditingState`: 获取圆形编辑状态

## 使用方式

### 基本使用

```typescript
import { measureLine, measurePolygon, measureCircle } from "./measurement";

// 测量距离
await measureLine(map);

// 测量面积
await measurePolygon(map);

// 测量圆形
await measureCircle(map);
```

### 设置回调

```typescript
import { setMeasurementCompleteCallback } from "./measurement";

setMeasurementCompleteCallback((result) => {
  console.log("测量完成:", result);
});
```

### 自定义提示文字

```typescript
import { setTooltipTexts } from "./measurement";

setTooltipTexts({
  distance: "距离",
  area: "面积",
  radius: "半径",
  diameter: "直径",
});
```

## 向后兼容

原有的 `2Dmeasurement.ts` 文件仍然保持向后兼容，所有原有的导入方式都可以继续使用：

```typescript
import { measureLine, measurePolygon, measureCircle } from "./2Dmeasurement";
```

## 优势

1. **模块化**: 功能按职责分离，便于维护
2. **可复用**: 各个模块可以独立使用
3. **类型安全**: 完整的 TypeScript 类型定义
4. **向后兼容**: 保持原有 API 不变
5. **易于测试**: 每个模块可以独立测试
6. **代码清晰**: 文件结构清晰，便于理解
