import {
  PLAYER_MOVEMENT_CONFIG,
  type LaneDirection,
} from '../config/MovementConfig';
import { Player } from './Player';
import { LaneManager, type LaneIndex } from './LaneManager';

export class PlayerMovement {
  readonly lanes = new LaneManager();
  private startX = 0;
  private targetX = 0;
  private elapsed = 0;
  private leanDirection = 0;
  private transitioning = false;

  constructor(private readonly player: Player) {}

  get currentLane(): LaneIndex {
    return this.lanes.currentLane;
  }

  get isTransitioning(): boolean {
    return this.transitioning;
  }

  move(direction: LaneDirection): boolean {
    if (!this.lanes.move(direction)) return false;

    this.startX = this.player.getModel().position.x;
    this.targetX = this.lanes.targetX;
    this.elapsed = 0;
    this.leanDirection = Math.sign(this.targetX - this.startX);
    this.transitioning = Math.abs(this.targetX - this.startX) > 0.0001;

    if (!this.transitioning) {
      this.player.setLaneX(this.targetX);
      this.player.setBodyLean(0);
    }
    return true;
  }

  update(deltaSeconds: number): void {
    if (!Number.isFinite(deltaSeconds)) {
      throw new RangeError('Player movement delta time must be finite.');
    }
    if (!this.transitioning || deltaSeconds <= 0) return;

    this.elapsed = Math.min(
      this.elapsed + deltaSeconds,
      PLAYER_MOVEMENT_CONFIG.laneSwitchDuration,
    );
    const progress = this.elapsed / PLAYER_MOVEMENT_CONFIG.laneSwitchDuration;
    const easedProgress =
      PLAYER_MOVEMENT_CONFIG.movementEasing === 'easeOutCubic'
        ? 1 - (1 - progress) ** 3
        : progress;

    this.player.setLaneX(this.startX + (this.targetX - this.startX) * easedProgress);
    if (PLAYER_MOVEMENT_CONFIG.enableBodyLean) {
      this.player.setBodyLean(
        -this.leanDirection *
          PLAYER_MOVEMENT_CONFIG.maxBodyLeanRadians *
          Math.sin(progress * Math.PI),
      );
    }

    if (progress === 1) {
      this.transitioning = false;
      this.leanDirection = 0;
      this.player.setLaneX(this.targetX);
      this.player.setBodyLean(0);
    }
  }

  reset(): void {
    this.lanes.reset();
    this.startX = this.lanes.targetX;
    this.targetX = this.lanes.targetX;
    this.elapsed = 0;
    this.leanDirection = 0;
    this.transitioning = false;
    this.player.setLaneX(this.lanes.targetX);
    this.player.setBodyLean(0);
  }
}
