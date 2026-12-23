/**
 * 侧边栏 Webview 设置面板。
 *
 * 面板职责：
 *  1. 立即搜索：侧边栏搜索 / 编辑器搜索 / 加入收藏；
 *  2. 收藏列表（全局持久化、独立滚动、点击即搜）；
 *  3. 配置三个搜索开关的默认值。
 *
 * 交互约束：
 *  - 每个模块支持折叠/展开，状态写入 globalState，重启后保留；
 *  - 所有渲染逻辑位于 media/settings.js，本文件只负责状态与消息处理；
 *  - 消息处理带幂等保护，重复消息不会产生冲突。
 */
import * as vscode from 'vscode';
import {
  getDefaultOptions,
  isOpenInEditorEnabled,
  isTriggerSearchEnabled,
  updateDefaults,
} from './config';
import { VIEW_ID } from './constants';
import { log } from './logger';
import type { PresetStore } from './presets';
import { executeSearch, executeSearchInEditor } from './searchService';
import type { SearchOptions, SettingsViewState } from './types';

/** 折叠状态存储键。 */
const SECTIONS_KEY = 'searchDispatch.uiSections';

/** 面板依赖。 */
export interface SettingsViewDeps {
  presets: PresetStore;
}

/** 把任意值转为布尔。 */
function asBoolean(value: unknown): boolean {
  return value === true;
}

/** 把任意值转为字符串。 */
function asString(value: unknown): string {
  return typeof value === 'string' ? value : '';
}

/** 生成 Webview 用的随机 nonce。 */
function createNonce(): string {
  const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
  let result = '';
  for (let index = 0; index < 32; index += 1) {
    result += alphabet.charAt(Math.floor(Math.random() * alphabet.length));
  }
  return result;
}

/** 从消息中提取三个搜索开关。 */
function readOptions(message: Record<string, unknown>): SearchOptions {
  return {
    caseSensitive: asBoolean(message['caseSensitive']),
    wholeWord: asBoolean(message['wholeWord']),
    regex: asBoolean(message['regex']),
  };
}

/** 折叠标题的箭头图标。 */
const CHEVRON_SVG =
  '<svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true">' +
  '<path d="M4.5 6.5L8 10l3.5-3.5" fill="none" stroke="currentColor" stroke-width="1.4" ' +
  'stroke-linecap="round" stroke-linejoin="round"/></svg>';

/** 侧边栏设置面板的 WebviewViewProvider 实现。 */
export class SettingsViewProvider implements vscode.WebviewViewProvider {
  /** 视图 ID，需与 package.json 中 contributes.views 的 id 保持一致。 */
  public static readonly viewType = VIEW_ID;

  private view: vscode.WebviewView | undefined;

  /** 消息串行队列：保证 Webview 连续发来的消息按顺序处理，避免状态写入竞态。 */
  private messageQueue: Promise<void> = Promise.resolve();

  constructor(
    private readonly context: vscode.ExtensionContext,
    private readonly deps: SettingsViewDeps
  ) {}

  /** Webview 视图解析回调。 */
  public resolveWebviewView(view: vscode.WebviewView): void {
    this.view = view;
    view.webview.options = {
      enableScripts: true,
      localResourceRoots: [vscode.Uri.joinPath(this.context.extensionUri, 'media')],
    };
    view.webview.html = this.renderHtml(view.webview);
    view.webview.onDidReceiveMessage((message: unknown) => {
      this.messageQueue = this.messageQueue
        .then(() => this.handleMessage(message))
        .catch((error: unknown) => {
          log(`处理 Webview 消息失败：${error instanceof Error ? error.message : String(error)}`);
        });
    });
  }

  /** 把最新状态推送给 Webview。 */
  public async pushState(): Promise<void> {
    if (!this.view) {
      return;
    }
    await this.view.webview.postMessage({ type: 'state', payload: this.buildState() });
  }

  /** 组装视图状态。 */
  private buildState(): SettingsViewState {
    const defaults = {
      ...getDefaultOptions(),
      openInEditor: isOpenInEditorEnabled(),
      triggerSearch: isTriggerSearchEnabled(),
    };

    return {
      defaults,
      presets: this.deps.presets.list(),
      sections: this.context.globalState.get<Record<string, boolean>>(SECTIONS_KEY, {}),
    };
  }

  /** 处理来自 Webview 的消息。 */
  private async handleMessage(raw: unknown): Promise<void> {
    if (!raw || typeof raw !== 'object') {
      return;
    }
    const message = raw as Record<string, unknown>;
    const type = asString(message['type']);

    switch (type) {
      case 'ready':
        await this.pushState();
        break;

      case 'toggleSection': {
        const id = asString(message['id']);
        if (!id) {
          break;
        }
        const current = this.context.globalState.get<Record<string, boolean>>(SECTIONS_KEY, {});
        const next = { ...current, [id]: asBoolean(message['collapsed']) };
        await this.context.globalState.update(SECTIONS_KEY, next);
        break;
      }

      case 'runSearch': {
        const query = asString(message['query']);
        if (!query.trim()) {
          void vscode.window.showWarningMessage('搜索内容不能为空');
          break;
        }
        const target = asString(message['target']) === 'editor' ? 'editor' : 'sidebar';
        await this.runSearch(
          {
            query,
            ...readOptions(message),
            filesToInclude: asString(message['filesToInclude']),
            filesToExclude: asString(message['filesToExclude']),
          },
          target
        );
        break;
      }

      case 'saveDefaults': {
        await updateDefaults({
          ...readOptions(message),
          openInEditor: asBoolean(message['openInEditor']),
          triggerSearch: asBoolean(message['triggerSearch']),
        });
        await this.pushState();
        void vscode.window.setStatusBarMessage('默认设置已保存', 2000);
        break;
      }

      case 'addPreset': {
        const query = asString(message['query']);
        if (!query.trim()) {
          void vscode.window.showWarningMessage('收藏的搜索内容不能为空');
          break;
        }
        await this.deps.presets.add({
          label: asString(message['label']) || query,
          query,
          ...readOptions(message),
          filesToInclude: asString(message['filesToInclude']),
          filesToExclude: asString(message['filesToExclude']),
        });
        await this.pushState();
        void vscode.window.setStatusBarMessage('已加入收藏', 2000);
        break;
      }

      case 'removePreset': {
        await this.deps.presets.remove(asString(message['id']));
        await this.pushState();
        break;
      }

      case 'clearPresets': {
        await this.deps.presets.clear();
        await this.pushState();
        break;
      }

      case 'runPreset': {
        const preset = this.deps.presets.list().find((item) => item.id === asString(message['id']));
        if (preset) {
          await this.runSearch(
            {
              query: preset.query,
              caseSensitive: preset.caseSensitive,
              wholeWord: preset.wholeWord,
              regex: preset.regex,
              filesToInclude: preset.filesToInclude,
              filesToExclude: preset.filesToExclude,
            },
            'editor'
          );
        }
        break;
      }

      default:
        log(`未知的 Webview 消息：${type}`);
        break;
    }
  }

  /**
   * 执行搜索。
   * @param target 'sidebar' 走搜索面板；'editor' 每次新建独立的搜索编辑器实例。
   */
  private async runSearch(
    request: {
      query: string;
      caseSensitive: boolean;
      wholeWord: boolean;
      regex: boolean;
      filesToInclude?: string;
      filesToExclude?: string;
    },
    target: 'sidebar' | 'editor'
  ): Promise<void> {
    try {
      if (target === 'editor') {
        await executeSearchInEditor(request);
      } else {
        await executeSearch({ ...request, openInEditor: false, triggerSearch: true });
      }
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      log(`搜索失败：${message}`);
      void vscode.window.showErrorMessage(`Search Dispatch：${message}`);
    }
  }

  /** 生成 Webview HTML。 */
  private renderHtml(webview: vscode.Webview): string {
    const nonce = createNonce();
    const styleUri = webview.asWebviewUri(vscode.Uri.joinPath(this.context.extensionUri, 'media', 'settings.css'));
    const scriptUri = webview.asWebviewUri(vscode.Uri.joinPath(this.context.extensionUri, 'media', 'settings.js'));
    const csp = [
      "default-src 'none'",
      `style-src ${webview.cspSource}`,
      `script-src 'nonce-${nonce}'`,
      `img-src ${webview.cspSource} data:`,
      `font-src ${webview.cspSource}`,
    ].join('; ');

    return `<!DOCTYPE html>
<html lang="zh-CN">
<head>
  <meta charset="UTF-8" />
  <meta http-equiv="Content-Security-Policy" content="${csp}" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <link rel="stylesheet" href="${styleUri}" />
  <title>Search Dispatch</title>
</head>
<body>

  <!-- 1. 立即搜索 -->
  <section class="section" data-section="search">
    <button type="button" class="section-header" data-section-toggle="search" aria-expanded="true">
      <span class="chevron">${CHEVRON_SVG}</span>
      <span class="section-title">立即搜索</span>
    </button>
    <div class="section-body">
      <div class="section-inner">
        <div class="search-box">
          <input type="text" id="searchQuery" placeholder="搜索内容" spellcheck="false" autocomplete="off" />
          <div class="search-options">
            <button type="button" class="option-toggle" id="runCase" title="区分大小写" aria-pressed="false">Aa</button>
            <button type="button" class="option-toggle" id="runWhole" title="全字匹配" aria-pressed="false">ab</button>
            <button type="button" class="option-toggle" id="runRegex" title="使用正则表达式" aria-pressed="false">.*</button>
          </div>
        </div>
        <div class="fields">
          <input type="text" id="searchInclude" placeholder="文件包含（例如 D:/logs/**）" spellcheck="false" autocomplete="off" />
          <input type="text" id="searchExclude" placeholder="文件排除（例如 node_modules）" spellcheck="false" autocomplete="off" />
        </div>
        <div class="button-row">
          <button type="button" id="btnSearchSidebar" class="btn secondary">在侧边栏搜索</button>
          <button type="button" id="btnSearchEditor" class="btn primary">在编辑器搜索</button>
          <button type="button" id="btnAddPreset" class="btn secondary">加入收藏</button>
        </div>
      </div>
    </div>
  </section>

  <!-- 2. 收藏 -->
  <section class="section" data-section="presets">
    <button type="button" class="section-header" data-section-toggle="presets" aria-expanded="true">
      <span class="chevron">${CHEVRON_SVG}</span>
      <span class="section-title">收藏</span>
      <span class="section-count" id="presetCount"></span>
    </button>
    <div class="section-body">
      <div class="section-inner">
        <ul id="presetList" class="preset-list"></ul>
        <div class="button-row">
          <button type="button" id="btnClearPresets" class="btn secondary">清空收藏</button>
        </div>
      </div>
    </div>
  </section>

  <!-- 3. 默认搜索选项 -->
  <section class="section" data-section="defaults">
    <button type="button" class="section-header" data-section-toggle="defaults" aria-expanded="true">
      <span class="chevron">${CHEVRON_SVG}</span>
      <span class="section-title">默认搜索选项</span>
    </button>
    <div class="section-body">
      <div class="section-inner">
        <label class="check"><input type="checkbox" id="optCaseSensitive" /> 区分大小写</label>
        <label class="check"><input type="checkbox" id="optWholeWord" /> 全字匹配</label>
        <label class="check"><input type="checkbox" id="optRegex" /> 使用正则表达式</label>
        <label class="check"><input type="checkbox" id="optOpenInEditor" /> 搜索时在编辑器中打开</label>
        <label class="check"><input type="checkbox" id="optTriggerSearch" /> 搜索时立即执行搜索</label>
        <div class="button-row">
          <button type="button" id="btnSaveDefaults" class="btn primary">保存默认设置</button>
        </div>
      </div>
    </div>
  </section>

  <script nonce="${nonce}" src="${scriptUri}"></script>
</body>
</html>`;
  }
}
