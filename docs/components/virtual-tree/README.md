# VirtualTree 虚拟树组件

## 概述

VirtualTree 是一个高性能的虚拟滚动树组件，采用虚拟滚动技术，只渲染可视区域内的节点，支持百万级数据的高效展示。组件支持展开/折叠、懒加载、智能展开全部等功能，适用于需要展示大量树形数据的场景。

### 主要特性

- ✅ **虚拟滚动** - 只渲染可视区域内的节点，支持百万级数据
- ✅ **展开/折叠** - 点击节点前的图标展开或折叠子节点
- ✅ **懒加载** - 支持动态加载子节点，减少初始加载时间
- ✅ **层级缩进** - 不同层级的节点有不同的缩进显示
- ✅ **性能优化** - 使用缓存机制和 GPU 加速的 transform 定位
- ✅ **智能展开全部** - 先展开第一屏可见节点，滚动时动态展开后续节点

## 基础用法

最简单的用法，传入树形数据即可。

```vue
<template>
  <VirtualTree :data="treeData" />
</template>

<script setup lang="ts">
import { ref } from 'vue';
import VirtualTree from '@/components/VirtualTree.vue';

interface TreeNode {
  id: string | number;
  label: string;
  children?: TreeNode[];
}

const treeData = ref<TreeNode[]>([
  {
    id: 1,
    label: '一级节点 1',
    children: [
      { id: 11, label: '二级节点 1-1' },
      { id: 12, label: '二级节点 1-2' },
    ],
  },
  {
    id: 2,
    label: '一级节点 2',
    children: [
      { id: 21, label: '二级节点 2-1' },
      { id: 22, label: '二级节点 2-2' },
    ],
  },
]);
</script>
```

## Attributes（属性）

| 参数 | 说明 | 类型 | 可选值 | 默认值 |
|------|------|------|--------|--------|
| data | 树形数据，必填 | TreeNode[] | — | — |
| itemHeight | 每个节点的高度（像素） | Number | — | 32 |
| containerHeight | 容器高度（像素） | Number | — | 400 |
| indent | 每级缩进的像素数 | Number | — | 20 |
| expandAll | 是否启用智能展开全部 | Boolean | true/false | false |
| getChildren | 懒加载子节点生成器函数 | Function | (node: TreeNode) => TreeNode[] | — |

### data 数据结构

```typescript
interface TreeNode {
  id: string | number;        // 节点唯一标识，必填
  label: string;              // 节点显示文本，必填
  children?: TreeNode[];     // 子节点数组，可选
  hasChildren?: boolean;     // 是否有子节点（用于懒加载），可选
  [key: string]: any;        // 其他自定义属性
}
```

### getChildren 函数说明

当节点设置了 `hasChildren: true` 但 `children` 为空时，组件会在展开该节点时调用 `getChildren` 函数来动态加载子节点。

```typescript
/**
 * 懒加载子节点生成器
 * @param node 当前节点
 * @returns 子节点数组
 */
function getChildren(node: TreeNode): TreeNode[] {
  // 根据节点ID动态返回子节点
  return fetchChildrenByNodeId(node.id);
}
```

## Events（事件）

VirtualTree 组件当前不对外暴露事件。如需监听节点点击等操作，可以通过在节点数据中添加自定义属性，并在模板中处理。

## Methods（方法）

VirtualTree 组件当前不对外暴露方法。所有操作通过 Props 控制。

## Slots（插槽）

VirtualTree 组件当前不提供插槽。

## 高级用法

### 懒加载示例

当数据量很大时，可以使用懒加载功能，只在展开节点时才加载子节点数据。

```vue
<template>
  <VirtualTree
    :data="treeData"
    :get-children="getChildren"
  />
</template>

<script setup lang="ts">
import { ref } from 'vue';
import VirtualTree from '@/components/VirtualTree.vue';

const treeData = ref([
  {
    id: 1,
    label: '根节点',
    hasChildren: true,  // 标记有子节点，但 children 为空
  },
]);

/**
 * 懒加载子节点
 * @param node 当前节点
 * @returns 子节点数组
 */
function getChildren(node: any) {
  // 模拟异步加载
  return new Promise((resolve) => {
    setTimeout(() => {
      resolve([
        { id: `${node.id}-1`, label: `子节点 ${node.id}-1` },
        { id: `${node.id}-2`, label: `子节点 ${node.id}-2`, hasChildren: true },
      ]);
    }, 500);
  }).then((children) => children as any[]);
}
</script>
```

### 智能展开全部

启用 `expandAll` 后，组件会智能地先展开第一屏可见的节点，然后在滚动时动态展开后续节点，避免一次性展开所有节点导致的性能问题。

```vue
<template>
  <VirtualTree
    :data="treeData"
    :expand-all="true"
    container-height="600"
  />
</template>

<script setup lang="ts">
import VirtualTree from '@/components/VirtualTree.vue';

// 大数据量示例
const treeData = ref([
  // ... 大量数据
]);
</script>
```

### 自定义节点高度

根据实际需求调整节点高度，以适应不同的显示场景。

```vue
<template>
  <VirtualTree
    :data="treeData"
    :item-height="48"
    :container-height="600"
  />
</template>
```

### 自定义缩进

调整每级节点的缩进距离，以适应不同的视觉需求。

```vue
<template>
  <VirtualTree
    :data="treeData"
    :indent="30"
  />
</template>
```

## 性能优化建议

1. **大数据量处理**：对于超过 10 万条数据，建议使用懒加载功能，避免一次性加载所有数据。

2. **智能展开**：使用 `expandAll` 时，组件会自动优化展开策略，先展开可见区域，滚动时再展开后续节点。

3. **节点高度**：尽量保持所有节点高度一致，避免动态高度导致的性能问题。

4. **数据更新**：当数据发生变化时，组件会自动重新计算和渲染，无需手动刷新。

## 常见问题

### Q: 如何处理百万级数据？

A: 使用懒加载功能，只在展开节点时加载子节点。同时启用 `expandAll` 使用智能展开策略，避免一次性展开所有节点。

### Q: 节点高度可以动态变化吗？

A: 当前版本要求所有节点高度一致。动态高度会导致虚拟滚动计算错误，建议保持固定高度。

### Q: 如何监听节点点击事件？

A: 当前版本不提供节点点击事件。如需实现，可以在节点数据中添加点击处理函数，或通过自定义渲染实现。

### Q: 懒加载函数可以返回 Promise 吗？

A: 当前版本 `getChildren` 函数需要同步返回子节点数组。如需异步加载，请在调用组件前完成数据加载。

### Q: 如何实现节点选中状态？

A: 可以在节点数据中添加 `selected` 属性，并通过样式控制显示选中效果。组件本身不提供选中功能。

