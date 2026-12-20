import { SCORING_CONFIG } from '../config/EconomyConfig';

export interface ScoreBreakdown {
  readonly distanceScore: number;
  readonly coinBonus: number;
  readonly totalScore: number;
  readonly coinCount: number;
}

export interface RunStatistics {
  readonly distanceMeters: number;
  readonly coinCount: number;
  readonly totalScore: number;
}

export class ScoringSystem {
  private coins = 0;
  private distanceMeters = 0;
  private distancePoints = 0;

  get coinCount(): number {
    return this.coins;
  }

  updateDistance(
    distanceMeters: number,
    multiplier = 1,
    multipliedDistanceMeters?: number,
  ): void {
    if (
      !Number.isFinite(distanceMeters) ||
      distanceMeters < this.distanceMeters ||
      !Number.isFinite(multiplier) ||
      multiplier < 1
    ) {
      throw new RangeError('Scoring distance and multiplier must be valid.');
    }
    const distanceDelta = distanceMeters - this.distanceMeters;
    const boostedDistance =
      multipliedDistanceMeters ?? (multiplier > 1 ? distanceDelta : 0);
    if (
      !Number.isFinite(boostedDistance) ||
      boostedDistance < 0 ||
      boostedDistance > distanceDelta
    ) {
      throw new RangeError('Multiplied distance must be within the current distance delta.');
    }
    this.distancePoints +=
      ((distanceDelta - boostedDistance) + boostedDistance * multiplier) *
      SCORING_CONFIG.pointsPerMeter;
    this.distanceMeters = distanceMeters;
  }

  collectCoin(): void {
    this.coins += 1;
  }

  get breakdown(): ScoreBreakdown {
    const distanceScore = Math.floor(this.distancePoints);
    const coinBonus = this.coins * SCORING_CONFIG.pointsPerCoin;
    return {
      distanceScore,
      coinBonus,
      totalScore: distanceScore + coinBonus,
      coinCount: this.coins,
    };
  }

  reset(): void {
    this.coins = 0;
    this.distanceMeters = 0;
    this.distancePoints = 0;
  }
}
