import { PLAYER_MOVEMENT_CONFIG, type LaneDirection } from '../config/MovementConfig';

export type LaneIndex = -1 | 0 | 1;

export class LaneManager {
  private lane: LaneIndex = 0;

  get currentLane(): LaneIndex {
    return this.lane;
  }

  get targetX(): number {
    return this.lane * PLAYER_MOVEMENT_CONFIG.laneWidth;
  }

  move(direction: LaneDirection): boolean {
    const nextLane = this.lane + (direction === 'left' ? -1 : 1);
    if (
      nextLane < PLAYER_MOVEMENT_CONFIG.minLane ||
      nextLane > PLAYER_MOVEMENT_CONFIG.maxLane
    ) {
      return false;
    }

    if (nextLane === -1 || nextLane === 0 || nextLane === 1) {
      this.lane = nextLane;
      return true;
    }
    return false;
  }

  reset(): void {
    this.lane = 0;
  }
}
