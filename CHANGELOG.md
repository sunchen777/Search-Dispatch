# 更新日志

本文件遵循 [Keep a Changelog](https://keepachangelog.com/zh-CN/1.1.0/) 规范，
版本号遵循 [语义化版本](https://semver.org/lang/zh-CN/)。

## [Unreleased]

### Removed
- 删除 URI 对外调用通道（`uriHandler`、`Copy URL Rules` 命令与侧边栏「对外调用」模块）。
- 删除发现文件功能（`discovery` 模块、`Refresh Discovery File` 命令、侧边栏「发现文件」模块及 `searchDispatch.discovery.*` 配置项）。
- 删除侧边栏「当前编辑器」模块。
- 插件专注于搜索功能：侧边栏搜索、搜索编辑器、搜索收藏与默认选项配置。

## [0.2.0] - 2026-12-01

### Changed
- **项目更名为 Search Dispatch**（原 Redmine Search Bridge），扩展标识、命令、配置键、URI 协议全部同步调整：
  - 扩展名：`search-dispatch`
  - 命令前缀：`searchDispatch.*`
  - 配置前缀：`searchDispatch.*`
  - URI authority：`search.dispatch`
  - 发现文件目录：`%LOCALAPPDATA%\SearchDispatch`，文件名 `discovery.json`
- 对外调用不再提供固定的命令行或示例命令，改为在侧边栏展示 URL 规则与参数说明，由调用方按规则自行构造请求。
- 侧边栏「对外调用」改名为「协议规则」，仅提供「复制 URL 规则」。

### Breaking Changes
- 旧版的 URI authority（`redmine.search`）、配置键和命令 ID 不再兼容，升级后需重新配置，并同步修改调用方。

## [0.1.2] - 2026-12-01

### Changed
- 侧边栏「立即搜索」按原生搜索面板重构：搜索框内嵌 `Aa` / `ab` / `.*` 开关，「文件包含 / 排除」独立输入。
- 操作按钮调整为三个：「在侧边栏搜索」「在编辑器搜索」「加入收藏」。
- 收藏模块固定为第二个区块（紧跟立即搜索），列表区域独立滚动（最大高度 208px）。
- 「在编辑器搜索」改为每次新建独立的搜索编辑器实例（`location: 'new'`），不再复用已有实例。
- 各功能模块支持点击标题折叠/展开，带平滑过渡动画，折叠状态持久化（重启后保留）。
- 所有动作型交互增加 300ms 防抖与按钮忙碌锁；Webview 消息改为串行处理，避免状态写入竞态。
- 布局适配窄侧边栏：按钮自动换行、信息行自动折行。

### Fixed
- 修复折叠动画因容器垂直 padding 导致的高度残留。

## [0.1.1] - 2026-12-01

### Changed
- 侧边栏「立即搜索」区块移动到面板最上方，按钮文案改为「在编辑器中搜索」。
- 侧边栏的「立即搜索」与收藏执行改为直接打开搜索编辑器（`search.action.openNewEditor`），结果不再停留在侧边栏搜索面板；命令不可用时自动回退到原方式。
- 搜索输入框支持回车直接触发搜索。

### Fixed
- 修复侧边栏立即搜索时「文件包含 / 文件排除」未生效的问题。
- 发现文件中的 `extensionVersion` 改为从 `package.json` 动态读取，不再硬编码。

## [0.1.0] - 2026-12-01

### Added
- 通过 URI（`<scheme>://search.dispatch/search`）触发全局搜索，scheme 由当前编辑器自动提供，天然适配 VS Code / Trae / Cursor / Qoder 等 VS Code 系编辑器。
- 支持「区分大小写」「全字匹配」「使用正则表达式」三个搜索开关，可通过 URI 参数或侧边栏默认值控制。
- 支持搜索完成后自动执行「在编辑器中打开」（搜索编辑器）。
- 发现文件：向 `%LOCALAPPDATA%\SearchDispatch` 写入当前实例信息（scheme、工作区、PID、心跳），供外部应用自动发现。
- 侧边栏 Webview 设置面板：展示当前编辑器与 URI、复制调用示例、配置默认开关、管理收藏搜索词。
- 命令：`Search with Bridge`、`Search from Preset`、`Copy Bridge URI`、`Refresh Discovery File`、`Open Settings Panel`。
