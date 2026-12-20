export type PowerUpType = 'coin-magnet' | 'shield' | 'score-multiplier';
export type PowerUpLane = -1 | 0 | 1;

export const POWER_UP_CONFIG = {
  magnet: {
    durationSeconds: 10,
    attractionRadius: 11,
    attractionSpeed: 22,
  },
  shield: {
    durationSeconds: 12,
    protectionUses: 1,
  },
  scoreMultiplier: {
    durationSeconds: 10,
    multiplier: 2,
  },
  pickup: {
    radius: 0.62,
    height: 1.18,
    floatAmplitude: 0.16,
    floatFrequency: 2.1,
    rotationSpeed: 0.9,
    initialSpawnDistance: 55,
    recycleDistance: 3,
    maximumAheadDistance: 66,
    maximumActive: 6,
    maximumPooled: 12,
    collectionParticleCount: 12,
    collectionEffectDuration: 0.42,
  },
  spawning: {
    minimumIntervalSeconds: 12,
    maximumIntervalSeconds: 22,
    randomSeed: 0x52a917d3,
  },
} as const;

export interface PowerUpStatus {
  active: boolean;
  remainingSeconds: number;
  durationSeconds: number;
  usesRemaining: number;
  multiplier: number;
}

export interface PowerUpStatusCollection {
  readonly magnet: PowerUpStatus;
  readonly shield: PowerUpStatus;
  readonly scoreMultiplier: PowerUpStatus;
}

export interface PowerUpSpawnRequest {
  readonly type: PowerUpType;
  readonly lane: PowerUpLane;
  readonly z: number;
}

export const POWER_UP_TYPES: readonly PowerUpType[] = [
  'coin-magnet',
  'shield',
  'score-multiplier',
];
