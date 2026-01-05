/**
 * 导航配置常量
 * 定义应用导航栏的配置项，包括导航项列表和样式相关常量
 */

/**
 * 导航项接口
 * @property label - 导航项显示文本
 * @property path - 导航项对应的路由路径
 */
export interface NavItem {
  label: string;
  path: string;
}

/**
 * 导航项列表配置
 * 定义应用中所有可用的导航项
 */
export const NAV_ITEMS: NavItem[] = [
  { label: "地图能力测试", path: "/map-demo" },
  { label: "虚拟树测试", path: "/tree-demo" },
];

/**
 * 导航栏样式配置常量
 */
export const NAV_STYLE_CONFIG = {
  /**
   * 侧边栏宽度（像素）
   * 根据设计文档，导航栏采用固定宽度，建议 200-240px
   */
  SIDEBAR_WIDTH: 220,

  /**
   * 导航项内边距（像素）
   * 垂直方向内边距
   */
  ITEM_PADDING_VERTICAL: 12,

  /**
   * 导航项内边距（像素）
   * 水平方向内边距
   */
  ITEM_PADDING_HORIZONTAL: 16,

  /**
   * 导航项之间的间距（像素）
   */
  ITEM_GAP: 8,

  /**
   * 导航栏标题字体大小（像素）
   */
  TITLE_FONT_SIZE: 18,

  /**
   * 导航项字体大小（像素）
   */
  ITEM_FONT_SIZE: 14,
} as const;

/**
 * 导航栏颜色配置常量
 */
export const NAV_COLOR_CONFIG = {
  /**
   * 背景色
   */
  BACKGROUND: "#fff",

  /**
   * 边框颜色
   */
  BORDER: "#e5e6eb",

  /**
   * 标题文字颜色
   */
  TITLE_TEXT: "#1d2129",

  /**
   * 导航项默认文字颜色
   */
  ITEM_TEXT_DEFAULT: "#4e5969",

  /**
   * 导航项悬停文字颜色
   */
  ITEM_TEXT_HOVER: "#1d2129",

  /**
   * 导航项激活文字颜色
   */
  ITEM_TEXT_ACTIVE: "#fff",

  /**
   * 导航项悬停背景色
   */
  ITEM_BG_HOVER: "#f2f3f5",

  /**
   * 导航项激活背景色
   */
  ITEM_BG_ACTIVE: "#1d7dfa",

  /**
   * 导航项激活阴影颜色
   */
  ITEM_SHADOW_ACTIVE: "rgba(29, 125, 250, 0.25)",

  /**
   * 主内容区背景色
   */
  CONTENT_BACKGROUND: "#f2f3f5",
} as const;
