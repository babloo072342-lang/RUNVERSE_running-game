import { TRACK_CONFIG } from '../environment/track/TrackConfig';

export type ObstacleCategory = 'jump' | 'slide' | 'lane' | 'decorative';

export type ObstacleType =
  | 'road-barrier'
  | 'low-construction-barrier'
  | 'small-road-block'
  | 'overhead-road-sign'
  | 'low-hanging-barrier'
  | 'construction-overhead-frame'
  | 'large-road-block'
  | 'traffic-barrier'
  | 'construction-equipment'
  | 'traffic-cone'
  | 'roadside-object'
  | 'construction-decoration';

export interface ObstacleDefinition {
  category: ObstacleCategory;
  size: readonly [number, number, number];
  centerY: number;
  collidable: boolean;
}

export const OBSTACLE_DEFINITIONS: Record<ObstacleType, ObstacleDefinition> = {
  'road-barrier': { category: 'jump', size: [2.25, 0.66, 0.5], centerY: 0.38, collidable: true },
  'low-construction-barrier': {
    category: 'jump',
    size: [2.1, 0.72, 0.62],
    centerY: 0.4,
    collidable: true,
  },
  'small-road-block': { category: 'jump', size: [1.35, 0.86, 0.95], centerY: 0.53, collidable: true },
  'overhead-road-sign': {
    category: 'slide',
    size: [2.35, 0.56, 0.5],
    centerY: 2.45,
    collidable: true,
  },
  'low-hanging-barrier': {
    category: 'slide',
    size: [2.25, 0.54, 0.58],
    centerY: 2.42,
    collidable: true,
  },
  'construction-overhead-frame': {
    category: 'slide',
    size: [2.4, 0.62, 0.58],
    centerY: 2.48,
    collidable: true,
  },
  'large-road-block': { category: 'lane', size: [2.25, 2.8, 1.35], centerY: 1.5, collidable: true },
  'traffic-barrier': { category: 'lane', size: [2.45, 2.55, 0.95], centerY: 1.33, collidable: true },
  'construction-equipment': {
    category: 'lane',
    size: [2.2, 2.35, 1.55],
    centerY: 1.28,
    collidable: true,
  },
  'traffic-cone': { category: 'decorative', size: [0.55, 0.95, 0.55], centerY: 0.48, collidable: false },
  'roadside-object': {
    category: 'decorative',
    size: [0.95, 1.15, 0.75],
    centerY: 0.58,
    collidable: false,
  },
  'construction-decoration': {
    category: 'decorative',
    size: [1.15, 1.35, 0.6],
    centerY: 0.68,
    collidable: false,
  },
};

export const OBSTACLE_CONFIG = {
  initialSpawnDistance: 55,
  minimumSpawnSpacing: 18,
  maximumSpawnSpacing: 32,
  maximumActiveObstacles: 20,
  maximumPooledObstacles: 40,
  recycleDistance: 2.5,
  randomSeed: 0x41c64e6d,
  difficulty: {
    normalDistance: 250,
    hardDistance: 700,
    expertDistance: 1400,
  },
  debugUpdateInterval: 0.1,
  laneCenters: [-TRACK_CONFIG.laneWidth, 0, TRACK_CONFIG.laneWidth] as const,
  roadsideX: TRACK_CONFIG.trackWidth / 2 + TRACK_CONFIG.sidewalkWidth * 0.42,
} as const;

export type ObstacleLane = -1 | 0 | 1;

export interface ObstacleSpawnSpec {
  type: ObstacleType;
  lane: ObstacleLane;
}
