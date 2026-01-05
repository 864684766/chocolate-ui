<script setup lang="ts">
import { ref, watch } from "vue";
import VirtualTree from "@/components/VirtualTree.vue";

interface TreeNode {
  id: string | number;
  label: string;
  children?: TreeNode[];
  hasChildren?: boolean;
}

const DATA_CATEGORIES = {
  vegetables: {
    name: "蔬菜类",
    roots: ["胡萝卜", "白萝卜", "红萝卜", "青萝卜", "紫萝卜"],
    leaves: ["白菜", "菠菜", "生菜", "韭菜", "芹菜", "香菜", "茼蒿", "油麦菜"],
    fruits: [
      "西红柿",
      "茄子",
      "黄瓜",
      "南瓜",
      "冬瓜",
      "苦瓜",
      "丝瓜",
      "西葫芦",
    ],
    beans: ["豆角", "豌豆", "毛豆", "扁豆", "四季豆", "豇豆"],
    mushrooms: ["香菇", "平菇", "金针菇", "杏鲍菇", "木耳", "银耳"],
  },
  daily: {
    name: "日用品类",
    cleaning: [
      "洗洁精",
      "洗衣液",
      "洗衣粉",
      "肥皂",
      "香皂",
      "牙膏",
      "牙刷",
      "毛巾",
    ],
    kitchen: ["锅具", "餐具", "刀具", "砧板", "保鲜盒", "垃圾袋", "保鲜膜"],
    bathroom: ["洗发水", "沐浴露", "护发素", "洗面奶", "护肤品", "卫生纸"],
    bedroom: ["床单", "被套", "枕头", "被子", "蚊帐", "台灯", "闹钟"],
  },
  pets: {
    name: "宠物类",
    dogs: [
      "金毛",
      "拉布拉多",
      "哈士奇",
      "泰迪",
      "比熊",
      "萨摩耶",
      "边牧",
      "德牧",
    ],
    cats: [
      "英短",
      "美短",
      "波斯猫",
      "暹罗猫",
      "布偶猫",
      "加菲猫",
      "橘猫",
      "黑猫",
    ],
    birds: ["鹦鹉", "画眉", "百灵鸟", "金丝雀", "鸽子", "喜鹊", "麻雀"],
    fish: ["金鱼", "热带鱼", "锦鲤", "孔雀鱼", "神仙鱼", "龙鱼", "地图鱼"],
    others: ["仓鼠", "兔子", "荷兰猪", "龙猫", "刺猬", "乌龟", "蜥蜴"],
  },
  electronics: {
    name: "电子产品类",
    phones: [
      "iPhone",
      "Samsung",
      "Huawei",
      "Xiaomi",
      "OPPO",
      "vivo",
      "OnePlus",
    ],
    computers: ["MacBook", "ThinkPad", "Dell", "HP", "Lenovo", "ASUS", "Acer"],
    tablets: ["iPad", "Samsung Tab", "Huawei MatePad", "Xiaomi Pad", "Kindle"],
    accessories: [
      "耳机",
      "充电器",
      "数据线",
      "保护壳",
      "屏幕膜",
      "键盘",
      "鼠标",
    ],
  },
  books: {
    name: "图书类",
    fiction: ["小说", "散文", "诗歌", "戏剧", "童话", "科幻", "悬疑", "言情"],
    nonFiction: [
      "历史",
      "哲学",
      "科学",
      "技术",
      "经济",
      "政治",
      "文化",
      "艺术",
    ],
    education: ["教材", "参考书", "工具书", "词典", "百科全书", "习题集"],
    children: ["绘本", "故事书", "科普书", "手工书", "游戏书", "认知书"],
  },
};

const currentCategory = ref("vegetables");

function generateTreeData(): TreeNode[] {
  const data: TreeNode[] = [];
  const category =
    DATA_CATEGORIES[currentCategory.value as keyof typeof DATA_CATEGORIES];

  if (!category) return data;

  const subCategories = Object.entries(category).filter(
    ([key]) => key !== "name"
  );

  subCategories.forEach(([subKey, items], rootIndex) => {
    const rootNode: TreeNode = {
      id: `${currentCategory.value}-${subKey}-${rootIndex}-${Date.now()}`,
      label: `${category.name}-${subKey}`,
      children: [],
    };

    const itemArray = Array.isArray(items) ? items : [];

    itemArray.forEach((item, childIndex) => {
      const childNode: TreeNode = {
        id: `${
          currentCategory.value
        }-${subKey}-${rootIndex}-${childIndex}-${Math.random()
          .toString(36)
          .substring(2, 5)}`,
        label: `${item} (${Math.random().toString(36).substring(2, 5)})`,
        children: [],
      };

      if (childIndex < Math.floor(itemArray.length / 2)) {
        for (let k = 1; k <= 5; k += 1) {
          const grandChildNode: TreeNode = {
            id: `${
              currentCategory.value
            }-${subKey}-${rootIndex}-${childIndex}-${k}-${Math.random()
              .toString(36)
              .substring(2, 5)}`,
            label: `${item}-详情${k} (${Math.random()
              .toString(36)
              .substring(2, 5)})`,
          };
          childNode.children!.push(grandChildNode);
        }
      }

      rootNode.children!.push(childNode);
    });

    data.push(rootNode);
  });

  return data;
}

const treeData = ref<TreeNode[]>(generateTreeData());
const useHuge = ref(false);

const ROOT_COUNT = 1000;
const CHILD_PER_ROOT = 100;
const GRAND_PER_CHILD = 100;

const potentialTotalNodes = ref(
  ROOT_COUNT +
    ROOT_COUNT * CHILD_PER_ROOT +
    ROOT_COUNT * CHILD_PER_ROOT * GRAND_PER_CHILD
);

function generateHugeVirtualData(): TreeNode[] {
  const data: TreeNode[] = [];
  const timestamp = Date.now();

  for (let i = 1; i <= ROOT_COUNT; i += 1) {
    const randomSuffix = Math.random().toString(36).substring(2, 5);
    data.push({
      id: `R-${i}-${timestamp}-${randomSuffix}`,
      label: `根 ${i} (${randomSuffix})`,
      hasChildren: true,
    });
  }

  return data;
}

function getChildren(node: TreeNode): TreeNode[] {
  const id = String(node.id);

  if (/^R-\d+-\d+-[a-z0-9]+$/.test(id)) {
    const [, rootIdx, timestamp, randomSuffix] = id.split("-");
    const children: TreeNode[] = [];
    for (let j = 1; j <= CHILD_PER_ROOT; j += 1) {
      children.push({
        id: `R-${rootIdx}-C-${j}-${timestamp}-${randomSuffix}`,
        label: `子 ${rootIdx}-${j} (${randomSuffix})`,
        hasChildren: true,
      });
    }
    return children;
  }

  if (/^R-\d+-C-\d+-\d+-[a-z0-9]+$/.test(id)) {
    const [, r, , c, timestamp, randomSuffix] = id.split("-");
    const grandchildren: TreeNode[] = [];
    for (let k = 1; k <= GRAND_PER_CHILD; k += 1) {
      grandchildren.push({
        id: `R-${r}-C-${c}-G-${k}-${timestamp}-${randomSuffix}`,
        label: `孙 ${r}-${c}-${k} (${randomSuffix})`,
      });
    }
    return grandchildren;
  }

  const category =
    DATA_CATEGORIES[currentCategory.value as keyof typeof DATA_CATEGORIES];
  if (!category) return [];

  if (
    new RegExp(`^${currentCategory.value}-\\w+-\\d+(-[a-z0-9]+)?$`).test(id)
  ) {
    const parts = id.split("-");
    const subKey = parts[1];
    const rootIndex = parts[2];
    const randomSuffix = parts[3]?.match(/^[a-z0-9]+$/) ? parts[3] : "";

    const subCategoryData = category[subKey as keyof typeof category];
    if (Array.isArray(subCategoryData)) {
      const shuffledItems = [...subCategoryData].sort(
        () => Math.random() - 0.5
      );

      return shuffledItems.map((item, index) => ({
        id: `${currentCategory.value}-${subKey}-${rootIndex}-${index}${
          randomSuffix ? `-${randomSuffix}` : ""
        }`,
        label: `${item}${randomSuffix ? ` (${randomSuffix})` : ""}`,
        hasChildren: index < Math.floor(shuffledItems.length / 2),
      }));
    }
  }

  if (
    new RegExp(`^${currentCategory.value}-\\w+-\\d+-\\d+(-[a-z0-9]+)?$`).test(
      id
    )
  ) {
    const parts = id.split("-");
    const subKey = parts[1];
    const rootIndex = parts[2];
    const childIndex = parts[3];
    const randomSuffix = parts[4]?.match(/^[a-z0-9]+$/) ? parts[4] : "";

    const subCategoryData = category[subKey as keyof typeof category];
    if (
      Array.isArray(subCategoryData) &&
      subCategoryData[parseInt(childIndex, 10)]
    ) {
      const parentItem = subCategoryData[parseInt(childIndex, 10)];
      const grandchildren: TreeNode[] = [];

      for (let k = 1; k <= 5; k += 1) {
        grandchildren.push({
          id: `${
            currentCategory.value
          }-${subKey}-${rootIndex}-${childIndex}-${k}${
            randomSuffix ? `-${randomSuffix}` : ""
          }`,
          label: `${parentItem}-详情${k}${
            randomSuffix ? ` (${randomSuffix})` : ""
          }`,
        });
      }
      return grandchildren;
    }
  }

  return [];
}

const expandAll = ref(false);
const itemHeight = ref(32);
const containerHeight = ref(400);

function regenerateData() {
  if (useHuge.value) {
    treeData.value = generateHugeVirtualData();
  } else {
    treeData.value = generateTreeDataWithVariation();
  }
}

function generateTreeDataWithVariation(): TreeNode[] {
  const data: TreeNode[] = [];
  const category =
    DATA_CATEGORIES[currentCategory.value as keyof typeof DATA_CATEGORIES];

  if (!category) return data;

  const subCategories = Object.entries(category).filter(
    ([key]) => key !== "name"
  );

  const shuffledSubCategories = [...subCategories].sort(
    () => Math.random() - 0.5
  );

  shuffledSubCategories.forEach(([subKey, items], rootIndex) => {
    const rootNode: TreeNode = {
      id: `${currentCategory.value}-${subKey}-${rootIndex}-${Date.now()}`,
      label: `${category.name}-${subKey}`,
      children: [],
    };

    const itemArray = Array.isArray(items) ? items : [];
    const shuffledItems = [...itemArray].sort(() => Math.random() - 0.5);

    shuffledItems.forEach((item, childIndex) => {
      const randomSuffix = Math.random().toString(36).substring(2, 5);
      const childNode: TreeNode = {
        id: `${currentCategory.value}-${subKey}-${rootIndex}-${childIndex}-${randomSuffix}`,
        label: `${item} (${randomSuffix})`,
        children: [],
      };

      if (childIndex < Math.floor(shuffledItems.length / 2)) {
        for (let k = 1; k <= 5; k += 1) {
          const grandChildNode: TreeNode = {
            id: `${currentCategory.value}-${subKey}-${rootIndex}-${childIndex}-${k}-${randomSuffix}`,
            label: `${item}-详情${k} (${randomSuffix})`,
          };
          childNode.children!.push(grandChildNode);
        }
      }

      rootNode.children!.push(childNode);
    });

    data.push(rootNode);
  });

  return data;
}

function switchCategory(category: string) {
  currentCategory.value = category;
  regenerateData();
}

function countTotalNodes(nodes: TreeNode[]): number {
  let count = 0;
  nodes.forEach((node) => {
    count += 1;
    if (node.children) {
      count += countTotalNodes(node.children);
    }
  });
  return count;
}

const totalNodes = ref(countTotalNodes(treeData.value));

watch(useHuge, () => {
  regenerateData();
});

watch(
  treeData,
  (val) => {
    if (!useHuge.value) {
      totalNodes.value = countTotalNodes(val);
    }
  },
  { deep: true }
);
</script>

<template>
  <div class="tree-demo-page">
    <header class="demo-header">
      <h1>虚拟树组件演示</h1>
      <p class="demo-desc">
        通过控制项模拟不同数据规模，验证虚拟滚动树组件的性能与交互。
      </p>
    </header>

    <section class="control-panel">
      <h2>控制选项</h2>

      <div class="control-group">
        <label>数据类别：</label>
        <select
          v-model="currentCategory"
          @change="switchCategory(currentCategory)"
        >
          <option value="vegetables">蔬菜类</option>
          <option value="daily">日用品类</option>
          <option value="pets">宠物类</option>
          <option value="electronics">电子产品类</option>
          <option value="books">图书类</option>
        </select>
      </div>

      <div class="control-group">
        <label>
          <input type="checkbox" v-model="useHuge" />
          使用千万级（懒加载）数据
        </label>
      </div>

      <div class="control-group">
        <label>
          <input type="checkbox" v-model="expandAll" />
          智能展开全部（先展开第一屏，滚动时动态展开）
        </label>
      </div>

      <div class="control-group">
        <label>
          节点高度：
          <input
            type="number"
            v-model.number="itemHeight"
            min="20"
            max="60"
            step="4"
          />
          px
        </label>
      </div>

      <div class="control-group">
        <label>
          容器高度：
          <input
            type="number"
            v-model.number="containerHeight"
            min="200"
            max="800"
            step="50"
          />
          px
        </label>
      </div>

      <div class="control-group">
        <button class="regenerate-btn" @click="regenerateData">
          🔄 重新生成数据（随机打乱顺序）
        </button>
        <p class="btn-hint">
          💡
          点击后会随机打乱当前类别的数据顺序，并添加随机后缀，让每次生成的数据都有变化
          <br />
          <span>（千万级数据也会添加随机后缀，每次重新生成都能看到变化）</span>
        </p>
      </div>
    </section>

    <section class="stats-panel">
      <h2>数据统计</h2>
      <p>
        <strong>当前类别：</strong>
        {{
          DATA_CATEGORIES[currentCategory as keyof typeof DATA_CATEGORIES]
            ?.name || "未知类别"
        }}
      </p>
      <p v-if="!useHuge">
        <strong>总节点数：</strong> {{ totalNodes.toLocaleString() }}
      </p>
      <p v-else>
        <strong>潜在总节点数(3层)：</strong>
        {{ potentialTotalNodes.toLocaleString() }}
        <span>
          （按 ROOT={{ ROOT_COUNT }}, CHILD={{ CHILD_PER_ROOT }}, GRAND={{
            GRAND_PER_CHILD
          }}
          估算）
        </span>
      </p>
      <p>
        <strong>性能说明：</strong>
        虚拟滚动技术确保即使有数万个节点，也只渲染可视区域内的节点，保持流畅。
      </p>
    </section>

    <section class="tree-demo">
      <h2>虚拟树演示</h2>
      <VirtualTree
        :data="treeData"
        :item-height="itemHeight"
        :container-height="containerHeight"
        :expand-all="expandAll"
        :get-children="getChildren"
        :key="`${expandAll}-${itemHeight}-${containerHeight}`"
      />
    </section>

    <section class="usage-guide">
      <h2>使用说明</h2>
      <ul>
        <li>虚拟滚动：只渲染可视区域内的节点，支持海量数据。</li>
        <li>展开折叠：点击 ▶ 或 ▼ 图标来展开或折叠节点。</li>
        <li>层级缩进：不同层级的节点会有不同的缩进显示。</li>
        <li>性能优化：使用 transform 加速定位，提升滚动性能。</li>
        <li>响应式：支持动态调整节点高度和容器高度。</li>
      </ul>
    </section>
  </div>
</template>

<style scoped>
.tree-demo-page {
  padding: 24px;
  display: flex;
  flex-direction: column;
  gap: 20px;
}

.demo-header {
  border-bottom: 1px solid #e5e6eb;
  padding-bottom: 12px;
}

.demo-desc {
  color: #4e5969;
  font-size: 14px;
  margin: 8px 0 0;
}

.control-panel,
.stats-panel,
.tree-demo,
.usage-guide {
  background: #ffffff;
  border: 1px solid #e5e6eb;
  border-radius: 8px;
  padding: 16px;
}

.control-panel h2,
.stats-panel h2,
.tree-demo h2,
.usage-guide h2 {
  margin: 0 0 12px;
  font-size: 16px;
  color: #1d2129;
}

.control-group {
  margin-bottom: 12px;
  font-size: 14px;
  color: #1f2329;
  display: flex;
  align-items: center;
  gap: 8px;
}

.control-group:last-child {
  margin-bottom: 0;
  flex-direction: column;
  align-items: flex-start;
}

.control-group select,
.control-group input[type="number"] {
  border: 1px solid #c9cdd4;
  border-radius: 6px;
  padding: 6px 10px;
  font-size: 14px;
  color: #1d2129;
}

.control-group label {
  display: flex;
  align-items: center;
  gap: 8px;
  cursor: pointer;
}

.regenerate-btn {
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  color: #ffffff;
  border: none;
  padding: 10px 16px;
  border-radius: 6px;
  font-size: 14px;
  cursor: pointer;
  transition: all 0.3s;
}

.regenerate-btn:hover {
  transform: translateY(-1px);
  box-shadow: 0 4px 12px rgba(118, 75, 162, 0.3);
}

.btn-hint {
  margin: 8px 0 0;
  font-size: 12px;
  color: #6b7785;
  line-height: 1.5;
}

.btn-hint span {
  color: #86909c;
  font-size: 11px;
}

.stats-panel p {
  margin: 6px 0;
  font-size: 14px;
  color: #1f2329;
}

.usage-guide ul {
  margin: 0;
  padding-left: 18px;
  color: #4e5969;
  line-height: 1.6;
  font-size: 14px;
}
</style>
