import type { PlayerProfile } from '../player/PlayerProfile';

export type MissionCategory = 'daily' | 'weekly' | 'achievement';

export type MissionObjective =
  | 'distance-travelled'
  | 'coins-collected'
  | 'runs-completed'
  | 'powerups-collected'
  | 'single-run-score'
  | 'lifetime-coins'
  | 'lifetime-distance'
  | 'lifetime-powerups'
  | 'lifetime-runs'
  | 'best-score';

export type MissionIcon =
  | 'coin'
  | 'distance'
  | 'missions'
  | 'level'
  | 'shield'
  | 'bolt';

export interface MissionDefinition {
  readonly id: string;
  readonly title: string;
  readonly description: string;
  readonly category: MissionCategory;
  readonly objective: MissionObjective;
  readonly target: number;
  readonly reward: number;
  readonly icon: MissionIcon;
}

export interface MissionProgressState {
  readonly id: string;
  readonly progress: number;
  readonly completed: boolean;
  readonly claimed: boolean;
  readonly notified: boolean;
}

export interface MissionRecord extends MissionDefinition {
  progress: number;
  completed: boolean;
  claimed: boolean;
  notified: boolean;
  completedThisRun: boolean;
}

export interface MissionSnapshot {
  readonly dailyCycleId: string;
  readonly weeklyCycleId: string;
  readonly daily: readonly MissionRecord[];
  readonly weekly: readonly MissionRecord[];
  readonly achievements: readonly MissionRecord[];
  readonly notifications: readonly MissionRecord[];
  readonly runProgress: readonly MissionRecord[];
  readonly dailyResetSeconds: number;
  readonly weeklyResetSeconds: number;
}

export type MissionEvent =
  | { readonly type: 'distance-updated'; readonly meters: number }
  | { readonly type: 'coin-collected'; readonly amount: number }
  | { readonly type: 'powerup-collected'; readonly amount: number }
  | {
      readonly type: 'run-completed';
      readonly score: number;
      readonly profile: PlayerProfile;
    };
