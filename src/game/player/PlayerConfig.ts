import { TRACK_CONFIG } from '../environment/track/TrackConfig';

const centerLane = Math.floor(TRACK_CONFIG.laneCount / 2);

export const PLAYER_CONFIG = {
  defaultLane: centerLane,
  defaultLaneX:
    (centerLane - (TRACK_CONFIG.laneCount - 1) / 2) * TRACK_CONFIG.laneWidth,
  menuPreviewXOffset: 1.6,
  groundY: TRACK_CONFIG.roadSurfaceY,
  menuPreviewZ: -3,
  runCyclesPerSecond: 2.1,
  animationBlendRate: 9,
} as const;
