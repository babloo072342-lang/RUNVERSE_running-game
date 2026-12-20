export type CoinPatternType = 'line' | 'jump-arc' | 'lane-sequence';

export const COIN_CONFIG = {
  initialSpawnDistance: 49,
  minimumPatternSpacing: 26,
  maximumPatternSpacing: 32,
  maximumActiveCoins: 72,
  maximumPooledCoins: 72,
  recycleDistance: 3,
  maximumAheadDistance: 64,
  coinRadius: 0.42,
  coinSpacing: 1.9,
  laneSequenceSpacing: 4.2,
  normalHeight: 1.2,
  jumpArcHeights: [3.45, 3.7, 3.9, 3.7, 3.45] as const,
  floatAmplitude: 0.16,
  floatFrequency: 2.2,
  spinSpeed: 2.8,
  randomSeed: 0x7d13a4c9,
  collectionEffect: {
    particleCount: 12,
    duration: 0.42,
    initialSpeed: 1.5,
    gravity: 4.5,
  },
} as const;

export const COIN_LANE_SEQUENCES = [
  [0, 0, -1, -1, 0, 1],
  [0, 0, 1, 1, 0, -1],
  [-1, -1, 0, 0, 1, 1],
  [1, 1, 0, 0, -1, -1],
] as const;
