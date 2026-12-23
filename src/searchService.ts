/**
 * 搜索执行服务。
 *
 * 负责把内部的 SearchRequest 转换为 VS Code 内置命令
 * `workbench.action.findInFiles` 的参数，并可选地在搜索完成后
 * 执行 `search.action.openNewEditorFromView`（即搜索面板上的
 * 「在编辑器中打开」按钮）。
 *
 * 说明：参数名与 VS Code 3.x/1.8x 内置命令 schema 保持一致，
 * 其中正则字段在 findInFiles 中为 isRegex。
 */
import * as vscode from 'vscode';
import { log } from './logger';
import type { SearchRequest } from './types';

/** `workbench.action.findInFiles` 的参数结构。 */
export interface FindInFilesArgs {
  query: string;
  filesToInclude: string;
  filesToExclude: string;
  isCaseSensitive: boolean;
  matchWholeWord: boolean;
  isRegex: boolean;
  triggerSearch: boolean;
}

/** 延迟工具函数。 */
function delay(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/** 把 SearchRequest 转换成 findInFiles 参数。 */
export function buildFindInFilesArgs(request: SearchRequest): FindInFilesArgs {
  return {
    query: request.query.trim(),
    filesToInclude: request.filesToInclude?.trim() ?? '',
    filesToExclude: request.filesToExclude?.trim() ?? '',
    isCaseSensitive: request.caseSensitive,
    matchWholeWord: request.wholeWord,
    isRegex: request.regex,
    triggerSearch: request.triggerSearch !== false,
  };
}

/**
 * 执行一次全局搜索。
 * @throws 当关键字为空或命令执行失败时抛出。
 */
export async function executeSearch(request: SearchRequest): Promise<void> {
  const query = request.query?.trim();
  if (!query) {
    throw new Error('搜索内容不能为空');
  }

  const normalized: SearchRequest = { ...request, query };
  const args = buildFindInFilesArgs(normalized);
  log(`执行搜索 query=${JSON.stringify(query)} case=${args.isCaseSensitive} word=${args.matchWholeWord} regex=${args.isRegex}`);

  await vscode.commands.executeCommand('workbench.action.findInFiles', args);

  if (request.openInEditor) {
    // 等待搜索视图完成渲染，否则「在编辑器中打开」可能取不到当前查询。
    await delay(500);
    await vscode.commands.executeCommand('search.action.openNewEditorFromView');
    log('已执行「在编辑器中打开」');
  }
}

/** 搜索编辑器（「在编辑器中打开」）的参数结构。正则字段为 isRegexp。 */
export interface SearchEditorArgs {
  query: string;
  filesToInclude: string;
  filesToExclude: string;
  isCaseSensitive: boolean;
  matchWholeWord: boolean;
  isRegexp: boolean;
  showIncludesExcludes: boolean;
  location: 'reuse' | 'new' | 'side';
  triggerSearch: boolean;
}

/** 把 SearchRequest 转换成搜索编辑器参数。 */
export function buildSearchEditorArgs(request: SearchRequest): SearchEditorArgs {
  const filesToInclude = request.filesToInclude?.trim() ?? '';
  const filesToExclude = request.filesToExclude?.trim() ?? '';
  return {
    query: request.query.trim(),
    filesToInclude,
    filesToExclude,
    isCaseSensitive: request.caseSensitive,
    matchWholeWord: request.wholeWord,
    isRegexp: request.regex,
    showIncludesExcludes: Boolean(filesToInclude || filesToExclude),
    // 'new' 会跳过「复用已有搜索编辑器」分支，每次创建独立的搜索编辑器实例。
    location: 'new',
    triggerSearch: true,
  };
}

/**
 * 直接在搜索编辑器中执行搜索（即搜索面板上的「在编辑器中打开」）。
 *
 * 与 {@link executeSearch} 的区别：不经过侧边栏搜索视图，
 * 结果直接以搜索编辑器文档的形式呈现在编辑器区域。
 * 若当前编辑器不支持该命令，则回退到「搜索面板 + 在编辑器中打开」。
 */
export async function executeSearchInEditor(request: SearchRequest): Promise<void> {
  const query = request.query?.trim();
  if (!query) {
    throw new Error('搜索内容不能为空');
  }

  const normalized: SearchRequest = { ...request, query };
  const args = buildSearchEditorArgs(normalized);
  log(`在编辑器中搜索 query=${JSON.stringify(query)} case=${args.isCaseSensitive} word=${args.matchWholeWord} regex=${args.isRegexp}`);

  try {
    await vscode.commands.executeCommand('search.action.openNewEditor', args);
  } catch (error) {
    log(`打开搜索编辑器失败，回退到搜索面板：${error instanceof Error ? error.message : String(error)}`);
    await executeSearch({ ...normalized, openInEditor: true });
  }
}
