export const DISTANCE_CONFIG = {
  metersPerWorldUnit: 1,
} as const;

export const SCORING_CONFIG = {
  pointsPerMeter: 1,
  pointsPerCoin: 25,
} as const;

export const PLAYER_PROGRESS_CONFIG = {
  storageKey: 'runverse.progress.v3',
  previousStorageKey: 'runverse.progress.v2',
  legacyStorageKey: 'runverse.progress.v1',
  storageVersion: 3,
} as const;
