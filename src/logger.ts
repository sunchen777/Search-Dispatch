/**
 * 统一日志输出。
 *
 * 使用单一 OutputChannel，避免散落的 console.log；
 * 所有模块通过 log() 记录，便于用户反馈问题时导出日志。
 */
import * as vscode from 'vscode';

let channel: vscode.OutputChannel | undefined;

/** 初始化日志通道（幂等）。 */
export function initLogger(): vscode.OutputChannel {
  if (!channel) {
    channel = vscode.window.createOutputChannel('Search Dispatch');
  }
  return channel;
}

/** 写入一条日志。 */
export function log(message: string): void {
  channel?.appendLine(`[${new Date().toISOString()}] ${message}`);
}

/** 显示日志面板。 */
export function showLog(): void {
  channel?.show(true);
}

/** 释放日志通道。 */
export function disposeLogger(): void {
  channel?.dispose();
  channel = undefined;
}
