import type { MissionProgressState } from './Mission';
import type { KeyValueStorage } from '../systems/CrazyGamesDataStorage';

export interface MissionSaveData {
  readonly version: 1;
  readonly daily: {
    readonly cycleId: string;
    readonly entries: readonly MissionProgressState[];
  };
  readonly weekly: {
    readonly cycleId: string;
    readonly entries: readonly MissionProgressState[];
  };
  readonly achievements: readonly MissionProgressState[];
}

export const MISSION_STORAGE_KEY = 'runverse.missions.v1';

export class MissionStorage {
  private warnedAboutRead = false;
  private warnedAboutWrite = false;
  hasValidSavedData = false;
  hasAnySavedData = false;

  constructor(private readonly storage: KeyValueStorage) {}

  load(): MissionSaveData | undefined {
    return this.loadFrom(this.storage);
  }

  loadFrom(storage: KeyValueStorage): MissionSaveData | undefined {
    this.hasValidSavedData = false;
    this.hasAnySavedData = false;
    let serialized: string | null;
    try {
      serialized = storage.getItem(MISSION_STORAGE_KEY);
    } catch (error: unknown) {
      this.warn('read', error);
      return undefined;
    }
    if (serialized === null) return undefined;
    this.hasAnySavedData = true;

    let value: unknown;
    try {
      value = JSON.parse(serialized) as unknown;
    } catch (error: unknown) {
      this.warn('read', error);
      return undefined;
    }
    if (!this.isSaveData(value)) {
      console.warn('RUNVERSE mission data is invalid; rebuilding mission progress.');
      return undefined;
    }
    this.hasValidSavedData = true;
    return value;
  }

  save(data: MissionSaveData): boolean {
    try {
      this.storage.setItem(MISSION_STORAGE_KEY, JSON.stringify(data));
      return true;
    } catch (error: unknown) {
      this.warn('write', error);
      return false;
    }
  }

  private isSaveData(value: unknown): value is MissionSaveData {
    if (
      typeof value !== 'object' ||
      value === null ||
      !('version' in value) ||
      value.version !== 1 ||
      !('daily' in value) ||
      !('weekly' in value) ||
      !('achievements' in value) ||
      !this.isMissionSet(value.daily) ||
      !this.isMissionSet(value.weekly) ||
      !this.isProgressList(value.achievements, 20)
    ) {
      return false;
    }
    return true;
  }

  private isMissionSet(
    value: unknown,
  ): value is MissionSaveData['daily'] {
    if (
      typeof value !== 'object' ||
      value === null ||
      !('cycleId' in value) ||
      typeof value.cycleId !== 'string' ||
      !('entries' in value)
    ) {
      return false;
    }
    return this.isProgressList(value.entries, 20);
  }

  private isProgressList(
    value: unknown,
    maxEntries: number,
  ): value is readonly MissionProgressState[] {
    if (!Array.isArray(value) || value.length > maxEntries) return false;
    return value.every(
      (entry: unknown) =>
        typeof entry === 'object' &&
        entry !== null &&
        'id' in entry &&
        typeof entry.id === 'string' &&
        entry.id.length > 0 &&
        entry.id.length <= 500 &&
        'progress' in entry &&
        typeof entry.progress === 'number' &&
        Number.isFinite(entry.progress) &&
        entry.progress >= 0 &&
        'completed' in entry &&
        typeof entry.completed === 'boolean' &&
        'claimed' in entry &&
        typeof entry.claimed === 'boolean' &&
        'notified' in entry &&
        typeof entry.notified === 'boolean',
    );
  }

  private warn(operation: 'read' | 'write', error: unknown): void {
    if (operation === 'read' && this.warnedAboutRead) return;
    if (operation === 'write' && this.warnedAboutWrite) return;
    if (operation === 'read') this.warnedAboutRead = true;
    else this.warnedAboutWrite = true;
    console.warn(`RUNVERSE could not ${operation} mission progress.`, error);
  }
}
