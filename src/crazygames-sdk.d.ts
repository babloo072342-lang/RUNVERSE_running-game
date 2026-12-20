interface CrazyGamesDataModule {
  clear(): void;
  getItem(key: string): string | null;
  removeItem(key: string): void;
  setItem(key: string, value: string): void;
}

interface CrazyGamesSdk {
  readonly data: CrazyGamesDataModule;
  init(): Promise<void>;
}

interface Window {
  CrazyGames?: {
    readonly SDK?: CrazyGamesSdk;
  };
}
