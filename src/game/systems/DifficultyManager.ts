import { OBSTACLE_CONFIG } from '../obstacles/ObstacleConfig';

export enum DifficultyLevel {
  EASY = 'EASY',
  NORMAL = 'NORMAL',
  HARD = 'HARD',
  EXPERT = 'EXPERT',
}

export class DifficultyManager {
  private distance = 0;
  private level = DifficultyLevel.EASY;

  get currentDifficulty(): DifficultyLevel {
    return this.level;
  }

  get distanceMeters(): number {
    return this.distance;
  }

  get spawnSpacing(): number {
    const progress = Math.min(
      1,
      this.distance / OBSTACLE_CONFIG.difficulty.expertDistance,
    );
    return (
      OBSTACLE_CONFIG.maximumSpawnSpacing -
      (OBSTACLE_CONFIG.maximumSpawnSpacing - OBSTACLE_CONFIG.minimumSpawnSpacing) * progress
    );
  }

  get complexity(): number {
    return Math.min(1, this.distance / OBSTACLE_CONFIG.difficulty.expertDistance);
  }

  update(distanceDelta: number): void {
    if (!Number.isFinite(distanceDelta) || distanceDelta < 0) {
      throw new RangeError('Difficulty distance delta must be finite and non-negative.');
    }
    this.distance += distanceDelta;
    this.level =
      this.distance >= OBSTACLE_CONFIG.difficulty.expertDistance
        ? DifficultyLevel.EXPERT
        : this.distance >= OBSTACLE_CONFIG.difficulty.hardDistance
          ? DifficultyLevel.HARD
          : this.distance >= OBSTACLE_CONFIG.difficulty.normalDistance
            ? DifficultyLevel.NORMAL
            : DifficultyLevel.EASY;
  }

  reset(): void {
    this.distance = 0;
    this.level = DifficultyLevel.EASY;
  }
}
