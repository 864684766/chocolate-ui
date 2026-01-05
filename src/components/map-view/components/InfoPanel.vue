<template>
  <div class="info-panel" :class="{ 'info-panel-visible': isVisible }">
    <!-- 面板头部 -->
    <div class="info-panel-header">
      <h3 class="info-panel-title">要素信息</h3>
      <Button type="text" @click="handleClose" class="close-btn" title="关闭">
        <template #icon>
          <IconClose />
        </template>
      </Button>
    </div>

    <!-- 面板内容 -->
    <div class="info-panel-content">
      <!-- 基本信息 -->
      <div v-if="clickData" class="info-section">
        <h4 class="info-section-title">基本信息</h4>
        <div class="info-item">
          <span class="info-label">坐标:</span>
          <span class="info-value">
            {{ formatCoordinate(clickData.lonLat) }}
          </span>
        </div>
        <div class="info-item">
          <span class="info-label">要素类型:</span>
          <span class="info-value">{{
            getFeatureTypeName(clickData.featureType)
          }}</span>
        </div>
        <div v-if="clickData.cartesian" class="info-item">
          <span class="info-label">高度:</span>
          <span class="info-value">{{
            formatHeight(clickData.cartesian)
          }}</span>
        </div>
      </div>

      <!-- 详细属性 -->
      <div
        v-if="clickData?.info && clickData.info.length > 0"
        class="info-section"
      >
        <h4 class="info-section-title">详细属性</h4>
        <div class="info-list">
          <div
            v-for="(item, index) in clickData.info"
            :key="index"
            class="info-item"
          >
            <span class="info-label">{{ item.key }}:</span>
            <span class="info-value">{{ formatValue(item.value) }}</span>
          </div>
        </div>
      </div>

      <!-- 聚合要素信息 -->
      <div
        v-if="
          clickData?.clusteredFeatures && clickData.clusteredFeatures.length > 0
        "
        class="info-section"
      >
        <h4 class="info-section-title">聚合要素</h4>
        <div class="info-item">
          <span class="info-label">聚合数量:</span>
          <span class="info-value">{{
            clickData.clusteredFeatures.length
          }}</span>
        </div>
        <div class="clustered-features">
          <div
            v-for="(feature, index) in clickData.clusteredFeatures.slice(0, 5)"
            :key="index"
            class="clustered-feature-item"
            @click="handleFeatureClick(feature)"
          >
            <span class="feature-type">{{
              getFeatureTypeName(feature.featureType)
            }}</span>
            <span class="feature-id">{{
              feature.id || `要素${index + 1}`
            }}</span>
          </div>
          <div
            v-if="clickData.clusteredFeatures.length > 5"
            class="more-features"
          >
            还有 {{ clickData.clusteredFeatures.length - 5 }} 个要素...
          </div>
        </div>
      </div>

      <!-- 测量结果 -->
      <div v-if="measurementResult" class="info-section">
        <h4 class="info-section-title">测量结果</h4>
        <div class="measurement-result">
          <div class="measurement-item">
            <span class="measurement-label">类型:</span>
            <span class="measurement-value">{{
              getMeasurementTypeName(measurementResult.type)
            }}</span>
          </div>
          <div class="measurement-item">
            <span class="measurement-label">数值:</span>
            <span class="measurement-value">{{
              measurementResult.formattedValue
            }}</span>
          </div>
          <div v-if="measurementResult.coordinates" class="measurement-item">
            <span class="measurement-label">坐标点:</span>
            <span class="measurement-value"
              >{{ measurementResult.coordinates.length }} 个</span
            >
          </div>
        </div>
      </div>

      <!-- 空状态 -->
      <div v-if="!clickData && !measurementResult" class="empty-state">
        <div class="empty-icon">📍</div>
        <div class="empty-text">点击地图查看要素信息</div>
      </div>
    </div>

    <!-- 面板底部 -->
    <div class="info-panel-footer">
      <Button
        type="outline"
        size="small"
        @click="handleClear"
        class="clear-btn"
      >
        清除信息
      </Button>
    </div>
  </div>
</template>

<script lang="ts" setup>
import { computed } from "vue";
import { Button } from "@arco-design/web-vue";
import { IconClose } from "@arco-design/web-vue/es/icon";
import { FeatureType, getFeatureTypeDisplayName } from "../config";
import type { MapClickData3D } from "../cesium/types";
import type { MeasurementResult } from "../2Dmeasurement";

interface Props {
  clickData?: MapClickData3D | null;
  measurementResult?: MeasurementResult | null;
  isVisible?: boolean;
}

const props = withDefaults(defineProps<Props>(), {
  clickData: null,
  measurementResult: null,
  isVisible: false,
});

const emit = defineEmits<{
  close: [];
  clear: [];
  "feature-click": [feature: any];
}>();

// 计算属性
const isVisible = computed(() => props.isVisible);

// 方法
const handleClose = () => {
  emit("close");
};

const handleClear = () => {
  emit("clear");
};

const handleFeatureClick = (feature: any) => {
  emit("feature-click", feature);
};

const formatCoordinate = (lonLat: [number, number]) => {
  if (!lonLat || lonLat.length < 2) return "未知";
  return `经度: ${lonLat[0].toFixed(6)}, 纬度: ${lonLat[1].toFixed(6)}`;
};

const formatHeight = (cartesian: any) => {
  if (!cartesian) return "未知";
  // 这里可以根据需要计算高度
  return "待计算";
};

const formatValue = (value: any) => {
  if (value === null || value === undefined) return "无";
  if (typeof value === "object") return JSON.stringify(value);
  return String(value);
};

const getFeatureTypeName = (featureType: FeatureType) => {
  return getFeatureTypeDisplayName(featureType);
};

const getMeasurementTypeName = (type: string) => {
  const typeMap: Record<string, string> = {
    distance: "距离测量",
    area: "面积测量",
    circle: "圆形测量",
  };
  return typeMap[type] || type;
};
</script>

<style scoped>
.info-panel {
  position: absolute;
  bottom: 16px;
  right: 16px;
  width: 320px;
  max-height: 60vh;
  background: rgba(255, 255, 255, 0.95);
  border-radius: 8px;
  box-shadow: 0 4px 20px rgba(0, 0, 0, 0.15);
  z-index: 100;
  transform: translateY(100%);
  transition: transform 0.3s ease;
  display: flex;
  flex-direction: column;
}

.info-panel-visible {
  transform: translateY(0);
}

.info-panel-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 16px;
  border-bottom: 1px solid #e8e8e8;
}

.info-panel-title {
  margin: 0;
  font-size: 16px;
  font-weight: 600;
  color: #333;
}

.close-btn {
  padding: 4px;
  color: #666;
}

.close-btn:hover {
  color: #1890ff;
}

.info-panel-content {
  flex: 1;
  padding: 16px;
  overflow-y: auto;
}

.info-section {
  margin-bottom: 20px;
}

.info-section:last-child {
  margin-bottom: 0;
}

.info-section-title {
  margin: 0 0 12px 0;
  font-size: 14px;
  font-weight: 600;
  color: #333;
  border-bottom: 1px solid #e8e8e8;
  padding-bottom: 8px;
}

.info-item {
  display: flex;
  margin-bottom: 8px;
  font-size: 13px;
}

.info-item:last-child {
  margin-bottom: 0;
}

.info-label {
  min-width: 80px;
  color: #666;
  font-weight: 500;
}

.info-value {
  flex: 1;
  color: #333;
  word-break: break-all;
}

.info-list {
  max-height: 200px;
  overflow-y: auto;
}

.clustered-features {
  max-height: 150px;
  overflow-y: auto;
}

.clustered-feature-item {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 8px 12px;
  margin-bottom: 4px;
  background: #f5f5f5;
  border-radius: 4px;
  cursor: pointer;
  transition: background-color 0.2s;
}

.clustered-feature-item:hover {
  background: #e6f7ff;
}

.feature-type {
  font-size: 12px;
  color: #1890ff;
  font-weight: 500;
}

.feature-id {
  font-size: 12px;
  color: #666;
}

.more-features {
  text-align: center;
  font-size: 12px;
  color: #999;
  padding: 8px;
}

.measurement-result {
  background: #f0f9ff;
  border: 1px solid #bae7ff;
  border-radius: 4px;
  padding: 12px;
}

.measurement-item {
  display: flex;
  margin-bottom: 8px;
  font-size: 13px;
}

.measurement-item:last-child {
  margin-bottom: 0;
}

.measurement-label {
  min-width: 60px;
  color: #1890ff;
  font-weight: 500;
}

.measurement-value {
  flex: 1;
  color: #333;
  font-weight: 600;
}

.empty-state {
  text-align: center;
  padding: 40px 20px;
  color: #999;
}

.empty-icon {
  font-size: 32px;
  margin-bottom: 12px;
}

.empty-text {
  font-size: 14px;
}

.info-panel-footer {
  padding: 12px 16px;
  border-top: 1px solid #e8e8e8;
  text-align: right;
}

.clear-btn {
  font-size: 12px;
}

/* 响应式设计 */
@media (max-width: 768px) {
  .info-panel {
    bottom: 8px;
    right: 8px;
    left: 8px;
    width: auto;
    max-height: 50vh;
  }
}
</style>
