<script setup lang="ts">
import {
  ref,
  computed,
  onMounted,
  onUnmounted,
  nextTick,
  watch,
  markRaw,
} from "vue";

// 定义树节点接口
interface TreeNode {
  id: string | number;
  label: string;
  children?: TreeNode[];
  hasChildren?: boolean;
  [key: string]: any;
}

// 扁平化后的节点接口
interface FlatNode extends TreeNode {
  level: number; // 层级深度
  expanded: boolean; // 是否展开
  visible: boolean; // 是否可见
  parentId?: string | number; // 父节点ID
}

// 组件属性
const props = defineProps<{
  data: TreeNode[]; // 树形数据
  itemHeight?: number; // 每个节点的高度
  containerHeight?: number; // 容器高度
  indent?: number; // 缩进像素
  expandAll?: boolean; // 是否默认展开所有节点
  getChildren?: (node: TreeNode) => TreeNode[]; // 懒加载子节点生成器
}>();

// 默认值
const ITEM_HEIGHT = props.itemHeight || 32;
const CONTAINER_HEIGHT = props.containerHeight || 400;
const INDENT = props.indent || 20;

// 响应式数据
const containerRef = ref<HTMLElement>();
const scrollTop = ref(0);
const flatData = ref<FlatNode[]>([]);
// 缓存 idToNodeMap，避免重复构建
const cachedIdToNodeMap = ref<Map<string | number, TreeNode>>(new Map());
// 智能展开全部相关状态
const isSmartExpanding = ref(false);
const expandedNodes = ref<Set<string | number>>(new Set());
const lastExpandedIndex = ref(-1); // 记录最后展开的节点索引

/**
 * 步骤1: 数据结构转化（TreeToList）
 * 递归遍历树节点，转化为线性数组并记录层级、展开状态、父子关系
 */
function flattenTree(
  nodes: TreeNode[],
  level = 0,
  parentId?: string | number,
  result: FlatNode[] = [],
  idToNodeMap?: Map<string | number, TreeNode>
): FlatNode[] {
  nodes.forEach((node) => {
    // 从当前 flatData 中查找该节点的展开状态
    const existingNode = flatData.value.find((n) => n.id === node.id);
    let isExpanded = existingNode ? existingNode.expanded : false;

    // 智能展开全部模式：检查是否在展开列表中
    if (props.expandAll && expandedNodes.value.has(node.id)) {
      isExpanded = true;
    }

    const flatNode: FlatNode = {
      ...node,
      level,
      expanded: isExpanded, // 保持之前的展开状态
      visible: true, // 根节点默认可见
      parentId,
    };

    result.push(flatNode);

    // 如果有子节点且当前节点展开，递归处理子节点
    if (node.children && node.children.length > 0 && flatNode.expanded) {
      flattenTree(node.children, level + 1, node.id, result, idToNodeMap);
    }
  });

  return result;
}

/**
 * 更新节点可见性
 * 当父节点折叠时，所有子孙节点都应该隐藏
 */
function updateVisibility() {
  const ancestorExpandedStack: boolean[] = [];
  for (let i = 0; i < flatData.value.length; i++) {
    const node = flatData.value[i];
    if (node.level === 0) {
      node.visible = true;
      ancestorExpandedStack.length = 1;
      ancestorExpandedStack[0] = !!node.expanded;
    } else {
      // 父层是否保持“可见且展开”链路
      const parentExpanded = ancestorExpandedStack[node.level - 1] ?? true;
      node.visible = parentExpanded;
      // 当前层的展开链：只有当父层展开且当前也展开，才算继续为 true
      ancestorExpandedStack.length = node.level + 1;
      ancestorExpandedStack[node.level] = parentExpanded && !!node.expanded;
    }
  }
}

/**
 * 步骤2: 监听滚动事件
 * 通过容器scrollTop动态计算当前可视区域索引
 */
function handleScroll() {
  if (!containerRef.value) return;
  scrollTop.value = containerRef.value.scrollTop;

  // 智能展开全部模式：检查预加载区域
  if (isSmartExpanding.value) {
    // 使用 requestAnimationFrame 避免频繁调用
    requestAnimationFrame(() => {
      checkAndExpandPreloadNodes();
    });
  }
}

/**
 * 步骤3: 动态渲染可视节点
 * 计算可视区域内的节点
 */
const visibleData = computed(() => {
  return flatData.value.filter((node) => node.visible);
});

const visibleNodes = computed(() => {
  const startIdx = Math.floor(scrollTop.value / ITEM_HEIGHT);
  const endIdx = Math.min(
    startIdx + Math.ceil(CONTAINER_HEIGHT / ITEM_HEIGHT) + 1,
    visibleData.value.length
  );

  return visibleData.value.slice(startIdx, endIdx).map((node, index) => ({
    ...node,
    index: startIdx + index,
  }));
});

/**
 * 切换节点展开/折叠状态
 */
function toggleExpand(node: FlatNode) {
  // 只有有子节点的才能展开/折叠
  if (!hasChildren(node)) return;

  // 注意：visibleNodes 中的 node 是拷贝，需在 flatData 中定位真实节点再更新
  const targetIndex = flatData.value.findIndex((n) => n.id === node.id);
  if (targetIndex === -1) return;
  const newExpandedState = !flatData.value[targetIndex].expanded;
  flatData.value[targetIndex].expanded = newExpandedState;

  // 若是展开操作，但当前节点暂无子节点且标记有子节点，并提供了生成器，则按需生成
  if (
    newExpandedState &&
    (!node.children || node.children.length === 0) &&
    hasChildren(node) &&
    typeof props.getChildren === "function"
  ) {
    const idToNodeMap = getIdToNodeMap();
    const original = idToNodeMap.get(node.id);
    if (original && (!original.children || original.children.length === 0)) {
      try {
        const generated = props.getChildren(original);
        original.children = Array.isArray(generated) ? markRaw(generated) : [];
        if (Array.isArray(generated)) {
          addNodesToMap(generated, idToNodeMap);
        }
      } catch (e) {
        // ignore
      }
    }
  }

  // 重新构建扁平数据（根据最新展开状态）
  const idToNodeMap = getIdToNodeMap();
  flatData.value = flattenTree(props.data, 0, undefined, [], idToNodeMap);

  // 重新计算可见性
  updateVisibility();

  // 如果是折叠操作，可能需要调整滚动位置
  nextTick(() => {
    if (!newExpandedState && containerRef.value) {
      const maxScrollTop = Math.max(0, totalHeight.value - CONTAINER_HEIGHT);
      if (scrollTop.value > maxScrollTop) {
        containerRef.value.scrollTop = maxScrollTop;
      }
    }
  });
}

/**
 * 步骤4: 占位元素模拟滚动条
 * 计算总高度 = 可见节点数 × 单节点高度
 */
const totalHeight = computed(() => {
  return visibleData.value.length * ITEM_HEIGHT;
});

/**
 * 计算可视区域的偏移量
 */
const offsetY = computed(() => {
  const startIdx = Math.floor(scrollTop.value / ITEM_HEIGHT);
  return startIdx * ITEM_HEIGHT;
});

/**
 * 判断节点是否有子节点
 */
function hasChildren(node: FlatNode): boolean {
  return !!((node.children && node.children.length > 0) || node.hasChildren);
}

/**
 * 初始化数据
 */
function initData() {
  const idToNodeMap = getIdToNodeMap();
  flatData.value = flattenTree(props.data, 0, undefined, [], idToNodeMap);
  updateVisibility();

  // 如果启用了智能展开全部，开始展开
  if (props.expandAll) {
    startSmartExpandAll();
  }
}

/**
 * 构建 id -> node 的索引，便于 O(1) 定位原始节点
 */
function buildIdToNodeMap(
  nodes: TreeNode[],
  map: Map<string | number, TreeNode> = new Map()
): Map<string | number, TreeNode> {
  for (const n of nodes) {
    map.set(n.id, n);
    if (n.children && n.children.length > 0) {
      buildIdToNodeMap(n.children, map);
    }
  }
  return map;
}

/**
 * 获取缓存的 idToNodeMap，如果缓存不存在则构建并缓存
 */
function getIdToNodeMap(): Map<string | number, TreeNode> {
  if (cachedIdToNodeMap.value.size === 0) {
    cachedIdToNodeMap.value = buildIdToNodeMap(props.data);
  }
  return cachedIdToNodeMap.value;
}

/**
 * 清除缓存，在数据变化时调用
 */
function clearIdToNodeMapCache() {
  cachedIdToNodeMap.value.clear();
}

function addNodesToMap(nodes: TreeNode[], map: Map<string | number, TreeNode>) {
  for (const n of nodes) {
    map.set(n.id, n);
    if (n.children && n.children.length > 0) {
      addNodesToMap(n.children, map);
    }
  }
}

/**
 * 智能展开全部：先展开第一屏可见节点，滚动时动态展开后续节点
 */
function startSmartExpandAll() {
  if (isSmartExpanding.value) return;

  isSmartExpanding.value = true;
  expandedNodes.value.clear();
  lastExpandedIndex.value = -1;

  // 先展开第一屏的节点
  expandFirstScreenNodes();
}

/**
 * 展开第一屏可见的节点
 */
function expandFirstScreenNodes() {
  const idToNodeMap = getIdToNodeMap();
  const visibleCount = Math.ceil(CONTAINER_HEIGHT / ITEM_HEIGHT) + 10; // 多展开10个作为缓冲

  // 使用递归展开策略：先展开根节点，然后递归展开子节点
  let expandedCount = 0;

  // 递归展开函数
  const expandNodeRecursively = (node: TreeNode, level: number): boolean => {
    if (expandedCount >= visibleCount) return false;

    // 标记为展开
    expandedNodes.value.add(node.id);
    expandedCount++;

    // 懒加载子节点
    if (
      (!node.children || node.children.length === 0) &&
      node.hasChildren &&
      typeof props.getChildren === "function"
    ) {
      try {
        const children = props.getChildren(node);
        node.children = Array.isArray(children) ? markRaw(children) : [];
        if (Array.isArray(children)) {
          addNodesToMap(children, idToNodeMap);
        }
      } catch (e) {
        // ignore
      }
    }

    // 如果有子节点，递归展开
    if (node.children && node.children.length > 0) {
      for (const child of node.children) {
        if (expandedCount >= visibleCount) break;
        expandNodeRecursively(child, level + 1);
      }
    }

    return true;
  };

  // 从根节点开始递归展开
  for (const root of props.data) {
    if (expandedCount >= visibleCount) break;
    expandNodeRecursively(root, 0);
  }

  // 重建视图
  rebuildFlatData();
}

/**
 * 检查并展开预加载区域的节点
 */
function checkAndExpandPreloadNodes() {
  if (!isSmartExpanding.value) return;

  const idToNodeMap = getIdToNodeMap();
  const currentVisibleNodes = visibleData.value;
  const preloadStart = Math.max(
    0,
    Math.floor(scrollTop.value / ITEM_HEIGHT) - 5
  ); // 预加载前5个
  const preloadEnd = Math.min(
    currentVisibleNodes.length,
    Math.ceil((scrollTop.value + CONTAINER_HEIGHT) / ITEM_HEIGHT) + 10 // 预加载后10个
  );

  let hasNewExpanded = false;

  // 递归展开函数
  const expandNodeRecursively = (
    node: TreeNode,
    level: number,
    maxDepth: number = 3
  ): boolean => {
    if (level >= maxDepth) return false; // 限制展开深度，避免无限递归

    // 检查是否已经展开
    if (expandedNodes.value.has(node.id)) return false;

    // 懒加载子节点
    if (
      (!node.children || node.children.length === 0) &&
      node.hasChildren &&
      typeof props.getChildren === "function"
    ) {
      try {
        const children = props.getChildren(node);
        node.children = Array.isArray(children) ? markRaw(children) : [];
        if (Array.isArray(children)) {
          addNodesToMap(children, idToNodeMap);
        }
      } catch (e) {
        // ignore
      }
    }

    // 如果有子节点，标记为展开并递归展开子节点
    if (node.children && node.children.length > 0) {
      expandedNodes.value.add(node.id);
      hasNewExpanded = true;

      // 递归展开子节点（限制深度）
      for (const child of node.children) {
        expandNodeRecursively(child, level + 1, maxDepth);
      }
    }

    return true;
  };

  // 检查预加载区域的节点
  for (let i = preloadStart; i < preloadEnd; i++) {
    const node = currentVisibleNodes[i];
    if (!node) continue;

    // 检查是否有子节点需要展开
    const originalNode = idToNodeMap.get(node.id);
    if (!originalNode) continue;

    // 递归展开节点
    expandNodeRecursively(originalNode, 0, 3); // 限制展开深度为3层
  }

  // 如果有新展开的节点，重建视图
  if (hasNewExpanded) {
    rebuildFlatData();
  }
}

/**
 * 重建扁平数据
 */
function rebuildFlatData() {
  const idToNodeMap = getIdToNodeMap();
  flatData.value = flattenTree(props.data, 0, undefined, [], idToNodeMap);
  updateVisibility();
}

// 生命周期
onMounted(() => {
  initData();
  if (containerRef.value) {
    containerRef.value.addEventListener("scroll", handleScroll, {
      passive: true,
    });
  }
});

onUnmounted(() => {
  if (containerRef.value) {
    containerRef.value.removeEventListener("scroll", handleScroll);
  }
});

// 监听数据变化
watch(
  () => props.data,
  () => {
    clearIdToNodeMapCache(); // 清除缓存
    initData();
  },
  { deep: true }
);

// 监听 expandAll 变化
watch(
  () => props.expandAll,
  (newValue) => {
    if (newValue) {
      // 开启智能展开全部
      startSmartExpandAll();
    } else {
      // 关闭智能展开全部
      isSmartExpanding.value = false;
      expandedNodes.value.clear();
      rebuildFlatData();
    }
  }
);
</script>

<template>
  <div class="virtual-tree">
    <!-- 虚拟滚动容器 -->
    <div
      ref="containerRef"
      class="virtual-tree-container"
      :style="{ height: CONTAINER_HEIGHT + 'px' }"
    >
      <!-- 占位元素，用于模拟滚动条 -->
      <div
        class="virtual-tree-placeholder"
        :style="{ height: totalHeight + 'px' }"
      ></div>

      <!-- 可视区域内的节点 -->
      <div
        class="virtual-tree-content"
        :style="{ transform: `translateY(${offsetY}px)` }"
      >
        <div
          v-for="node in visibleNodes"
          :key="node.id"
          class="virtual-tree-node"
          :style="{
            height: ITEM_HEIGHT + 'px',
            paddingLeft: node.level * INDENT + 'px',
          }"
        >
          <!-- 展开/折叠图标 -->
          <span
            class="tree-expand-icon"
            :class="{
              'has-children': hasChildren(node),
              expanded: node.expanded,
            }"
            @click="toggleExpand(node)"
          >
            <template v-if="hasChildren(node)">
              {{ node.expanded ? "▼" : "▶" }}
            </template>
            <template v-else>
              <span class="tree-leaf-icon">•</span>
            </template>
          </span>

          <!-- 节点内容 -->
          <span class="tree-node-label">{{ node.label }}</span>

          <!-- 调试信息（可选） -->
          <span class="tree-debug-info" v-if="false">
            (Level: {{ node.level }}, Index: {{ node.index }})
          </span>
        </div>
      </div>
    </div>

    <!-- 统计信息 -->
    <div class="virtual-tree-stats">
      <p>总节点数: {{ flatData.length }}</p>
      <p>可见节点数: {{ visibleData.length }}</p>
      <p>渲染节点数: {{ visibleNodes.length }}</p>
      <p>滚动位置: {{ Math.round(scrollTop) }}px</p>
      <p v-if="isSmartExpanding">
        智能展开状态: 已展开 {{ expandedNodes.size }} 个节点
      </p>
    </div>
  </div>
</template>

<style scoped>
.virtual-tree {
  border: 1px solid #ddd;
  border-radius: 4px;
  font-family: Arial, sans-serif;
}

.virtual-tree-container {
  position: relative;
  overflow: auto;
  border-bottom: 1px solid #eee;
}

.virtual-tree-placeholder {
  position: absolute;
  top: 0;
  left: 0;
  width: 1px;
  pointer-events: none;
}

.virtual-tree-content {
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
}

.virtual-tree-node {
  display: flex;
  align-items: center;
  border-bottom: 1px solid #f5f5f5;
  cursor: pointer;
  transition: background-color 0.2s;
}

.virtual-tree-node:hover {
  background-color: #f0f9ff;
}

.tree-expand-icon {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 16px;
  height: 16px;
  margin-right: 8px;
  cursor: pointer;
  user-select: none;
  font-size: 12px;
}

.tree-expand-icon.has-children {
  color: #666;
}

.tree-expand-icon.has-children:hover {
  color: #1890ff;
  background-color: #e6f7ff;
  border-radius: 2px;
}

.tree-leaf-icon {
  color: #ccc;
  font-size: 8px;
}

.tree-node-label {
  flex: 1;
  font-size: 14px;
  color: #333;
}

.tree-debug-info {
  font-size: 12px;
  color: #999;
  margin-left: 8px;
}

.virtual-tree-stats {
  padding: 12px;
  background-color: #f8f9fa;
  border-top: 1px solid #eee;
  font-size: 12px;
  color: #666;
}

.virtual-tree-stats p {
  margin: 4px 0;
}

/* 滚动条样式优化 */
.virtual-tree-container::-webkit-scrollbar {
  width: 8px;
}

.virtual-tree-container::-webkit-scrollbar-track {
  background: #f1f1f1;
  border-radius: 4px;
}

.virtual-tree-container::-webkit-scrollbar-thumb {
  background: #c1c1c1;
  border-radius: 4px;
}

.virtual-tree-container::-webkit-scrollbar-thumb:hover {
  background: #a8a8a8;
}
</style>
