export interface PlayerProfile {
  readonly displayName: string;
  readonly level: number;
  /** Total coins collected during runs; this is not the spendable wallet. */
  readonly totalCoins: number;
  readonly availableCoins: number;
  readonly bestDistanceMeters: number;
  readonly bestScore: number;
  readonly totalRuns: number;
  readonly lifetimeDistanceMeters: number;
  readonly lifetimePowerUps: number;
  readonly claimedMissionRewards: readonly string[];
}

export const PLAYER_NAME_MAX_LENGTH = 24;

export const INITIAL_PLAYER_PROFILE: PlayerProfile = {
  displayName: 'Trailblazer',
  level: 1,
  totalCoins: 0,
  availableCoins: 0,
  bestDistanceMeters: 0,
  bestScore: 0,
  totalRuns: 0,
  lifetimeDistanceMeters: 0,
  lifetimePowerUps: 0,
  claimedMissionRewards: [],
};
