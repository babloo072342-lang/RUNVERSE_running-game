import { DifficultyLevel } from '../systems/DifficultyManager';
import {
  OBSTACLE_DEFINITIONS,
  type ObstacleSpawnSpec,
  type ObstacleType,
} from './ObstacleConfig';

const TYPES_BY_CATEGORY: Record<'jump' | 'slide' | 'lane', readonly ObstacleType[]> = {
  jump: ['road-barrier', 'low-construction-barrier', 'small-road-block'],
  slide: ['overhead-road-sign', 'low-hanging-barrier', 'construction-overhead-frame'],
  lane: ['large-road-block', 'traffic-barrier', 'construction-equipment'],
};

const LANES = [-1, 0, 1] as const;

export class ObstaclePatternManager {
  private randomState: number;

  constructor(seed = 0x41c64e6d) {
    this.randomState = seed >>> 0 || 1;
  }

  generate(difficulty: DifficultyLevel): ObstacleSpawnSpec[] {
    const count =
      difficulty === DifficultyLevel.EASY
        ? 1
        : this.random() < this.doublePatternChance(difficulty)
          ? 2
          : 1;
    const selectedLanes = this.shuffleLanes();
    const pattern: ObstacleSpawnSpec[] = [];

    for (let index = 0; index < count; index += 1) {
      const categories = Object.keys(TYPES_BY_CATEGORY) as Array<keyof typeof TYPES_BY_CATEGORY>;
      const category = categories[Math.floor(this.random() * categories.length)];
      const options = TYPES_BY_CATEGORY[category];
      pattern.push({
        type: options[Math.floor(this.random() * options.length)],
        lane: selectedLanes[index],
      });
    }

    if (this.isValid(pattern)) return pattern;
    return [{ type: 'road-barrier', lane: selectedLanes[0] }];
  }

  isValid(pattern: readonly ObstacleSpawnSpec[]): boolean {
    if (pattern.length < 1 || pattern.length > 2) return false;
    const lanes = new Set<number>();
    for (const obstacle of pattern) {
      if (!(obstacle.lane === -1 || obstacle.lane === 0 || obstacle.lane === 1)) return false;
      if (lanes.has(obstacle.lane)) return false;
      lanes.add(obstacle.lane);
      if (OBSTACLE_DEFINITIONS[obstacle.type].category === 'decorative') return false;
    }
    return lanes.size < LANES.length;
  }

  shouldSpawnDecoration(): boolean {
    return this.random() < 0.24;
  }

  nextRoadsideSide(): -1 | 1 {
    return this.random() < 0.5 ? -1 : 1;
  }

  nextDecorationType(): 'traffic-cone' | 'roadside-object' | 'construction-decoration' {
    const types = ['traffic-cone', 'roadside-object', 'construction-decoration'] as const;
    return types[Math.floor(this.random() * types.length)];
  }

  reset(seed = 0x41c64e6d): void {
    this.randomState = seed >>> 0 || 1;
  }

  private doublePatternChance(difficulty: DifficultyLevel): number {
    switch (difficulty) {
      case DifficultyLevel.NORMAL:
        return 0.18;
      case DifficultyLevel.HARD:
        return 0.34;
      case DifficultyLevel.EXPERT:
        return 0.5;
      case DifficultyLevel.EASY:
        return 0;
    }
  }

  private shuffleLanes(): Array<-1 | 0 | 1> {
    const lanes: Array<-1 | 0 | 1> = [-1, 0, 1];
    for (let index = lanes.length - 1; index > 0; index -= 1) {
      const swapIndex = Math.floor(this.random() * (index + 1));
      [lanes[index], lanes[swapIndex]] = [lanes[swapIndex], lanes[index]];
    }
    return lanes;
  }

  private random(): number {
    this.randomState ^= this.randomState << 13;
    this.randomState ^= this.randomState >>> 17;
    this.randomState ^= this.randomState << 5;
    return (this.randomState >>> 0) / 0x100000000;
  }
}
