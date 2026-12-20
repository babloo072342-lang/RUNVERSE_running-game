export type GraphicsQuality = 'low' | 'balanced' | 'high';

export const GAME_CONFIG = {
  renderer: {
    maxPixelRatio: 1.75,
    mobilePixelRatio: 1.25,
    mobileBreakpoint: 768,
    clearColor: '#071426',
    qualityPixelRatios: {
      low: 0.85,
      balanced: 1.25,
      high: 1.75,
    },
  },
  loop: {
    maxDeltaSeconds: 0.05,
  },
} as const;
