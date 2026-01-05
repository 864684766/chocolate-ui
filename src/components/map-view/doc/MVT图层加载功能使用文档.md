# MVT图层加载功能使用文档

## 概述

MVT（Mapbox Vector Tiles）图层加载功能允许您根据服务地址动态加载和移除矢量瓦片图层。该功能目前支持2D模式，3D模式正在开发中。

## 功能特点

- ✅ **2D模式支持**：完全支持OpenLayers 2D地图
- 🚧 **3D模式支持**：正在开发中（占位实现）
- 🎨 **样式控制**：样式由调用侧通过其他方式控制，组件仅负责加载和渲染图层
- 🔄 **动态加载**：支持运行时动态加载和移除图层
- 🆔 **图层标识**：通过唯一ID管理图层，支持精确控制

## API 方法

### loadMvtLayer

加载MVT图层到地图上。

#### 方法签名

```typescript
loadMvtLayer(
  layerUrl: string,
  layerId: string
): Promise<void>
```

#### 参数说明

| 参数 | 类型 | 必填 | 说明 |
|------|------|------|------|
| `layerUrl` | `string` | ✅ | MVT图层服务URL地址，支持`{z}/{x}/{y}`参数替换，例如：`https://example.com/tiles/{z}/{x}/{y}.mvt` |
| `layerId` | `string` | ✅ | 图层唯一标识符，用于后续移除图层。建议使用有意义的名称，如：`"pipeline-line-layer"` |

#### 样式说明

**重要**：组件不设置默认样式，样式由调用侧通过其他方式控制。您可以通过以下方式设置样式：

1. **通过OpenLayers的图层样式API**：加载图层后，通过地图实例获取图层并设置样式
2. **通过MVT服务的样式配置**：如果MVT服务支持样式配置，可以在服务端配置
3. **通过OpenLayers的样式函数**：使用OpenLayers的样式函数动态设置样式

组件仅负责加载和渲染图层，样式控制权完全在调用侧。

#### 返回值

- `Promise<void>`：异步操作，加载成功时resolve，失败时reject

#### 使用示例

```vue
<template>
  <MapView ref="mapRef" />
  <button @click="loadLayer">加载管线图层</button>
</template>

<script setup>
import { ref } from 'vue';
import MapView from '@/components/map-view/index.vue';

const mapRef = ref();

async function loadLayer() {
  try {
    await mapRef.value.loadMvtLayer(
      'https://gis.lshywater.cn/api/analyse/gs/ln/mvt/{z}/{x}/{y}.mvt',
      'pipeline-line-layer'
    );
    console.log('图层加载成功');
    
    // 如果需要设置样式，可以通过地图实例获取图层并设置
    // 示例：设置线条样式
    // const map = mapRef.value.getMapInstance(); // 需要地图组件暴露getMapInstance方法
    // const layer = map.getLayers().getArray().find(l => l.get('id') === 'pipeline-line-layer');
    // if (layer) {
    //   const { Style, Stroke } = await import('ol/style');
    //   layer.setStyle(new Style({
    //     stroke: new Stroke({ color: '#00bcd4', width: 3 })
    //   }));
    // }
  } catch (error) {
    console.error('图层加载失败:', error);
  }
}
</script>
```

### removeMvtLayer

从地图上移除指定的MVT图层。

#### 方法签名

```typescript
removeMvtLayer(layerId: string): Promise<void>
```

#### 参数说明

| 参数 | 类型 | 必填 | 说明 |
|------|------|------|------|
| `layerId` | `string` | ✅ | 要移除的图层唯一标识符，必须与加载时使用的`layerId`一致 |

#### 返回值

- `Promise<void>`：异步操作，移除成功时resolve，失败时reject

#### 使用示例

```vue
<template>
  <MapView ref="mapRef" />
  <button @click="removeLayer">移除图层</button>
</template>

<script setup>
import { ref } from 'vue';
import MapView from '@/components/map-view/index.vue';

const mapRef = ref();

async function removeLayer() {
  try {
    await mapRef.value.removeMvtLayer('pipeline-line-layer');
    console.log('图层移除成功');
  } catch (error) {
    console.error('图层移除失败:', error);
  }
}
</script>
```

## 样式设置说明

### 组件不设置默认样式

组件仅负责加载和渲染MVT图层，**不设置任何默认样式**。样式完全由调用侧控制。

### 如何设置图层样式

#### 方法1：通过OpenLayers API设置样式（推荐）

```javascript
import { Style, Stroke, Circle, Fill } from 'ol/style';

// 加载图层后设置样式
async function loadLayerWithStyle() {
  // 1. 加载图层
  await mapRef.value.loadMvtLayer(
    'https://example.com/tiles/{z}/{x}/{y}.mvt',
    'my-layer'
  );
  
  // 2. 获取地图实例和图层（需要地图组件暴露getMapInstance方法）
  // const map = mapRef.value.getMapInstance();
  // const layer = map.getLayers().getArray().find(l => l.get('id') === 'my-layer');
  
  // 3. 设置样式
  // if (layer) {
  //   // 线条样式示例
  //   layer.setStyle(new Style({
  //     stroke: new Stroke({
  //       color: '#00bcd4',
  //       width: 3
  //     })
  //   }));
  //   
  //   // 或使用样式函数（支持动态样式）
  //   layer.setStyle((feature) => {
  //     return new Style({
  //       stroke: new Stroke({
  //         color: feature.get('color') || '#00bcd4',
  //         width: feature.get('width') || 3
  //       })
  //     });
  //   });
  // }
}
```

#### 方法2：通过MVT服务配置样式

如果您的MVT服务支持样式配置（如Mapbox Style Specification），可以在服务端配置样式，图层会自动应用服务端配置的样式。

#### 方法3：使用OpenLayers的样式函数

```javascript
// 动态样式函数示例
const styleFunction = (feature, resolution) => {
  const zoom = map.getView().getZoom();
  
  // 根据缩放级别返回不同样式
  if (zoom < 12) {
    return new Style({
      stroke: new Stroke({ color: '#ff5722', width: 5 })
    });
  } else {
    return new Style({
      stroke: new Stroke({ color: '#00bcd4', width: 3 })
    });
  }
};

// layer.setStyle(styleFunction);
```

## 完整使用示例

### 示例1：加载和移除供水管线图层

```vue
<template>
  <div>
    <MapView ref="mapRef" />
    <div class="controls">
      <button @click="loadPipelineLine">加载供水管线</button>
      <button @click="removePipelineLine">移除供水管线</button>
    </div>
  </div>
</template>

<script setup>
import { ref } from 'vue';
import MapView from '@/components/map-view/index.vue';

const mapRef = ref();

// 供水管线MVT服务地址
const pipelineLineUrl = 'https://gis.lshywater.cn/api/analyse/gs/ln/mvt/{z}/{x}/{y}.mvt';
const pipelineLineLayerId = 'pipeline-line-layer';

async function loadPipelineLine() {
  if (!mapRef.value) return;
  
  try {
    await mapRef.value.loadMvtLayer(
      pipelineLineUrl,
      pipelineLineLayerId
    );
    console.log('供水管线图层加载成功');
    // 注意：样式需要由调用侧通过其他方式设置
  } catch (error) {
    console.error('加载失败:', error);
  }
}

async function removePipelineLine() {
  if (!mapRef.value) return;
  
  try {
    await mapRef.value.removeMvtLayer(pipelineLineLayerId);
    console.log('供水管线图层移除成功');
  } catch (error) {
    console.error('移除失败:', error);
  }
}
</script>
```

### 示例2：同时加载管点和管线图层

```vue
<script setup>
import { ref } from 'vue';
import MapView from '@/components/map-view/index.vue';

const mapRef = ref();

const pipelineLineUrl = 'https://gis.lshywater.cn/api/analyse/gs/ln/mvt/{z}/{x}/{y}.mvt';
const pipelinePointUrl = 'https://gis.lshywater.cn/api/analyse/gs/pt/mvt/{z}/{x}/{y}.mvt';

async function loadAllLayers() {
  if (!mapRef.value) return;
  
  try {
    // 加载管线图层
    await mapRef.value.loadMvtLayer(
      pipelineLineUrl,
      'pipeline-line-layer'
    );
    
    // 加载管点图层
    await mapRef.value.loadMvtLayer(
      pipelinePointUrl,
      'pipeline-point-layer'
    );
    
    console.log('所有图层加载成功');
    // 注意：样式需要由调用侧通过其他方式设置
  } catch (error) {
    console.error('加载失败:', error);
  }
}

async function removeAllLayers() {
  if (!mapRef.value) return;
  
  try {
    await mapRef.value.removeMvtLayer('pipeline-line-layer');
    await mapRef.value.removeMvtLayer('pipeline-point-layer');
    console.log('所有图层移除成功');
  } catch (error) {
    console.error('移除失败:', error);
  }
}
</script>
```

### 示例3：条件加载（避免重复加载）

```vue
<script setup>
import { ref } from 'vue';
import MapView from '@/components/map-view/index.vue';

const mapRef = ref();
const isLayerLoaded = ref(false);

const layerUrl = 'https://example.com/tiles/{z}/{x}/{y}.mvt';
const layerId = 'my-custom-layer';

async function toggleLayer() {
  if (!mapRef.value) return;
  
  try {
    if (isLayerLoaded.value) {
      // 移除图层
      await mapRef.value.removeMvtLayer(layerId);
      isLayerLoaded.value = false;
      console.log('图层已移除');
    } else {
      // 加载图层
      await mapRef.value.loadMvtLayer(layerUrl, layerId);
      isLayerLoaded.value = true;
      console.log('图层已加载');
      // 注意：样式需要由调用侧通过其他方式设置
    }
  } catch (error) {
    console.error('操作失败:', error);
  }
}
</script>
```

## URL格式要求

MVT图层URL必须支持瓦片参数替换，格式如下：

```
https://example.com/tiles/{z}/{x}/{y}.mvt
```

其中：
- `{z}`：缩放级别（zoom level）
- `{x}`：瓦片X坐标
- `{y}`：瓦片Y坐标

### 示例URL

```javascript
// 供水管线图层
'https://gis.lshywater.cn/api/analyse/gs/ln/mvt/{z}/{x}/{y}.mvt'

// 供水管点图层
'https://gis.lshywater.cn/api/analyse/gs/pt/mvt/{z}/{x}/{y}.mvt'
```

## 注意事项

### 1. 图层ID唯一性

- 每个图层的`layerId`必须是唯一的
- 如果使用相同的`layerId`加载多个图层，后加载的会覆盖先加载的
- 建议使用有意义的命名，如：`"pipeline-line-layer"`、`"pipeline-point-layer"`

### 2. 2D/3D模式支持

- ✅ **2D模式**：完全支持，可以正常加载和移除图层
- 🚧 **3D模式**：目前为占位实现，调用时会输出警告信息，实际功能正在开发中

### 3. 错误处理

建议始终使用`try-catch`处理可能的错误：

```javascript
try {
  await mapRef.value.loadMvtLayer(url, id, type);
} catch (error) {
  console.error('加载失败:', error);
  // 可以在这里显示用户友好的错误提示
}
```

### 4. 地图初始化

确保在地图完全初始化后再调用图层加载方法。如果地图未初始化，方法会自动加入队列，待地图就绪后执行。

### 5. 性能考虑

- MVT图层使用矢量瓦片格式，性能优于传统栅格瓦片
- 大量图层同时加载可能影响性能，建议按需加载
- 不需要的图层应及时移除，释放资源

## 功能优势

1. **灵活性**：可以加载任意MVT服务，不限于预设的图层
2. **控制权**：调用侧完全控制图层的加载和移除时机
3. **可扩展性**：可以同时加载多个不同的MVT图层
4. **解耦**：地图组件仅负责加载和渲染，样式和状态由调用侧控制

## 常见问题

### Q1: 如何知道图层是否已加载？

A: 可以通过`layerId`来判断。如果使用相同的`layerId`再次调用`loadMvtLayer`，系统会自动检测并跳过重复加载。

### Q2: 可以加载多个不同的图层吗？

A: 可以，只要使用不同的`layerId`即可。例如：

```javascript
await mapRef.value.loadMvtLayer(url1, 'layer-1');
await mapRef.value.loadMvtLayer(url2, 'layer-2');
await mapRef.value.loadMvtLayer(url3, 'layer-3');
```

### Q3: 移除不存在的图层会报错吗？

A: 不会，系统会输出警告信息但不会抛出错误：

```
图层 pipeline-line-layer 不存在，无需移除
```

### Q4: 3D模式什么时候支持？

A: 3D模式下的MVT图层加载功能正在开发中，目前为占位实现。调用时会输出警告信息，但不会影响2D模式的使用。

### Q5: 如何设置图层样式？

A: 组件不设置默认样式，样式完全由调用侧控制。您可以通过以下方式设置样式：
1. 通过OpenLayers API获取图层并设置样式
2. 通过MVT服务的样式配置（如果服务支持）
3. 使用OpenLayers的样式函数实现动态样式

具体示例请参考文档中的"样式设置说明"部分。

## 更新日志

### v1.0.0 (2024-01-XX)

- ✨ 新增MVT图层加载功能
- ✨ 支持2D模式下的MVT图层加载
- 🎨 样式由调用侧完全控制，组件仅负责加载和渲染
- 📝 新增完整的使用文档

## 相关文档

- [点位操作功能使用文档](./点位操作功能使用文档.md)
- [底图切换功能使用文档](./底图切换功能使用文档.md)
- [测量工具功能使用文档](./测量工具功能使用文档.md)

