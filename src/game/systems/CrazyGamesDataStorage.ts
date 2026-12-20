export interface KeyValueStorage {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
  clear(): void;
}

export type DataStorageMode = 'uninitialized' | 'crazygames' | 'local' | 'memory';

const SDK_INITIALIZATION_TIMEOUT_MS = 15_000;
const DATA_LIMIT_ERROR_CODES = new Set(['dataLimitExcedeed', 'dataLimitExceeded']);

export class CrazyGamesDataStorage implements KeyValueStorage {
  private modeValue: DataStorageMode = 'uninitialized';
  private sdkData: CrazyGamesDataModule | undefined;
  private localStorage: Storage | undefined;
  private readonly memory = new Map<string, string>();
  private initialization: Promise<DataStorageMode> | undefined;
  private warnedAboutFallback = false;
  private warnedAboutLimit = false;

  get mode(): DataStorageMode {
    return this.modeValue;
  }

  get usesCrazyGamesDataModule(): boolean {
    return this.modeValue === 'crazygames';
  }

  initialize(): Promise<DataStorageMode> {
    if (!this.initialization) this.initialization = this.initializeOnce();
    return this.initialization;
  }

  getItem(key: string): string | null {
    this.assertInitialized();
    if (this.modeValue === 'memory') return this.memory.get(key) ?? null;

    try {
      const value =
        this.modeValue === 'crazygames'
          ? this.requireSdkData().getItem(key)
          : this.requireLocalStorage().getItem(key);
      if (value === null) this.memory.delete(key);
      else this.memory.set(key, value);
      return value;
    } catch (error: unknown) {
      this.switchToMemory('read', error);
      return this.memory.get(key) ?? null;
    }
  }

  setItem(key: string, value: string): void {
    this.assertInitialized();
    if (this.modeValue === 'memory') {
      this.memory.set(key, value);
      return;
    }

    try {
      if (this.modeValue === 'crazygames') this.requireSdkData().setItem(key, value);
      else this.requireLocalStorage().setItem(key, value);
      this.memory.set(key, value);
    } catch (error: unknown) {
      if (this.isDataLimitError(error)) {
        this.warnDataLimit(error);
        throw error;
      }
      this.switchToMemory('write', error);
      this.memory.set(key, value);
    }
  }

  removeItem(key: string): void {
    this.assertInitialized();
    if (this.modeValue === 'memory') {
      this.memory.delete(key);
      return;
    }

    try {
      if (this.modeValue === 'crazygames') this.requireSdkData().removeItem(key);
      else this.requireLocalStorage().removeItem(key);
      this.memory.delete(key);
    } catch (error: unknown) {
      this.switchToMemory('remove', error);
      this.memory.delete(key);
    }
  }

  clear(): void {
    this.assertInitialized();
    if (this.modeValue === 'memory') {
      this.memory.clear();
      return;
    }

    try {
      if (this.modeValue === 'crazygames') {
        this.requireSdkData().clear();
      } else {
        const storage = this.requireLocalStorage();
        for (let index = storage.length - 1; index >= 0; index -= 1) {
          const key = storage.key(index);
          if (key?.startsWith('runverse.')) storage.removeItem(key);
        }
      }
      this.memory.clear();
    } catch (error: unknown) {
      this.switchToMemory('clear', error);
      this.memory.clear();
    }
  }

  private async initializeOnce(): Promise<DataStorageMode> {
    const sdk = window.CrazyGames?.SDK;
    if (!sdk) {
      this.activateFallback('CrazyGames SDK is unavailable.');
      return this.modeValue;
    }

    let timeoutId: number | undefined;
    try {
      await Promise.race([
        sdk.init(),
        new Promise<never>((_, reject) => {
          timeoutId = window.setTimeout(
            () => reject(new Error('CrazyGames SDK initialization timed out.')),
            SDK_INITIALIZATION_TIMEOUT_MS,
          );
        }),
      ]);
      if (!sdk.data) throw new Error('CrazyGames SDK Data Module is unavailable.');
      this.sdkData = sdk.data;
      this.modeValue = 'crazygames';
    } catch (error: unknown) {
      this.activateFallback('CrazyGames SDK initialization failed.', error);
    } finally {
      if (timeoutId !== undefined) window.clearTimeout(timeoutId);
    }

    return this.modeValue;
  }

  private activateFallback(reason: string, error?: unknown): void {
    if (import.meta.env.DEV) {
      try {
        this.localStorage = window.localStorage;
        this.modeValue = 'local';
        console.info(`${reason} Using LocalStorage for development.`);
        if (error !== undefined) console.warn('CrazyGames SDK initialization error:', error);
        return;
      } catch (storageError: unknown) {
        console.warn('RUNVERSE development LocalStorage is unavailable.', storageError);
      }
    }

    this.modeValue = 'memory';
    this.warnFallback(reason, error);
  }

  private switchToMemory(operation: string, error: unknown): void {
    if (this.modeValue === 'memory') return;
    this.modeValue = 'memory';
    this.sdkData = undefined;
    this.localStorage = undefined;
    this.warnFallback(`CrazyGames Data Module ${operation} failed.`, error);
  }

  private warnFallback(reason: string, error?: unknown): void {
    if (this.warnedAboutFallback) return;
    this.warnedAboutFallback = true;
    console.warn(
      `${reason} RUNVERSE will continue with session-only saves; no separate persistent save will be used.`,
      error,
    );
  }

  private warnDataLimit(error: unknown): void {
    if (this.warnedAboutLimit) return;
    this.warnedAboutLimit = true;
    console.error(
      'RUNVERSE save was rejected by the CrazyGames Data Module size limit; the previous saved value was preserved.',
      error,
    );
  }

  private isDataLimitError(error: unknown): boolean {
    if (typeof error !== 'object' || error === null || !('code' in error)) return false;
    return typeof error.code === 'string' && DATA_LIMIT_ERROR_CODES.has(error.code);
  }

  private requireSdkData(): CrazyGamesDataModule {
    if (!this.sdkData) throw new Error('CrazyGames Data Module has not been initialized.');
    return this.sdkData;
  }

  private requireLocalStorage(): Storage {
    if (!this.localStorage) throw new Error('RUNVERSE LocalStorage fallback is unavailable.');
    return this.localStorage;
  }

  private assertInitialized(): void {
    if (this.modeValue === 'uninitialized') {
      throw new Error('RUNVERSE storage cannot be used before initialization.');
    }
  }
}
