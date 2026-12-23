/**
 * 收藏搜索词持久化。
 *
 * 数据存放在扩展的 globalState 中（跨工作区共享），
 * 不写入 settings.json，避免污染用户配置。
 */
import * as vscode from 'vscode';
import type { SearchPreset } from './types';

const STORAGE_KEY = 'searchDispatch.presets';
const MAX_PRESETS = 50;

/** 生成短唯一 ID。 */
function createId(): string {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

/** 收藏存储。 */
export class PresetStore {
  constructor(private readonly context: vscode.ExtensionContext) {}

  /** 列出全部收藏（新添加的在前）。 */
  list(): SearchPreset[] {
    const raw = this.context.globalState.get<SearchPreset[]>(STORAGE_KEY, []);
    return Array.isArray(raw) ? raw : [];
  }

  /** 添加或更新一条收藏（相同 label + query 视为同一条）。 */
  async add(input: Omit<SearchPreset, 'id'>): Promise<SearchPreset> {
    const query = input.query.trim();
    if (!query) {
      throw new Error('收藏的搜索内容不能为空');
    }
    const preset: SearchPreset = {
      ...input,
      id: createId(),
      label: (input.label || query).trim(),
      query,
    };
    const rest = this.list().filter((item) => !(item.label === preset.label && item.query === preset.query));
    await this.save([preset, ...rest].slice(0, MAX_PRESETS));
    return preset;
  }

  /** 删除一条收藏。 */
  async remove(id: string): Promise<void> {
    await this.save(this.list().filter((item) => item.id !== id));
  }

  /** 清空收藏。 */
  async clear(): Promise<void> {
    await this.save([]);
  }

  private async save(list: SearchPreset[]): Promise<void> {
    await this.context.globalState.update(STORAGE_KEY, list);
  }
}
