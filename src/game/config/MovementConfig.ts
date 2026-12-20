import { TRACK_CONFIG } from '../environment/track/TrackConfig';

export type LaneDirection = 'left' | 'right';
export type DepthDirection = 'forward' | 'backward' | 'neutral';

export const PLAYER_MOVEMENT_CONFIG = {
  laneWidth: TRACK_CONFIG.laneWidth,
  minLane: -1,
  maxLane: 1,
  laneSwitchDuration: 0.22,
  movementEasing: 'easeOutCubic',
  enableBodyLean: true,
  maxBodyLeanRadians: 0.075,
} as const;

export const TOUCH_CONFIG = {
  minimumSwipeDistance: 45,
  maximumGestureDuration: 500,
  horizontalDominanceRatio: 1.25,
  verticalDominanceRatio: 1.25,
} as const;
