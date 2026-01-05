<template>
  <div class="map-container">
    <!-- 地图容器 -->
    <div
      ref="mapContainerRef"
      :id="containerId || `map-container-${Date.now()}`"
      class="map-view"
      :class="{ 'map-loading': isLoading }"
    >
      <!-- 加载状态 -->
      <div v-if="isLoading" class="loading-overlay">
        <div class="loading-content">
          <IconLoading class="loading-icon" />
          <p class="loading-text">{{ loadingText }}</p>
        </div>
      </div>

      <!-- 地图内容 -->
      <div v-show="!isLoading" class="map-content">
        <!-- 这里将渲染地图 -->
      </div>
    </div>

    <!-- 3D/2D切换按钮 -->
    <div v-if="showThreeDButton" class="map-controls">
      <Button
        :type="enableThreeD ? 'primary' : 'outline'"
        :loading="isSwitching"
        @click="handleToggle3D"
        class="toggle-3d-btn"
      >
        <template #icon>
          <Icon3D />
        </template>
        {{ enableThreeD ? "切换到2D" : "切换到3D" }}
      </Button>
    </div>
  </div>
</template>

<script lang="ts" setup>
import { ref, computed, watch, onMounted } from "vue";
import { Button } from "@arco-design/web-vue";
import {
  Loading as IconLoading,
  ThreeDGlasses as Icon3D,
} from "@icon-park/vue-next";

interface Props {
  containerId?: string;
  enableThreeD?: boolean;
  showThreeDButton?: boolean;
  isLoading?: boolean;
  loadingText?: string;
}

const props = withDefaults(defineProps<Props>(), {
  containerId: "",
  enableThreeD: false,
  showThreeDButton: false,
  isLoading: false,
  loadingText: "地图加载中...",
});

const emit = defineEmits<{
  "toggle-3d": [enabled: boolean];
  "map-ready": [container: HTMLElement];
}>();

const mapContainerRef = ref<HTMLElement>();
const isSwitching = ref(false);

// 计算属性
const containerId = computed(() => {
  return props.containerId || `map-container-${Date.now()}`;
});

// 方法
const handleToggle3D = async () => {
  if (isSwitching.value) return;

  isSwitching.value = true;
  try {
    emit("toggle-3d", !props.enableThreeD);
  } finally {
    // 延迟重置切换状态，避免按钮闪烁
    setTimeout(() => {
      isSwitching.value = false;
    }, 500);
  }
};

// 监听容器变化
watch(
  mapContainerRef,
  (newContainer) => {
    if (newContainer) {
      emit("map-ready", newContainer);
    }
  },
  { immediate: true }
);

// 生命周期
onMounted(() => {
  if (mapContainerRef.value) {
    emit("map-ready", mapContainerRef.value);
  }
});
</script>

<style scoped>
.map-container {
  position: relative;
  width: 100%;
  height: 100%;
  overflow: hidden;
}

.map-view {
  position: relative;
  width: 100%;
  height: 100%;
  background: #f5f5f5;
}

.map-loading {
  pointer-events: none;
}

.loading-overlay {
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  background: rgba(255, 255, 255, 0.9);
  z-index: 1000;
}

.loading-content {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 16px;
}

.loading-icon {
  font-size: 32px;
  color: #1890ff;
  animation: spin 1s linear infinite;
}

.loading-text {
  margin: 0;
  font-size: 14px;
  color: #666;
}

.map-content {
  width: 100%;
  height: 100%;
}

.map-controls {
  position: absolute;
  top: 16px;
  right: 16px;
  z-index: 100;
}

.toggle-3d-btn {
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.15);
}

@keyframes spin {
  from {
    transform: rotate(0deg);
  }
  to {
    transform: rotate(360deg);
  }
}
</style>
