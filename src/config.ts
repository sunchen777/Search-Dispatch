/**
 * 配置读取与写入。
 *
 * 统一封装 vscode.workspace.getConfiguration，避免各模块直接拼配置键。
 */
import * as vscode from 'vscode';
import { CONFIG_KEYS, CONFIG_SECTION } from './constants';
import type { SearchOptions } from './types';

/** 读取布尔配置。 */
function readBoolean(key: string, fallback: boolean): boolean {
  return vscode.workspace.getConfiguration(CONFIG_SECTION).get<boolean>(key, fallback);
}

/** 三个默认搜索开关。 */
export function getDefaultOptions(): SearchOptions {
  return {
    caseSensitive: readBoolean(CONFIG_KEYS.defaultCaseSensitive, false),
    wholeWord: readBoolean(CONFIG_KEYS.defaultWholeWord, false),
    regex: readBoolean(CONFIG_KEYS.defaultRegex, false),
  };
}

/** 搜索后是否自动在编辑器中打开。 */
export function isOpenInEditorEnabled(): boolean {
  return readBoolean(CONFIG_KEYS.openInEditor, false);
}

/** 是否立即执行搜索。 */
export function isTriggerSearchEnabled(): boolean {
  return readBoolean(CONFIG_KEYS.triggerSearch, true);
}

/** 批量更新默认设置（写入用户级 settings.json）。 */
export async function updateDefaults(
  patch: Partial<SearchOptions & { openInEditor: boolean; triggerSearch: boolean }>
): Promise<void> {
  const configuration = vscode.workspace.getConfiguration(CONFIG_SECTION);

  if (typeof patch.caseSensitive === 'boolean') {
    await configuration.update(CONFIG_KEYS.defaultCaseSensitive, patch.caseSensitive, vscode.ConfigurationTarget.Global);
  }
  if (typeof patch.wholeWord === 'boolean') {
    await configuration.update(CONFIG_KEYS.defaultWholeWord, patch.wholeWord, vscode.ConfigurationTarget.Global);
  }
  if (typeof patch.regex === 'boolean') {
    await configuration.update(CONFIG_KEYS.defaultRegex, patch.regex, vscode.ConfigurationTarget.Global);
  }
  if (typeof patch.openInEditor === 'boolean') {
    await configuration.update(CONFIG_KEYS.openInEditor, patch.openInEditor, vscode.ConfigurationTarget.Global);
  }
  if (typeof patch.triggerSearch === 'boolean') {
    await configuration.update(CONFIG_KEYS.triggerSearch, patch.triggerSearch, vscode.ConfigurationTarget.Global);
  }
}
