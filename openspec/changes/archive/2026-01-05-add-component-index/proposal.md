# Change: 添加组件总文档索引

## Why

当前项目已有多个组件的独立文档（MapView、VirtualTree），但缺少一个统一的组件索引文档。随着组件数量的增加，开发者需要快速查找和定位组件文档。创建一个总文档来汇总所有组件的链接目录，并对组件进行分组，可以：

- 提供统一的组件文档入口，提升查找效率
- 通过分组帮助开发者快速定位相关组件
- 建立清晰的组件分类体系，便于后续扩展
- 提供组件概览，帮助开发者了解项目组件生态

## What Changes

- 创建组件总文档索引（`docs/README.md` 或 `docs/components/README.md`）
- 对现有组件进行分组（如：地图相关、数据展示、表单组件等）
- 为每个组件提供简要描述和文档链接
- 建立组件分组体系，便于后续新组件的分类
- **建立自动化更新机制：当新增组件和文档后，AI 可以自动将其加入到组件索引文档中，无需手动更新**
- 更新项目主 README，添加组件索引链接

## Impact

- Affected specs: `component-index` (新增)
- Affected code:
  - `docs/README.md` 或 `docs/components/README.md` - 新建组件索引文档
  - `README.md` - 更新主文档，添加组件索引链接
