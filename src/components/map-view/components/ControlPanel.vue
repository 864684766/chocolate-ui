<template>
  <div class="control-panel">
    <!-- 图层控制 -->
    <div class="control-section">
      <h3 class="section-title">图层控制</h3>

      <!-- 底图切换 -->
      <div class="control-item">
        <label class="control-label">底图类型</label>
        <select
          v-model="selectedBaseMap"
          @change="handleBaseMapChange"
          class="control-select"
        >
          <option value="vector">矢量图</option>
          <option value="image">影像图</option>
          <option value="terrain">地形图</option>
        </select>
      </div>

      <!-- 标注图层 -->
      <div class="control-item">
        <label class="control-label">
          <input
            type="checkbox"
            v-model="showLabelsModel"
            class="control-checkbox"
          />
          显示标注
        </label>
      </div>

      <!-- 管线图层 -->
      <div class="control-item">
        <label class="control-label">
          <input
            type="checkbox"
            v-model="showPipelineLinesModel"
            class="control-checkbox"
          />
          供水管线
        </label>
      </div>

      <!-- 管点图层 -->
      <div class="control-item">
        <label class="control-label">
          <input
            type="checkbox"
            v-model="showPipelinePointsModel"
            class="control-checkbox"
          />
          供水管点
        </label>
      </div>

      <!-- 3D管网建模 -->
      <div v-if="enableThreeD" class="control-item">
        <label class="control-label">
          <input
            type="checkbox"
            v-model="showPipelineModelModel"
            class="control-checkbox"
          />
          3D管网建模
        </label>
      </div>

      <!-- 倾斜摄影 -->
      <div v-if="enableThreeD" class="control-item">
        <label class="control-label">
          <input
            type="checkbox"
            v-model="showTiltPhotographyModel"
            class="control-checkbox"
          />
          倾斜摄影
        </label>
      </div>
    </div>

    <!-- 测量工具 -->
    <div class="control-section">
      <h3 class="section-title">测量工具</h3>

      <div class="measurement-buttons">
        <Button
          :type="currentMeasurement === 'line' ? 'primary' : 'outline'"
          @click="handleMeasureLine"
          size="small"
        >
          距离测量
        </Button>
        <Button
          :type="currentMeasurement === 'area' ? 'primary' : 'outline'"
          @click="handleMeasureArea"
          size="small"
        >
          面积测量
        </Button>
        <Button
          :type="currentMeasurement === 'circle' ? 'primary' : 'outline'"
          @click="handleMeasureCircle"
          size="small"
        >
          圆形测量
        </Button>
        <Button
          v-if="currentMeasurement"
          type="text"
          @click="handleClearMeasure"
          size="small"
        >
          清除测量
        </Button>
      </div>
    </div>

    <!-- 其他控制 -->
    <div class="control-section">
      <h3 class="section-title">其他控制</h3>

      <!-- 滤镜切换 -->
      <div class="control-item">
        <Button
          :type="currentFilter === 'sepia' ? 'primary' : 'outline'"
          @click="handleFilterToggle"
          size="small"
        >
          {{ currentFilter === "sepia" ? "怀旧滤镜" : "正常滤镜" }}
        </Button>
      </div>

      <!-- 爆管分析 -->
      <div v-if="showPipeAnalysis" class="control-item">
        <label class="control-label">
          <input
            type="checkbox"
            v-model="pipeAnalysisModel"
            class="control-checkbox"
          />
          爆管分析
        </label>
      </div>
    </div>
  </div>
</template>

<script lang="ts" setup>
import { ref, computed } from "vue";
import { Button } from "@arco-design/web-vue";

interface Props {
  enableThreeD?: boolean;
  showPipeAnalysis?: boolean;
  showPipelineModel?: boolean;
  showTiltPhotography?: boolean;
  showPipelinePoints?: boolean;
  showPipelineLines?: boolean;
  showLabels?: boolean;
  currentMeasurement?: string | null;
  currentFilter?: string;
  enablePipeAnalysis?: boolean;
}

const props = withDefaults(defineProps<Props>(), {
  enableThreeD: false,
  showPipeAnalysis: true,
  showPipelineModel: true,
  showTiltPhotography: true,
  showPipelinePoints: true,
  showPipelineLines: true,
  showLabels: true,
  currentMeasurement: null,
  currentFilter: "normal",
  enablePipeAnalysis: false,
});

const emit = defineEmits<{
  "base-map-change": [type: "vector" | "image" | "terrain"];
  "labels-toggle": [visible: boolean];
  "pipeline-lines-toggle": [visible: boolean];
  "pipeline-points-toggle": [visible: boolean];
  "pipeline-model-toggle": [visible: boolean];
  "tilt-photography-toggle": [visible: boolean];
  "measure-line": [];
  "measure-area": [];
  "measure-circle": [];
  "clear-measure": [];
  "filter-toggle": [];
  "pipe-analysis-toggle": [enabled: boolean];
}>();

// 响应式数据
const selectedBaseMap = ref<"vector" | "image" | "terrain">("vector");

// 计算属性
const currentMeasurement = computed(() => props.currentMeasurement);
const currentFilter = computed(() => props.currentFilter);

const showLabelsModel = computed({
  get: () => props.showLabels,
  set: (value: boolean) => emit("labels-toggle", value),
});

const showPipelineLinesModel = computed({
  get: () => props.showPipelineLines,
  set: (value: boolean) => emit("pipeline-lines-toggle", value),
});

const showPipelinePointsModel = computed({
  get: () => props.showPipelinePoints,
  set: (value: boolean) => emit("pipeline-points-toggle", value),
});

const showPipelineModelModel = computed({
  get: () => props.showPipelineModel,
  set: (value: boolean) => emit("pipeline-model-toggle", value),
});

const showTiltPhotographyModel = computed({
  get: () => props.showTiltPhotography,
  set: (value: boolean) => emit("tilt-photography-toggle", value),
});

const pipeAnalysisModel = computed({
  get: () => props.enablePipeAnalysis,
  set: (value: boolean) => emit("pipe-analysis-toggle", value),
});

// 方法
const handleBaseMapChange = () => {
  emit("base-map-change", selectedBaseMap.value);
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

const handleFilterToggle = () => {
  emit("filter-toggle");
};
</script>

<style scoped>
.control-panel {
  position: absolute;
  top: 16px;
  left: 16px;
  width: 280px;
  background: rgba(255, 255, 255, 0.95);
  border-radius: 8px;
  box-shadow: 0 2px 12px rgba(0, 0, 0, 0.15);
  padding: 16px;
  z-index: 100;
  max-height: 80vh;
  overflow-y: auto;
}

.control-section {
  margin-bottom: 20px;
}

.control-section:last-child {
  margin-bottom: 0;
}

.section-title {
  margin: 0 0 12px 0;
  font-size: 14px;
  font-weight: 600;
  color: #333;
  border-bottom: 1px solid #e8e8e8;
  padding-bottom: 8px;
}

.control-item {
  margin-bottom: 12px;
  display: flex;
  align-items: center;
  gap: 8px;
}

.control-item:last-child {
  margin-bottom: 0;
}

.control-label {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 13px;
  color: #666;
  cursor: pointer;
  user-select: none;
}

.control-checkbox {
  margin: 0;
}

.control-select {
  padding: 4px 8px;
  border: 1px solid #d9d9d9;
  border-radius: 4px;
  font-size: 13px;
  background: white;
  min-width: 100px;
}

.control-select:focus {
  outline: none;
  border-color: #1890ff;
  box-shadow: 0 0 0 2px rgba(24, 144, 255, 0.2);
}

.measurement-buttons {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.measurement-buttons .arco-btn {
  flex: 1;
  min-width: 0;
}
</style>
