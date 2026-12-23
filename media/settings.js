// @ts-check
/**
 * Search Dispatch 侧边栏 Webview 前端逻辑。
 *
 * 设计要点：
 *  - 不引入任何框架，使用原生 DOM API；
 *  - 所有交互通过 postMessage 与扩展通信；
 *  - 折叠状态由扩展持久化（globalState），刷新/重启后保留；
 *  - 所有"动作型"操作统一走 300ms 防抖 + busy 锁，避免重复触发；
 *  - 渲染时只更新展示型元素，不覆盖用户正在输入的搜索表单。
 *
 * @typedef {Object} SearchPreset
 * @property {string} id
 * @property {string} label
 * @property {string} query
 * @property {boolean} caseSensitive
 * @property {boolean} wholeWord
 * @property {boolean} regex
 * @property {string} [filesToInclude]
 * @property {string} [filesToExclude]
 *
 * @typedef {Object} SettingsViewState
 * @property {{caseSensitive: boolean, wholeWord: boolean, regex: boolean, openInEditor: boolean, triggerSearch: boolean}} defaults
 * @property {SearchPreset[]} presets
 * @property {Record<string, boolean>} sections
 */
(function () {
  const vscode = acquireVsCodeApi();

  /** 动作防抖窗口（毫秒）。 */
  const DEBOUNCE_MS = 300;

  /** 动作执行后的按钮锁定时长（毫秒）。 */
  const BUSY_MS = 800;

  /** 本地 UI 状态（不参与持久化）。 */
  const ui = {
    /** @type {Record<string, boolean>} */
    collapsed: {},
    busy: false,
    lastActionAt: 0,
    formInitialized: false,
  };

  /**
   * 按 id 获取元素。
   * @param {string} id
   * @returns {HTMLElement | null}
   */
  function el(id) {
    return document.getElementById(id);
  }

  /**
   * 向扩展发送消息。
   * @param {string} type
   * @param {Record<string, unknown>} [payload]
   */
  function post(type, payload) {
    vscode.postMessage(Object.assign({ type: type }, payload || {}));
  }

  /**
   * 读取输入框内容。
   * @param {string} id
   * @returns {string}
   */
  function readValue(id) {
    const node = /** @type {HTMLInputElement | null} */ (el(id));
    return node ? node.value : '';
  }

  /**
   * 读取 toggle 按钮状态。
   * @param {string} id
   * @returns {boolean}
   */
  function readToggle(id) {
    const node = el(id);
    return node ? node.getAttribute('aria-pressed') === 'true' : false;
  }

  /**
   * 设置 toggle 按钮状态。
   * @param {string} id
   * @param {boolean} value
   */
  function setToggle(id, value) {
    const node = el(id);
    if (node) {
      node.setAttribute('aria-pressed', value ? 'true' : 'false');
    }
  }

  /**
   * 读取复选框状态。
   * @param {string} id
   * @returns {boolean}
   */
  function isChecked(id) {
    const node = /** @type {HTMLInputElement | null} */ (el(id));
    return node ? node.checked : false;
  }

  /**
   * 设置复选框状态（值相同时不写入，避免干扰用户操作）。
   * @param {string} id
   * @param {boolean} value
   */
  function setChecked(id, value) {
    const node = /** @type {HTMLInputElement | null} */ (el(id));
    if (node && node.checked !== Boolean(value)) {
      node.checked = Boolean(value);
    }
  }

  /**
   * 防抖闸门：同一个防抖窗口内只允许一次动作。
   * @returns {boolean} 是否允许执行
   */
  function allowAction() {
    if (ui.busy) {
      return false;
    }
    const now = Date.now();
    if (now - ui.lastActionAt < DEBOUNCE_MS) {
      return false;
    }
    ui.lastActionAt = now;
    return true;
  }

  /**
   * 设置忙碌状态（锁定动作按钮）。
   * @param {boolean} busy
   */
  function setBusy(busy) {
    ui.busy = busy;
    const ids = ['btnSearchSidebar', 'btnSearchEditor', 'btnAddPreset'];
    ids.forEach(function (id) {
      const node = /** @type {HTMLButtonElement | null} */ (el(id));
      if (node) {
        node.disabled = busy;
      }
    });
  }

  /**
   * 应用折叠状态到 DOM。
   * @param {Record<string, boolean>} sections
   */
  function applyCollapsed(sections) {
    const nodes = document.querySelectorAll('[data-section]');
    for (let index = 0; index < nodes.length; index += 1) {
      const section = /** @type {HTMLElement} */ (nodes[index]);
      const id = section.getAttribute('data-section') || '';
      const collapsed = Boolean(sections[id]);
      section.classList.toggle('collapsed', collapsed);
      const header = section.querySelector('[data-section-toggle]');
      if (header) {
        header.setAttribute('aria-expanded', collapsed ? 'false' : 'true');
      }
    }
  }

  /**
   * 切换某个模块的折叠状态并通知扩展持久化。
   * @param {string} id
   */
  function toggleSection(id) {
    if (!id) {
      return;
    }
    const section = document.querySelector('[data-section="' + id + '"]');
    if (!section) {
      return;
    }
    const collapsed = !section.classList.contains('collapsed');
    section.classList.toggle('collapsed', collapsed);
    const header = section.querySelector('[data-section-toggle]');
    if (header) {
      header.setAttribute('aria-expanded', collapsed ? 'false' : 'true');
    }
    ui.collapsed[id] = collapsed;
    post('toggleSection', { id: id, collapsed: collapsed });
  }

  /**
   * 执行收藏项。
   * @param {string} id
   */
  function runPreset(id) {
    if (!allowAction()) {
      return;
    }
    setBusy(true);
    post('runPreset', { id: id });
    setTimeout(function () {
      setBusy(false);
    }, BUSY_MS);
  }

  /**
   * 渲染收藏列表。
   * @param {SearchPreset[]} presets
   */
  function renderPresets(presets) {
    const list = el('presetList');
    const count = el('presetCount');
    if (count) {
      count.textContent = presets.length > 0 ? String(presets.length) : '';
    }
    if (!list) {
      return;
    }
    list.textContent = '';

    if (presets.length === 0) {
      const empty = document.createElement('li');
      empty.className = 'preset-empty';
      empty.textContent = '暂无收藏，先在上方搜索后点击「加入收藏」';
      list.appendChild(empty);
      return;
    }

    presets.forEach(function (preset) {
      const item = document.createElement('li');
      item.className = 'preset-item';
      item.title = preset.query;
      item.tabIndex = 0;

      const label = document.createElement('span');
      label.className = 'preset-label';
      label.textContent = preset.label;

      const flagsText = [
        preset.caseSensitive ? 'Aa' : '',
        preset.wholeWord ? 'ab' : '',
        preset.regex ? '.*' : '',
      ]
        .filter(Boolean)
        .join(' ');

      item.appendChild(label);

      if (flagsText) {
        const flags = document.createElement('span');
        flags.className = 'preset-flags';
        flags.textContent = flagsText;
        item.appendChild(flags);
      }

      const removeButton = document.createElement('button');
      removeButton.type = 'button';
      removeButton.className = 'preset-delete';
      removeButton.title = '删除收藏';
      removeButton.textContent = '✕';
      removeButton.addEventListener('click', function (event) {
        event.stopPropagation();
        if (!allowAction()) {
          return;
        }
        post('removePreset', { id: preset.id });
      });
      item.appendChild(removeButton);

      item.addEventListener('click', function () {
        runPreset(preset.id);
      });
      item.addEventListener('keydown', function (event) {
        if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault();
          runPreset(preset.id);
        }
      });

      list.appendChild(item);
    });
  }

  /**
   * 渲染面板。
   * @param {SettingsViewState} snapshot
   */
  function render(snapshot) {
    setChecked('optCaseSensitive', snapshot.defaults.caseSensitive);
    setChecked('optWholeWord', snapshot.defaults.wholeWord);
    setChecked('optRegex', snapshot.defaults.regex);
    setChecked('optOpenInEditor', snapshot.defaults.openInEditor);
    setChecked('optTriggerSearch', snapshot.defaults.triggerSearch);

    // 搜索表单的开关只在首次渲染时使用默认值，之后保留用户当前选择。
    if (!ui.formInitialized) {
      setToggle('runCase', snapshot.defaults.caseSensitive);
      setToggle('runWhole', snapshot.defaults.wholeWord);
      setToggle('runRegex', snapshot.defaults.regex);
      ui.formInitialized = true;
    }

    renderPresets(snapshot.presets);

    // 合并折叠状态：本地最新操作优先，避免异步保存期间的状态回跳。
    ui.collapsed = Object.assign({}, snapshot.sections || {}, ui.collapsed);
    applyCollapsed(ui.collapsed);
  }

  /**
   * 发起搜索。
   * @param {'sidebar' | 'editor'} target
   */
  function submitSearch(target) {
    if (!allowAction()) {
      return;
    }
    const query = readValue('searchQuery').trim();
    if (!query) {
      const input = /** @type {HTMLInputElement | null} */ (el('searchQuery'));
      if (input) {
        input.focus();
      }
      return;
    }
    setBusy(true);
    post('runSearch', {
      target: target,
      query: query,
      caseSensitive: readToggle('runCase'),
      wholeWord: readToggle('runWhole'),
      regex: readToggle('runRegex'),
      filesToInclude: readValue('searchInclude'),
      filesToExclude: readValue('searchExclude'),
    });
    setTimeout(function () {
      setBusy(false);
    }, BUSY_MS);
  }

  /** 把当前表单加入收藏。 */
  function submitAddPreset() {
    if (!allowAction()) {
      return;
    }
    const query = readValue('searchQuery').trim();
    if (!query) {
      const input = /** @type {HTMLInputElement | null} */ (el('searchQuery'));
      if (input) {
        input.focus();
      }
      return;
    }
    post('addPreset', {
      label: query,
      query: query,
      caseSensitive: readToggle('runCase'),
      wholeWord: readToggle('runWhole'),
      regex: readToggle('runRegex'),
      filesToInclude: readValue('searchInclude'),
      filesToExclude: readValue('searchExclude'),
    });
  }

  /** 绑定界面事件（只执行一次）。 */
  function bindEvents() {
    // 模块折叠
    const headers = document.querySelectorAll('[data-section-toggle]');
    for (let index = 0; index < headers.length; index += 1) {
      const header = /** @type {HTMLElement} */ (headers[index]);
      header.addEventListener('click', function () {
        toggleSection(header.getAttribute('data-section-toggle') || '');
      });
    }

    // 搜索选项开关（Aa / ab / .*）
    ['runCase', 'runWhole', 'runRegex'].forEach(function (id) {
      const button = el(id);
      if (button) {
        button.addEventListener('click', function () {
          const pressed = button.getAttribute('aria-pressed') === 'true';
          button.setAttribute('aria-pressed', pressed ? 'false' : 'true');
        });
      }
    });

    // 三个动作按钮
    const searchSidebar = el('btnSearchSidebar');
    if (searchSidebar) {
      searchSidebar.addEventListener('click', function () {
        submitSearch('sidebar');
      });
    }

    const searchEditor = el('btnSearchEditor');
    if (searchEditor) {
      searchEditor.addEventListener('click', function () {
        submitSearch('editor');
      });
    }

    const addPreset = el('btnAddPreset');
    if (addPreset) {
      addPreset.addEventListener('click', submitAddPreset);
    }

    // 搜索框回车 = 在编辑器搜索
    const searchQuery = /** @type {HTMLInputElement | null} */ (el('searchQuery'));
    if (searchQuery) {
      searchQuery.addEventListener('keydown', function (event) {
        if (event.key === 'Enter') {
          event.preventDefault();
          submitSearch('editor');
        }
      });
    }

    // 收藏操作
    const clearPresets = el('btnClearPresets');
    if (clearPresets) {
      clearPresets.addEventListener('click', function () {
        if (!allowAction()) {
          return;
        }
        post('clearPresets');
      });
    }

    const saveDefaults = el('btnSaveDefaults');
    if (saveDefaults) {
      saveDefaults.addEventListener('click', function () {
        post('saveDefaults', {
          caseSensitive: isChecked('optCaseSensitive'),
          wholeWord: isChecked('optWholeWord'),
          regex: isChecked('optRegex'),
          openInEditor: isChecked('optOpenInEditor'),
          triggerSearch: isChecked('optTriggerSearch'),
        });
      });
    }
  }

  window.addEventListener('message', function (event) {
    const message = event.data;
    if (message && message.type === 'state') {
      render(message.payload);
    }
  });

  document.addEventListener('DOMContentLoaded', function () {
    bindEvents();
    post('ready');
  });
})();
