# Design: 组件文档体系设计

## Context

项目包含多个复杂组件（MapView、VirtualTree），但缺少系统化的文档。现有文档分散且格式不统一。需要参考 ElementUI 的文档风格，建立统一的组件文档体系。

## Goals / Non-Goals

### Goals

- 创建参考 ElementUI 风格的统一组件文档
- 为所有组件提供完整的 API 文档（Props、Events、Methods、Slots）
- 提供清晰的使用示例和最佳实践
- 建立可扩展的文档模板和规范
- 整合现有分散的功能文档

### Non-Goals

- 不改变现有组件的 API
- 不创建独立的文档网站（当前使用 Markdown 格式）
- 不实现文档的自动生成（当前采用手动编写）

## Decisions

### Decision: 使用 Markdown 格式

采用 Markdown 格式编写文档，便于版本控制和协作。

**Rationale**:

- 与现有项目文档格式一致
- 易于在 GitHub 等平台查看
- 支持代码高亮和表格
- 可以轻松转换为其他格式

**Alternatives considered**:

- VuePress/VitePress: 功能强大但需要额外构建步骤
- 独立文档网站: 维护成本高，当前不需要

### Decision: 参考 ElementUI 文档结构

文档结构参考 ElementUI，包括：概述、基础用法、API（Props/Events/Methods/Slots）、高级用法、常见问题。

**Rationale**:

- ElementUI 文档结构清晰，业界认可
- 开发者熟悉该结构，降低学习成本
- 覆盖组件文档的所有必要部分

**Alternatives considered**:

- Ant Design 文档风格: 类似但 ElementUI 更简洁
- 自定义结构: 需要更多设计工作，当前不需要

### Decision: 文档目录结构

```
docs/
├── components/
│   ├── map-view/
│   │   ├── README.md          # MapView 组件独立文档（不与其他组件合并）
│   │   ├── examples/          # 示例代码
│   │   └── api/               # API 详细说明（可选）
│   └── virtual-tree/
│       ├── README.md          # VirtualTree 组件独立文档（不与其他组件合并）
│       └── examples/
└── template.md                # 文档模板
```

**Rationale**:

- 按组件分类，结构清晰
- **每个组件拥有独立的文档文件，避免文档过大**
- **每个组件文档完全独立，便于维护和查找**
- 便于扩展新组件文档
- 示例代码独立管理
- 开发者可以快速定位到特定组件的文档，无需在大型文档中搜索

### Decision: 使用表格展示 API

使用 Markdown 表格展示 Props、Events、Methods，包含名称、类型、默认值、说明等列。

**Rationale**:

- 信息密度高，易于查阅
- Markdown 原生支持
- 与 ElementUI 风格一致

## Risks / Trade-offs

### Risk: 文档与代码不同步

代码更新后文档可能未及时更新。

**Mitigation**:

- 建立文档更新流程
- 在代码审查时检查文档更新
- 定期审查文档准确性

### Risk: 文档过于详细导致维护成本高

过于详细的文档可能难以维护。

**Mitigation**:

- 重点关注常用 API 和示例
- 使用模板保持格式一致
- 优先保证核心功能的文档完整性

### Risk: 示例代码可能过时

示例代码可能因 API 变更而过时。

**Mitigation**:

- 示例代码尽量使用稳定的 API
- 定期审查和更新示例
- 在文档中标注 API 版本信息

## Migration Plan

### Steps

1. 创建文档目录结构
2. 设计文档模板
3. 分析组件 API，提取完整信息
4. 编写 MapView 组件文档
5. 编写 VirtualTree 组件文档
6. 整合现有功能文档
7. 更新项目 README，添加文档链接

### Rollback

如遇到问题，可以保留现有文档，新文档作为补充。

## Open Questions

- 是否需要为文档添加版本号？（当前不需要，后续可考虑）
- 是否需要文档的在线预览？（当前不需要，GitHub 已支持）
- 是否需要文档的搜索功能？（当前不需要，后续可考虑）
