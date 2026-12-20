import { PLAYER_PROGRESS_CONFIG } from '../config/EconomyConfig';
import {
  INITIAL_PLAYER_PROFILE,
  PLAYER_NAME_MAX_LENGTH,
  type PlayerProfile,
} from '../player/PlayerProfile';
import type { KeyValueStorage } from './CrazyGamesDataStorage';

interface StoredProgress {
  readonly version: number;
  readonly displayName: string;
  readonly level?: number;
  readonly totalCoins: number;
  readonly availableCoins: number;
  readonly bestDistanceMeters: number;
  readonly bestScore: number;
  readonly totalRuns: number;
  readonly lifetimeDistanceMeters: number;
  readonly lifetimePowerUps: number;
  readonly claimedMissionRewards: readonly string[];
}

interface PreviousStoredProgress {
  readonly version: 2;
  readonly level?: number;
  readonly totalCoins: number;
  readonly availableCoins: number;
  readonly bestDistanceMeters: number;
  readonly bestScore: number;
  readonly totalRuns: number;
  readonly lifetimeDistanceMeters: number;
  readonly lifetimePowerUps: number;
  readonly claimedMissionRewards: readonly string[];
}

interface LegacyStoredProgress {
  readonly version: 1;
  readonly level?: number;
  readonly totalCoins: number;
  readonly bestDistanceMeters: number;
  readonly bestScore: number;
}

export class ProgressStorage {
  private warnedAboutRead = false;
  private warnedAboutWrite = false;
  hasValidSavedData = false;
  hasAnySavedData = false;

  constructor(private readonly storage: KeyValueStorage) {}

  load(): PlayerProfile {
    return this.loadFrom(this.storage);
  }

  loadFrom(storage: KeyValueStorage, promoteLegacy = true): PlayerProfile {
    this.hasValidSavedData = false;
    this.hasAnySavedData = false;
    const currentValue = this.readValue(storage, PLAYER_PROGRESS_CONFIG.storageKey);
    if (this.isStoredProgress(currentValue)) {
      this.hasValidSavedData = true;
      return this.toProfile(currentValue);
    }

    const previousValue = this.readValue(
      storage,
      PLAYER_PROGRESS_CONFIG.previousStorageKey,
    );
    if (this.isPreviousStoredProgress(previousValue)) {
      const migratedProfile: PlayerProfile = {
        ...INITIAL_PLAYER_PROFILE,
        level: this.isValidLevel(previousValue.level)
          ? previousValue.level
          : INITIAL_PLAYER_PROFILE.level,
        totalCoins: previousValue.totalCoins,
        availableCoins: previousValue.availableCoins,
        bestDistanceMeters: previousValue.bestDistanceMeters,
        bestScore: previousValue.bestScore,
        totalRuns: previousValue.totalRuns,
        lifetimeDistanceMeters: previousValue.lifetimeDistanceMeters,
        lifetimePowerUps: previousValue.lifetimePowerUps,
        claimedMissionRewards: previousValue.claimedMissionRewards,
      };
      this.hasValidSavedData = true;
      if (promoteLegacy) this.save(migratedProfile);
      return migratedProfile;
    }

    const legacyValue = this.readValue(storage, PLAYER_PROGRESS_CONFIG.legacyStorageKey);
    if (this.isLegacyStoredProgress(legacyValue)) {
      const migratedProfile: PlayerProfile = {
        ...INITIAL_PLAYER_PROFILE,
        level: this.isValidLevel(legacyValue.level)
          ? legacyValue.level
          : INITIAL_PLAYER_PROFILE.level,
        totalCoins: legacyValue.totalCoins,
        availableCoins: legacyValue.totalCoins,
        bestDistanceMeters: legacyValue.bestDistanceMeters,
        bestScore: legacyValue.bestScore,
      };
      this.hasValidSavedData = true;
      if (promoteLegacy) this.save(migratedProfile);
      return migratedProfile;
    }

    if (this.hasAnySavedData) {
      console.warn('RUNVERSE progress data is invalid; using an empty profile.');
    }
    return INITIAL_PLAYER_PROFILE;
  }

  save(profile: PlayerProfile): boolean {
    const value: StoredProgress = {
      version: PLAYER_PROGRESS_CONFIG.storageVersion,
      displayName: profile.displayName,
      level: profile.level,
      totalCoins: profile.totalCoins,
      availableCoins: profile.availableCoins,
      bestDistanceMeters: profile.bestDistanceMeters,
      bestScore: profile.bestScore,
      totalRuns: profile.totalRuns,
      lifetimeDistanceMeters: profile.lifetimeDistanceMeters,
      lifetimePowerUps: profile.lifetimePowerUps,
      claimedMissionRewards: profile.claimedMissionRewards,
    };
    try {
      this.storage.setItem(PLAYER_PROGRESS_CONFIG.storageKey, JSON.stringify(value));
      return true;
    } catch (error: unknown) {
      this.warn('write', error);
      return false;
    }
  }

  private readValue(storage: KeyValueStorage, key: string): unknown | undefined {
    let serialized: string | null;
    try {
      serialized = storage.getItem(key);
    } catch (error: unknown) {
      this.warn('read', error);
      return undefined;
    }
    if (serialized === null) return undefined;
    this.hasAnySavedData = true;

    try {
      return JSON.parse(serialized) as unknown;
    } catch (error: unknown) {
      this.warn('read', error);
      return undefined;
    }
  }

  private toProfile(value: StoredProgress): PlayerProfile {
    return {
      ...INITIAL_PLAYER_PROFILE,
      displayName: value.displayName,
      level: value.level ?? INITIAL_PLAYER_PROFILE.level,
      totalCoins: value.totalCoins,
      availableCoins: value.availableCoins,
      bestDistanceMeters: value.bestDistanceMeters,
      bestScore: value.bestScore,
      totalRuns: value.totalRuns,
      lifetimeDistanceMeters: value.lifetimeDistanceMeters,
      lifetimePowerUps: value.lifetimePowerUps,
      claimedMissionRewards: value.claimedMissionRewards,
    };
  }

  private isStoredProgress(value: unknown): value is StoredProgress {
    return (
      this.hasStoredProgressFields(value) &&
      value.version === PLAYER_PROGRESS_CONFIG.storageVersion &&
      this.hasValidOptionalLevel(value) &&
      this.isValidDisplayName(value.displayName)
    );
  }

  private isPreviousStoredProgress(
    value: unknown,
  ): value is PreviousStoredProgress {
    return (
      this.hasStoredProgressFields(value) &&
      value.version === 2 &&
      this.hasValidOptionalLevel(value)
    );
  }

  private hasStoredProgressFields(
    value: unknown,
  ): value is Record<string, unknown> {
    if (
      typeof value !== 'object' ||
      value === null ||
      !('version' in value) ||
      !('totalCoins' in value) ||
      !('availableCoins' in value) ||
      !('bestDistanceMeters' in value) ||
      !('bestScore' in value) ||
      !('totalRuns' in value) ||
      !('lifetimeDistanceMeters' in value) ||
      !('lifetimePowerUps' in value) ||
      !('claimedMissionRewards' in value)
    ) {
      return false;
    }

    return (
      this.isNonNegativeSafeInteger(value.totalCoins) &&
      this.isNonNegativeSafeInteger(value.availableCoins) &&
      this.isNonNegativeSafeInteger(value.bestDistanceMeters) &&
      this.isNonNegativeSafeInteger(value.bestScore) &&
      this.isNonNegativeSafeInteger(value.totalRuns) &&
      this.isNonNegativeFiniteNumber(value.lifetimeDistanceMeters) &&
      this.isNonNegativeSafeInteger(value.lifetimePowerUps) &&
      Array.isArray(value.claimedMissionRewards) &&
      value.claimedMissionRewards.length <= 2048 &&
      value.claimedMissionRewards.every(
        (id: unknown) => typeof id === 'string' && id.length > 0 && id.length <= 500,
      )
    );
  }

  private isValidDisplayName(value: unknown): value is string {
    return (
      typeof value === 'string' &&
      value.length > 0 &&
      value.length <= PLAYER_NAME_MAX_LENGTH &&
      value.trim() === value
    );
  }

  private isLegacyStoredProgress(value: unknown): value is LegacyStoredProgress {
    if (
      typeof value !== 'object' ||
      value === null ||
      !('version' in value) ||
      !('totalCoins' in value) ||
      !('bestDistanceMeters' in value) ||
      !('bestScore' in value)
    ) {
      return false;
    }

    return (
      value.version === 1 &&
      this.hasValidOptionalLevel(value) &&
      this.isNonNegativeSafeInteger(value.totalCoins) &&
      this.isNonNegativeSafeInteger(value.bestDistanceMeters) &&
      this.isNonNegativeSafeInteger(value.bestScore)
    );
  }

  private isNonNegativeSafeInteger(value: unknown): value is number {
    return typeof value === 'number' && Number.isSafeInteger(value) && value >= 0;
  }

  private isValidLevel(value: unknown): value is number {
    return typeof value === 'number' && Number.isSafeInteger(value) && value >= 1;
  }

  private hasValidOptionalLevel(value: Record<string, unknown>): boolean {
    return !('level' in value) || this.isValidLevel(value.level);
  }

  private isNonNegativeFiniteNumber(value: unknown): value is number {
    return (
      typeof value === 'number' &&
      Number.isFinite(value) &&
      value >= 0 &&
      value <= Number.MAX_SAFE_INTEGER
    );
  }

  private warn(operation: 'read' | 'write', error: unknown): void {
    if (operation === 'read' && this.warnedAboutRead) return;
    if (operation === 'write' && this.warnedAboutWrite) return;
    if (operation === 'read') this.warnedAboutRead = true;
    else this.warnedAboutWrite = true;
    console.warn(`RUNVERSE could not ${operation} saved progress.`, error);
  }
}
