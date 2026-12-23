# 开发指南

本文档面向维护者，说明环境搭建、目录结构、开发规范与调试方法。

## 1. 环境要求

| 工具 | 版本要求 | 说明 |
| --- | --- | --- |
| Node.js | >= 18（建议 20 LTS） | 编译与打包 |
| npm | >= 9 | 依赖管理 |
| VS Code / Trae CN / Cursor | >= 1.85 | 扩展宿主（任选其一调试） |
| TypeScript | 由依赖提供 | 无需全局安装 |

## 2. 快速开始

```bash
cd search-dispatch
npm install
npm run compile      # 一次性编译
npm run watch        # 开发期间增量编译
```

编译产物输出到 `dist/`，入口为 `dist/extension.js`（与 `package.json` 的 `main` 对应）。

## 3. 目录结构

```text
search-dispatch/
├── .vscode/                 # 调试与任务配置
│   ├── launch.json          # F5 启动扩展开发宿主
│   ├── tasks.json           # 编译任务
│   └── extensions.json      # 推荐扩展
├── docs/
│   └── DEVELOPMENT.md       # 本文件
├── media/                   # Webview 静态资源
│   ├── settings.css
│   └── settings.js
├── resources/
│   ├── icon.svg             # 活动栏图标（单色）
│   └── icon.png             # 扩展图标（128x128）
├── src/
│   ├── extension.ts         # 入口：装配模块、注册命令与侧边栏视图
│   ├── constants.ts         # 命令 ID、配置键
│   ├── types.ts             # 共享类型定义
│   ├── logger.ts            # 统一日志输出
│   ├── config.ts            # 配置读写
│   ├── searchService.ts     # 搜索命令组装与执行
│   ├── presets.ts           # 收藏持久化
│   └── settingsViewProvider.ts  # 侧边栏 Webview
├── package.json
├── tsconfig.json
├── CHANGELOG.md
├── CONTRIBUTING.md
├── LICENSE
└── README.md
```

### 模块职责

| 模块 | 职责 | 对外依赖 |
| --- | --- | --- |
| `extension.ts` | 生命周期入口，装配全部模块 | 其他所有模块 |
| `config.ts` | 读取/写入 `searchDispatch.*` 配置 | `vscode` |
| `searchService.ts` | 组装 `workbench.action.findInFiles` / 搜索编辑器参数并执行 | `vscode` |
| `presets.ts` | 收藏增删查，存 `globalState` | `vscode` |
| `settingsViewProvider.ts` | 侧边栏状态与消息路由 | `vscode`、上述模块 |
| `media/settings.js` | 面板渲染与事件绑定 | 纯 DOM |

## 4. 开发规范

### 4.1 语言与风格

- 全部使用 **TypeScript**，开启 `strict`、`noUnusedLocals`、`noUnusedParameters`。
- 使用 ES Module 语法（`import` / `export`），编译目标 `ES2022`，模块格式 `commonjs`（VS Code 扩展标准）。
- 缩进 2 空格、LF 换行、文件末尾保留换行（见 `.editorconfig`）。
- 命名约定：类型 `PascalCase`，变量/函数 `camelCase`，常量 `UPPER_SNAKE_CASE`。

### 4.2 注释要求

- 每个模块文件顶部写明职责与关键约束。
- 导出的函数/类型使用 JSDoc 说明用途、参数与异常。
- 只在逻辑不直观处写行内注释，避免复述代码。

### 4.3 错误处理

- 来自 `vscode` 命令、文件系统调用的异常必须捕获或向上抛出，禁止静默吞异常。
- 用户可见的错误使用 `vscode.window.showErrorMessage`，技术细节写入 `logger`。

### 4.4 提交前自检

```bash
npm run compile      # 必须零错误
```

后续如引入 ESLint，可执行 `npm run lint`（当前未强制）。

## 5. 调试方法

### 5.1 扩展开发宿主

1. 用编辑器打开本目录；
2. 按 `F5`（或运行 `Run Extension` 配置）；
3. 会启动一个新的编辑器窗口，扩展在其中激活。

### 5.2 查看日志

命令面板执行 `Output: Focus on Output View`，选择输出通道 **Search Dispatch**。所有搜索执行与侧边栏消息处理都会记录时间戳。

### 5.3 调试 Webview

命令面板执行 `Developer: Open Webview Developer Tools`，可直接检查侧边栏 DOM 与控制台。

## 6. 打包与发布

```bash
npm run compile
npx vsce package
# 产出 search-dispatch-<version>.vsix
```

安装到编辑器：

```bash
code --install-extension search-dispatch-0.2.0.vsix
trae-cn --install-extension search-dispatch-0.2.0.vsix
```

发布前检查清单：

- [ ] `package.json` 的 `version` 已按语义化版本递增；
- [ ] `CHANGELOG.md` 已更新；
- [ ] `README.md` 的功能、参数、配置项与实际实现一致；
- [ ] `npm run compile` 零错误；
- [ ] 在至少两个 VS Code 系编辑器中手动验证搜索与侧边栏。

## 7. 设计说明

### 7.1 正则参数差异

- `workbench.action.findInFiles` 的参数名为 `isRegex`；
- 搜索编辑器输入模型使用 `isRegexp`。

两者不可混用，修改相关代码时请留意。
