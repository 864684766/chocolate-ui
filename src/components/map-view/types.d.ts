// 环境变量类型声明
interface ImportMetaEnv {
  readonly DEV: boolean
  readonly PROD: boolean
  readonly BASE_URL: string
  readonly MODE: string
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}

// 扩展 Window 接口以包含 Cesium 相关属性
declare global {
  interface Window {
    CESIUM_BASE_URL: string
    Cesium: typeof import('cesium')
  }

  // Node.js 环境变量
  namespace NodeJS {
    interface ProcessEnv {
      NODE_ENV: 'development' | 'production' | 'test'
    }
  }
}

// Cesium 命名空间类型声明
declare namespace Cesium {
  interface ImageryProvider {}
  interface Viewer {}
  interface Entity {}
  interface DataSource {}
  interface UrlTemplateImageryProvider {}
  interface OpenStreetMapImageryProvider {}
  interface IonImageryProvider {}
  interface Cartesian3 {}
  interface Camera {}
  interface Cartographic {}
  interface Math {}
  interface Ion {}
  interface Resource {
    _url?: string
    url?: string
    fetchImage?: (options?: any) => Promise<any>
    fetchSvgAsCanvas?: (options?: any) => Promise<any>
    createFallbackImage?: () => Promise<any>
  }
  interface EasingFunction {}
  interface ScreenSpaceEventHandler {}
  interface ScreenSpaceEventType {}
  interface Event {}
}

export {}
