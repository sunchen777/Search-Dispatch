/**
 * 全局常量：配置分区、命令 ID、配置键名。
 */

/** settings.json 中的配置分区。 */
export const CONFIG_SECTION = 'searchDispatch';

/** 侧边栏 Webview 视图 ID（与 package.json 的 contributes.views 保持一致）。 */
export const VIEW_ID = 'searchDispatch.settings';

/** 命令 ID。 */
export const COMMAND_IDS = {
  search: 'searchDispatch.search',
  searchPreset: 'searchDispatch.searchPreset',
  openSettings: 'searchDispatch.openSettings',
} as const;

/** 配置键名。 */
export const CONFIG_KEYS = {
  defaultCaseSensitive: 'defaultCaseSensitive',
  defaultWholeWord: 'defaultWholeWord',
  defaultRegex: 'defaultRegex',
  openInEditor: 'openInEditor',
  triggerSearch: 'triggerSearch',
} as const;
