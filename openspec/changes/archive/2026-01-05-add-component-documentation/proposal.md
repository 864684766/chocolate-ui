# Change: 添加组件文档

## Why

当前项目包含 MapView 地图组件和 VirtualTree 虚拟树组件等核心组件，但缺少系统化的组件文档。现有文档分散在多个文件中，格式不统一，缺少完整的 API 说明、使用示例和最佳实践。参考 ElementUI 的文档风格，创建统一的组件文档体系，可以：

- 提升开发效率，减少查阅代码的时间
- 降低新开发者的学习成本
- 规范组件的使用方式，减少误用
- 便于维护和版本管理

## What Changes

- 创建统一的组件文档规范，参考 ElementUI 文档结构
- **为每个组件创建独立的文档文件**（MapView 和 VirtualTree 分别有独立的 README.md）
- 为 MapView 组件编写完整的文档（Props、Events、Methods、Slots、使用示例）
- 为 VirtualTree 组件编写完整的文档（Props、Events、Methods、Slots、使用示例）
- 建立文档模板和编写规范，便于后续组件文档的扩展
- 整合现有分散的功能文档，形成统一的文档体系
- **确保每个组件文档保持合理大小，避免单个文档过大**

## Impact

- Affected specs: `component-documentation` (新增)
- Affected code:
  - `docs/components/` - 新建组件文档目录
  - `README.md` - 可能需要更新文档链接
  - 现有功能文档可能需要整合或重构
