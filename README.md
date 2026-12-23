# Search Dispatch

一个用于 **VS Code 系编辑器** 的全局搜索插件：提供侧边栏搜索面板、独立的搜索编辑器、搜索收藏与默认选项配置，支持「区分大小写 / 全字匹配 / 使用正则表达式」等搜索开关。

---

## 目录

- [功能特性](#功能特性)
- [兼容性](#兼容性)
- [安装](#安装)
- [使用方式](#使用方式)
- [配置项](#配置项)
- [已知限制](#已知限制)
- [开发与贡献](#开发与贡献)
- [许可证](#许可证)

---

## 功能特性

- **立即搜索**：侧边栏输入关键字即可搜索，支持搜索面板与搜索编辑器两种方式。
- **三个搜索开关**：区分大小写、全字匹配、正则表达式。
- **文件范围**：支持「文件包含」与「文件排除」。
- **搜索编辑器**：每次新建独立的搜索编辑器实例，不复用上一次的搜索结果。
- **搜索收藏**：全局持久化，完整保存关键字与搜索条件，点击即搜。
- **默认选项**：可配置默认搜索开关，以及搜索时是否在编辑器中打开、是否立即执行。
- **侧边栏面板**：模块支持折叠/展开并持久化折叠状态。

## 兼容性

| 编辑器 | 是否支持 | 说明 |
| --- | --- | --- |
| Visual Studio Code | ✅ | |
| Trae CN / Trae | ✅ | |
| Cursor | ✅ | |
| Qoder | ✅ | |
| 其他 VS Code 系（VSCodium、Windsurf 等） | ✅ | 只要支持 `workbench.action.findInFiles` 与 `search.action.openNewEditor` 即可 |

最低版本要求：**VS Code 1.85+**（`engines.vscode`）。

## 安装

```bash
# 1. 打包（在插件目录内执行）
npm install
npm run compile
npx vsce package

# 2. 安装到目标编辑器（命令由各编辑器提供）
<editor-cli> --install-extension search-dispatch-0.2.0.vsix
```

`<editor-cli>` 示例：`code`、`trae-cn`、`cursor`。安装后需要重载窗口。

### 开发模式运行

用编辑器打开本目录，按 `F5` 启动扩展开发宿主。详见 [开发指南](docs/DEVELOPMENT.md)。

## 使用方式

### 侧边栏面板

侧边栏「Search Dispatch」面板按固定顺序组织模块，每个模块都可以点击标题折叠/展开（状态会本地记住）：

1. **立即搜索**：搜索框内嵌 `Aa`（区分大小写）/ `ab`（全字匹配）/ `.*`（正则）三个开关，下方为「文件包含 / 文件排除」输入；操作按钮为「在侧边栏搜索」「在编辑器搜索」「加入收藏」。
2. **收藏**：全局持久化，完整保存关键字与搜索条件；点击任意条目立即执行搜索，列表区域独立滚动。
3. **默认搜索选项**：三个开关的默认值，以及搜索时「在编辑器中打开 / 立即执行搜索」的行为开关。

> 「在编辑器搜索」每次都会新建独立的搜索编辑器实例（等价于搜索面板上的「在编辑器中打开」），不会复用上一次的搜索结果。

### 命令面板

| 命令 | 说明 |
| --- | --- |
| `Search Dispatch: Search from Input` | 输入关键字并搜索 |
| `Search Dispatch: Search from Preset` | 从收藏中选择并搜索 |
| `Search Dispatch: Open Settings Panel` | 聚焦侧边栏设置面板 |

## 配置项

在 `settings.json` 中配置，或通过侧边栏面板修改：

| 配置键 | 类型 | 默认 | 说明 |
| --- | --- | --- | --- |
| `searchDispatch.defaultCaseSensitive` | boolean | `false` | 默认开启区分大小写 |
| `searchDispatch.defaultWholeWord` | boolean | `false` | 默认开启全字匹配 |
| `searchDispatch.defaultRegex` | boolean | `false` | 默认开启正则表达式 |
| `searchDispatch.openInEditor` | boolean | `false` | 搜索后自动在编辑器中打开 |
| `searchDispatch.triggerSearch` | boolean | `true` | 是否立即执行搜索 |

## 已知限制

1. **无法把控件放进搜索输入框**：VS Code 扩展 API 不支持注入搜索框内部，插件只能通过命令与侧边栏交互。
2. **正则参数命名差异**：`workbench.action.findInFiles` 使用 `isRegex`，搜索编辑器输入模型使用 `isRegexp`，插件内部已分别处理。

## 开发与贡献

- [开发指南](docs/DEVELOPMENT.md)
- [贡献指南](CONTRIBUTING.md)
- [更新日志](CHANGELOG.md)

## 许可证

[MIT](LICENSE)
