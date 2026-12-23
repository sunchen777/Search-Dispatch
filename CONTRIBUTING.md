# 贡献指南

感谢你愿意为 Search Dispatch 做出贡献。本文说明代码提交规范与 PR 流程。

## 1. 行为准则

- 保持友善与尊重，针对问题而非个人。
- 提交前先搜索已有 Issue，避免重复。
- 对破坏性变更（修改 URI 参数、配置键）必须先在 Issue 中讨论。

## 2. 分支模型

| 分支 | 用途 |
| --- | --- |
| `main` | 稳定分支，随时可发布 |
| `feature/<简述>` | 新功能 |
| `fix/<简述>` | 缺陷修复 |
| `docs/<简述>` | 文档更新 |
| `chore/<简述>` | 构建、依赖、工具链 |

示例：`feature/uri-folder-param`、`fix/regex-flag-mapping`。

## 3. 提交规范

采用 [Conventional Commits](https://www.conventionalcommits.org/zh-hans/) 规范。

```text
<type>(<scope>): <subject>

<body>

<footer>
```

### 3.1 type 取值

| type | 说明 |
| --- | --- |
| `feat` | 新增功能 |
| `fix` | 修复缺陷 |
| `docs` | 文档变更 |
| `refactor` | 重构（不改变行为） |
| `perf` | 性能优化 |
| `test` | 测试相关 |
| `build` | 构建/依赖 |
| `chore` | 杂项 |

### 3.2 scope 建议

`uri`、`search`、`discovery`、`presets`、`webview`、`config`、`docs`。

### 3.3 示例

```text
feat(uri): support folder parameter to switch workspace

- 解析 folder 参数
- 与当前工作区不一致时暂存请求并切换窗口

Closes #12
```

```text
fix(search): map regex flag to isRegex for findInFiles
```

### 3.4 提交要求

- 一次提交只做一件事，避免混合重构与功能。
- 标题不超过 72 个字符，不以句号结尾。
- 描述使用中文或英文均可，但同一 PR 内保持一致。

## 4. 开发流程

1. Fork 本仓库并克隆到本地；
2. 基于 `main` 创建分支；
3. 完成开发与自测；
4. 提交前执行：

```bash
npm install
npm run compile          # 必须零错误
```

5. 推送分支并创建 Pull Request。

## 5. PR 要求

### 5.1 PR 描述模板

```markdown
## 变更内容
<!-- 一句话说明这个 PR 做了什么 -->

## 关联 Issue
Closes #<issue-number>

## 验证方式
<!-- 在哪些编辑器、用了什么 URI/操作验证 -->

- [ ] VS Code 验证通过
- [ ] Trae CN 验证通过

## 影响范围
<!-- 是否修改 URI 参数、配置键、发现文件结构 -->
```

### 5.2 评审关注点

- 是否破坏既有 URI 参数或配置键的兼容性；
- 是否引入了不必要的依赖；
- 异常是否被正确处理并记录日志；
- 是否更新了 README / CHANGELOG；
- TypeScript 是否保持 `strict` 且无 `any` 滥用。

### 5.3 合并条件

- 至少一名维护者 Approve；
- CI（如有）通过；
- 无未解决的 Review 意见；
- 使用 **Squash Merge** 保持主干历史整洁。

## 6. 文档要求

以下情况必须同步更新文档：

| 变更类型 | 需更新 |
| --- | --- |
| 新增/修改 URI 参数 | `README.md` 参数表 |
| 新增/修改配置项 | `README.md` 配置表、`package.json` 的 `contributes.configuration` |
| 新增命令 | `README.md` 命令表、`package.json` 的 `contributes.commands` |
| 发现文件结构变化 | `README.md`、`docs/DEVELOPMENT.md` |
| 版本发布 | `CHANGELOG.md` |

## 7. 报告问题

提交 Issue 时请附上：

- 编辑器名称与版本（例如 Trae CN 3.4.25）；
- 插件版本；
- 复现步骤与使用的 URI（关键字可脱敏）；
- 「Search Dispatch」输出通道中的相关日志。
