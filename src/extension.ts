/**
 * 插件入口。
 *
 * 负责装配各模块并注册命令与侧边栏视图。
 */
import * as vscode from 'vscode';
import { getDefaultOptions, isOpenInEditorEnabled, isTriggerSearchEnabled } from './config';
import { COMMAND_IDS, CONFIG_SECTION } from './constants';
import { disposeLogger, initLogger, log } from './logger';
import { PresetStore } from './presets';
import { executeSearch } from './searchService';
import { SettingsViewProvider } from './settingsViewProvider';

/**
 * 插件激活。
 */
export function activate(context: vscode.ExtensionContext): void {
  initLogger();
  log(`激活 Search Dispatch，编辑器=${vscode.env.appName}`);

  const presets = new PresetStore(context);
  const provider = new SettingsViewProvider(context, { presets });

  context.subscriptions.push(
    vscode.window.registerWebviewViewProvider(SettingsViewProvider.viewType, provider, {
      webviewOptions: { retainContextWhenHidden: true },
    }),
    vscode.commands.registerCommand(COMMAND_IDS.search, async () => {
      await runSearchFromInput(provider);
    }),
    vscode.commands.registerCommand(COMMAND_IDS.searchPreset, async () => {
      await runSearchFromPreset(presets);
    }),
    vscode.commands.registerCommand(COMMAND_IDS.openSettings, async () => {
      await vscode.commands.executeCommand(`${SettingsViewProvider.viewType}.focus`);
    }),
    vscode.workspace.onDidChangeConfiguration((event) => {
      if (event.affectsConfiguration(CONFIG_SECTION)) {
        void provider.pushState();
      }
    })
  );
}

/**
 * 插件停用。
 */
export function deactivate(): void {
  log('停用 Search Dispatch');
  disposeLogger();
}

/** 命令：弹出输入框并搜索。 */
async function runSearchFromInput(provider: SettingsViewProvider): Promise<void> {
  const query = await vscode.window.showInputBox({
    prompt: '输入要全局搜索的内容',
    placeHolder: '关键字',
    ignoreFocusOut: true,
  });
  if (!query) {
    return;
  }
  await executeSearch({
    query,
    ...getDefaultOptions(),
    openInEditor: isOpenInEditorEnabled(),
    triggerSearch: isTriggerSearchEnabled(),
  });
  await provider.pushState();
}

/** 命令：从收藏中选择并搜索。 */
async function runSearchFromPreset(presets: PresetStore): Promise<void> {
  const list = presets.list();
  if (list.length === 0) {
    void vscode.window.showInformationMessage('还没有收藏，请先在侧边栏添加。');
    return;
  }

  const items = list.map((preset) => {
    const flags = [
      preset.caseSensitive ? 'Aa' : '',
      preset.wholeWord ? 'ab' : '',
      preset.regex ? '.*' : '',
    ].filter(Boolean);
    return {
      label: preset.label,
      description: flags.length > 0 ? flags.join(' ') : undefined,
      detail: preset.query,
      preset,
    };
  });

  const picked = await vscode.window.showQuickPick(items, { placeHolder: '选择要执行的收藏搜索' });
  if (!picked) {
    return;
  }

  await executeSearch({
    query: picked.preset.query,
    caseSensitive: picked.preset.caseSensitive,
    wholeWord: picked.preset.wholeWord,
    regex: picked.preset.regex,
    filesToInclude: picked.preset.filesToInclude,
    filesToExclude: picked.preset.filesToExclude,
    openInEditor: isOpenInEditorEnabled(),
    triggerSearch: isTriggerSearchEnabled(),
  });
}
