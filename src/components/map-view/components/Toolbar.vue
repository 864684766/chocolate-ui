<template>
  <div class="toolbar">
    <!-- 主要工具按钮 -->
    <div class="toolbar-group">
      <!-- 飞行到指定位置 -->
      <Button
        type="outline"
        @click="handleFlyTo"
        :loading="isFlying"
        class="toolbar-btn"
        title="飞行到指定位置"
      >
        <template #icon>
          <IconFly />
        </template>
      </Button>

      <!-- 重置到默认位置 -->
      <Button
        v-if="props.showResetButton"
        type="outline"
        @click="handleResetToHome"
        :loading="isResetting"
        class="toolbar-btn"
        title="重置到默认位置"
      >
        <template #icon>
          <IconHome />
        </template>
      </Button>

      <!-- 全屏切换 -->
      <Button
        type="outline"
        @click="handleToggleFullscreen"
        class="toolbar-btn"
        :title="isFullscreen ? '退出全屏' : '进入全屏'"
      >
        <template #icon>
          <IconFullscreen v-if="!isFullscreen" />
          <IconExitFullscreen v-else />
        </template>
      </Button>
    </div>

    <!-- 测量工具组 -->
    <div class="toolbar-group">
      <div class="toolbar-label">测量工具</div>

      <Button
        :type="currentMeasurement === 'line' ? 'primary' : 'outline'"
        @click="handleMeasureLine"
        size="small"
        class="toolbar-btn"
        title="距离测量"
      >
        <template #icon>
          <IconRuler />
        </template>
      </Button>

      <Button
        :type="currentMeasurement === 'area' ? 'primary' : 'outline'"
        @click="handleMeasureArea"
        size="small"
        class="toolbar-btn"
        title="面积测量"
      >
        <template #icon>
          <IconArea />
        </template>
      </Button>

      <Button
        :type="currentMeasurement === 'circle' ? 'primary' : 'outline'"
        @click="handleMeasureCircle"
        size="small"
        class="toolbar-btn"
        title="圆形测量"
      >
        <template #icon>
          <IconCircle />
        </template>
      </Button>

      <Button
        v-if="currentMeasurement"
        type="text"
        @click="handleClearMeasure"
        size="small"
        class="toolbar-btn"
        title="清除测量"
      >
        <template #icon>
          <IconClear />
        </template>
      </Button>
    </div>

    <!-- 图层控制组 -->
    <div class="toolbar-group">
      <div class="toolbar-label">图层控制</div>

      <!-- 底图切换 -->
      <Popover content="底图类型" position="bottom">
        <Button
          type="outline"
          @click="handleBaseMapMenu"
          class="toolbar-btn"
          title="底图类型"
        >
          <template #icon>
            <IconMap />
          </template>
        </Button>
      </Popover>

      <!-- 标注图层 -->
      <Button
        :type="showLabels ? 'primary' : 'outline'"
        @click="handleToggleLabels"
        class="toolbar-btn"
        title="标注图层"
      >
        <template #icon>
          <IconLabel />
        </template>
      </Button>

      <!-- 管线图层 -->
      <Button
        :type="showPipelineLines ? 'primary' : 'outline'"
        @click="handleTogglePipelineLines"
        class="toolbar-btn"
        title="供水管线"
      >
        <template #icon>
          <IconPipeline />
        </template>
      </Button>

      <!-- 管点图层 -->
      <Button
        :type="showPipelinePoints ? 'primary' : 'outline'"
        @click="handleTogglePipelinePoints"
        class="toolbar-btn"
        title="供水管点"
      >
        <template #icon>
          <IconPoint />
        </template>
      </Button>
    </div>

    <!-- 3D专用工具组 -->
    <div v-if="enableThreeD" class="toolbar-group">
      <div class="toolbar-label">3D工具</div>

      <!-- 3D管网建模 -->
      <Button
        :type="showPipelineModel ? 'primary' : 'outline'"
        @click="handleTogglePipelineModel"
        class="toolbar-btn"
        title="3D管网建模"
      >
        <template #icon>
          <Icon3D />
        </template>
      </Button>

      <!-- 倾斜摄影 -->
      <Button
        :type="showTiltPhotography ? 'primary' : 'outline'"
        @click="handleToggleTiltPhotography"
        class="toolbar-btn"
        title="倾斜摄影"
      >
        <template #icon>
          <IconCamera />
        </template>
      </Button>
    </div>

    <!-- 其他工具组 -->
    <div class="toolbar-group">
      <div class="toolbar-label">其他</div>

      <!-- 滤镜切换 -->
      <Button
        :type="currentFilter === 'sepia' ? 'primary' : 'outline'"
        @click="handleFilterToggle"
        class="toolbar-btn"
        :title="currentFilter === 'sepia' ? '怀旧滤镜' : '正常滤镜'"
      >
        <template #icon>
          <IconFilter />
        </template>
      </Button>

      <!-- 爆管分析 -->
      <Button
        :type="enablePipeAnalysis ? 'primary' : 'outline'"
        @click="handleTogglePipeAnalysis"
        class="toolbar-btn"
        title="爆管分析"
      >
        <template #icon>
          <IconAnalysis />
        </template>
      </Button>
    </div>
  </div>
</template>

<script lang="ts" setup>
import { ref, computed } from "vue";
import { Button, Popover } from "@arco-design/web-vue";
import {
  WingsuitFlying as IconFly,
  HomeTwo as IconHome,
  FullScreen as IconFullscreen,
  OffScreen as IconExitFullscreen,
  RulerOne as IconRuler,
  ChartLineArea as IconArea,
  CircleTwoLine as IconCircle,
  Clear as IconClear,
  AreaMap as IconMap,
  Label as IconLabel,
  LinkOne as IconPipeline,
  Point as IconPoint,
  Cube as Icon3D,
  Camera as IconCamera,
  Filter as IconFilter,
  Analysis as IconAnalysis,
} from "@icon-park/vue-next";

interface Props {
  enableThreeD?: boolean;
  showLabels?: boolean;
  showPipelineLines?: boolean;
  showPipelinePoints?: boolean;
  showPipelineModel?: boolean;
  showTiltPhotography?: boolean;
  enablePipeAnalysis?: boolean;
  currentMeasurement?: string | null;
  currentFilter?: string;
  showResetButton?: boolean; // 是否显示重置视角按钮
}

const props = withDefaults(defineProps<Props>(), {
  enableThreeD: false,
  showLabels: true,
  showPipelineLines: true,
  showPipelinePoints: true,
  showPipelineModel: true,
  showTiltPhotography: true,
  enablePipeAnalysis: false,
  currentMeasurement: null,
  currentFilter: "normal",
  showResetButton: true, // 是否显示重置视角按钮，默认显示
});

const emit = defineEmits<{
  "fly-to": [];
  "reset-to-home": [];
  "toggle-fullscreen": [];
  "measure-line": [];
  "measure-area": [];
  "measure-circle": [];
  "clear-measure": [];
  "base-map-menu": [];
  "toggle-labels": [];
  "toggle-pipeline-lines": [];
  "toggle-pipeline-points": [];
  "toggle-pipeline-model": [];
  "toggle-tilt-photography": [];
  "filter-toggle": [];
  "toggle-pipe-analysis": [];
}>();

// 响应式数据
const isFlying = ref(false);
const isResetting = ref(false);
const isFullscreen = ref(false);

// 计算属性
const currentMeasurement = computed(() => props.currentMeasurement);
const currentFilter = computed(() => props.currentFilter);

// 方法
const handleFlyTo = async () => {
  isFlying.value = true;
  try {
    emit("fly-to");
  } finally {
    setTimeout(() => {
      isFlying.value = false;
    }, 1000);
  }
};

const handleResetToHome = async () => {
  isResetting.value = true;
  try {
    emit("reset-to-home");
  } finally {
    setTimeout(() => {
      isResetting.value = false;
    }, 1000);
  }
};

const handleToggleFullscreen = () => {
  isFullscreen.value = !isFullscreen.value;
  emit("toggle-fullscreen");
};

const handleMeasureLine = () => {
  emit("measure-line");
};

const handleMeasureArea = () => {
  emit("measure-area");
};

const handleMeasureCircle = () => {
  emit("measure-circle");
};

const handleClearMeasure = () => {
  emit("clear-measure");
};

const handleBaseMapMenu = () => {
  emit("base-map-menu");
};

const handleToggleLabels = () => {
  emit("toggle-labels");
};

const handleTogglePipelineLines = () => {
  emit("toggle-pipeline-lines");
};

const handleTogglePipelinePoints = () => {
  emit("toggle-pipeline-points");
};

const handleTogglePipelineModel = () => {
  emit("toggle-pipeline-model");
};

const handleToggleTiltPhotography = () => {
  emit("toggle-tilt-photography");
};

const handleFilterToggle = () => {
  emit("filter-toggle");
};

const handleTogglePipeAnalysis = () => {
  emit("toggle-pipe-analysis");
};
</script>

<style scoped>
.toolbar {
  position: absolute;
  top: 16px;
  right: 16px;
  display: flex;
  flex-direction: column;
  gap: 16px;
  z-index: 100;
}

.toolbar-group {
  display: flex;
  flex-direction: column;
  gap: 8px;
  background: rgba(255, 255, 255, 0.95);
  border-radius: 8px;
  padding: 12px;
  box-shadow: 0 2px 12px rgba(0, 0, 0, 0.15);
}

.toolbar-label {
  font-size: 12px;
  font-weight: 600;
  color: #666;
  margin-bottom: 4px;
  text-align: center;
}

.toolbar-btn {
  min-width: 40px;
  height: 40px;
  display: flex;
  align-items: center;
  justify-content: center;
}

.toolbar-btn .arco-icon {
  font-size: 16px;
}

/* 响应式设计 */
@media (max-width: 768px) {
  .toolbar {
    top: 8px;
    right: 8px;
    gap: 8px;
  }

  .toolbar-group {
    padding: 8px;
  }

  .toolbar-btn {
    min-width: 36px;
    height: 36px;
  }

  .toolbar-btn .arco-icon {
    font-size: 14px;
  }
}
</style>
