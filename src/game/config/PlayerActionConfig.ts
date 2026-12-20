export const JUMP_CONFIG = {
  jumpVelocity: 9.4,
  gravity: 24,
  maximumHeight: 1.75,
  minimumJumpCooldown: 0.15,
  landingDuration: 0.16,
} as const;

export const SLIDE_CONFIG = {
  duration: 0.8,
  minimumCooldown: 0.15,
} as const;

export const PLAYER_HITBOX_CONFIG = {
  width: 0.78,
  depth: 0.82,
  standingHeight: 2.72,
  airborneHeight: 2.72,
  slidingHeight: 1.92,
  groundOffset: 0.04,
} as const;

export const COLLISION_DEBUG_CONFIG = {
  updateInterval: 0.1,
  previewTargetPosition: { x: 0, y: 1.1, z: -9 },
  previewTargetSize: { x: 0.9, y: 2.2, z: 0.9 },
} as const;
