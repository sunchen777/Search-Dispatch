/**
 * 插件共享类型定义。
 *
 * 这里只放纯数据结构，避免引入 vscode 之外的运行时依赖，
 * 便于在 Webview、搜索服务等模块之间复用。
 */

/** 三个搜索开关。 */
export interface SearchOptions {
  /** 区分大小写（findInFiles 参数 isCaseSensitive）。 */
  caseSensitive: boolean;
  /** 全字匹配（findInFiles 参数 matchWholeWord）。 */
  wholeWord: boolean;
  /** 使用正则表达式（findInFiles 参数 isRegex）。 */
  regex: boolean;
}

/** 一次搜索请求。 */
export interface SearchRequest extends SearchOptions {
  /** 搜索关键字，必填。 */
  query: string;
  /** 包含的文件/目录（对应搜索面板的「文件包含」）。 */
  filesToInclude?: string;
  /** 排除的文件/目录（对应搜索面板的「文件排除」）。 */
  filesToExclude?: string;
  /** 搜索完成后是否自动执行「在编辑器中打开」。 */
  openInEditor?: boolean;
  /** 是否立即执行搜索（false 时只填充关键字）。 */
  triggerSearch?: boolean;
}

/** 用户收藏的搜索词。 */
export interface SearchPreset extends SearchOptions {
  /** 稳定唯一标识。 */
  id: string;
  /** 展示名称。 */
  label: string;
  /** 搜索关键字。 */
  query: string;
  filesToInclude?: string;
  filesToExclude?: string;
}

/** 侧边栏视图渲染所需的状态快照。 */
export interface SettingsViewState {
  defaults: SearchOptions & { openInEditor: boolean; triggerSearch: boolean };
  presets: SearchPreset[];
  /** 各功能模块的折叠状态，key 为模块 id，value 为是否折叠。 */
  sections: Record<string, boolean>;
}
