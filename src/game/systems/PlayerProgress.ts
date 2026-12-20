import {
  PLAYER_NAME_MAX_LENGTH,
  type PlayerProfile,
} from '../player/PlayerProfile';
import { ProgressStorage } from './ProgressStorage';

export interface RunResult {
  readonly distanceMeters: number;
  readonly coinCount: number;
  readonly distanceScore: number;
  readonly coinBonus: number;
  readonly totalScore: number;
  readonly powerUpCount: number;
}

export interface RunSummary extends RunResult {
  readonly previousBestDistance: number;
  readonly previousBestScore: number;
  readonly isNewDistanceRecord: boolean;
  readonly isNewScoreRecord: boolean;
}

export interface RecordedRun {
  readonly profile: PlayerProfile;
  readonly summary: RunSummary;
}

export class PlayerProgress {
  private currentProfile: PlayerProfile;

  constructor(private readonly storage: ProgressStorage) {
    this.currentProfile = storage.load();
  }

  get profile(): PlayerProfile {
    return this.currentProfile;
  }

  setDisplayName(name: string): PlayerProfile {
    const displayName = name.trim().replace(/\s+/g, ' ');
    if (
      displayName.length === 0 ||
      displayName.length > PLAYER_NAME_MAX_LENGTH
    ) {
      throw new RangeError(
        `Runner name must be between 1 and ${PLAYER_NAME_MAX_LENGTH} characters.`,
      );
    }

    this.currentProfile = { ...this.currentProfile, displayName };
    this.storage.save(this.currentProfile);
    return this.currentProfile;
  }

  recordRun(result: RunResult): RecordedRun {
    if (
      !Number.isFinite(result.distanceMeters) ||
      result.distanceMeters < 0 ||
      !Number.isSafeInteger(result.coinCount) ||
      result.coinCount < 0 ||
      !Number.isSafeInteger(result.powerUpCount) ||
      result.powerUpCount < 0 ||
      !Number.isSafeInteger(result.totalScore) ||
      result.totalScore < 0
    ) {
      throw new RangeError('Run results must contain finite, non-negative values.');
    }

    const distanceMeters = Math.floor(result.distanceMeters);
    const previousBestDistance = this.currentProfile.bestDistanceMeters;
    const previousBestScore = this.currentProfile.bestScore;
    const isNewDistanceRecord = distanceMeters > previousBestDistance;
    const isNewScoreRecord = result.totalScore > previousBestScore;

    const updatedProfile: PlayerProfile = {
      ...this.currentProfile,
      totalCoins: this.currentProfile.totalCoins + result.coinCount,
      availableCoins: this.currentProfile.availableCoins + result.coinCount,
      bestDistanceMeters: Math.max(previousBestDistance, distanceMeters),
      bestScore: Math.max(previousBestScore, result.totalScore),
      totalRuns: this.currentProfile.totalRuns + 1,
      lifetimeDistanceMeters:
        this.currentProfile.lifetimeDistanceMeters + result.distanceMeters,
      lifetimePowerUps:
        this.currentProfile.lifetimePowerUps + result.powerUpCount,
    };
    if (
      !Number.isSafeInteger(updatedProfile.totalCoins) ||
      !Number.isSafeInteger(updatedProfile.availableCoins) ||
      !Number.isSafeInteger(updatedProfile.totalRuns) ||
      !Number.isFinite(updatedProfile.lifetimeDistanceMeters) ||
      updatedProfile.lifetimeDistanceMeters > Number.MAX_SAFE_INTEGER ||
      !Number.isSafeInteger(updatedProfile.lifetimePowerUps)
    ) {
      throw new RangeError('Run results exceed the supported player progress range.');
    }
    this.currentProfile = updatedProfile;
    this.storage.save(this.currentProfile);

    return {
      profile: this.currentProfile,
      summary: {
        ...result,
        distanceMeters,
        previousBestDistance,
        previousBestScore,
        isNewDistanceRecord,
        isNewScoreRecord,
      },
    };
  }

  claimMissionReward(missionId: string, amount: number): boolean {
    if (
      missionId.length === 0 ||
      !Number.isSafeInteger(amount) ||
      amount <= 0
    ) {
      throw new RangeError('Mission rewards require an ID and a positive integer amount.');
    }
    if (this.currentProfile.claimedMissionRewards.includes(missionId)) return false;

    const availableCoins = this.currentProfile.availableCoins + amount;
    if (!Number.isSafeInteger(availableCoins)) {
      throw new RangeError('Mission reward exceeds the supported coin balance.');
    }
    const claimedMissionRewards = [
      ...this.currentProfile.claimedMissionRewards,
      missionId,
    ];
    const boundedClaims = this.limitClaimHistory(claimedMissionRewards);
    this.currentProfile = {
      ...this.currentProfile,
      availableCoins,
      claimedMissionRewards: boundedClaims,
    };
    this.storage.save(this.currentProfile);
    return true;
  }

  private limitClaimHistory(claims: readonly string[]): readonly string[] {
    if (claims.length <= 2048) return claims;
    const permanentClaims = claims.filter((id) => id.startsWith('achievement:'));
    const temporaryClaims = claims.filter((id) => !id.startsWith('achievement:'));
    return [
      ...permanentClaims,
      ...temporaryClaims.slice(-(2048 - permanentClaims.length)),
    ];
  }
}
