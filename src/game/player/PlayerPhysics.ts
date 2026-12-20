import { JUMP_CONFIG, SLIDE_CONFIG } from '../config/PlayerActionConfig';
import { AnimationState } from './animation/AnimationState';
import { HitboxManager } from './HitboxManager';
import type { Player } from './Player';
import { PlayerActionState } from './PlayerActionState';

export class PlayerPhysics {
  readonly hitbox: HitboxManager;
  private currentState = PlayerActionState.GROUNDED;
  private verticalVelocity = 0;
  private jumpHeight = 0;
  private actionElapsed = 0;
  private actionCooldown = 0;
  private readonly collisionIds: string[] = [];

  constructor(
    private readonly player: Player,
    private readonly collectCollisions: (bounds: HitboxManager['bounds'], output: string[]) => number,
  ) {
    this.hitbox = new HitboxManager(player);
  }

  get state(): PlayerActionState {
    return this.currentState;
  }

  get velocityY(): number {
    return this.verticalVelocity;
  }

  get height(): number {
    return this.jumpHeight;
  }

  get collisions(): readonly string[] {
    return this.collisionIds;
  }

  jump(): boolean {
    if (this.currentState !== PlayerActionState.GROUNDED || this.actionCooldown > 0) return false;
    this.currentState = PlayerActionState.JUMPING;
    this.verticalVelocity = JUMP_CONFIG.jumpVelocity;
    this.jumpHeight = 0;
    this.actionElapsed = 0;
    this.actionCooldown = JUMP_CONFIG.minimumJumpCooldown;
    this.updateVisualState();
    return true;
  }

  slide(): boolean {
    if (this.currentState !== PlayerActionState.GROUNDED || this.actionCooldown > 0) return false;
    this.currentState = PlayerActionState.SLIDING;
    this.actionElapsed = 0;
    this.actionCooldown = SLIDE_CONFIG.minimumCooldown;
    this.updateVisualState();
    return true;
  }

  update(deltaSeconds: number): void {
    if (!Number.isFinite(deltaSeconds)) {
      throw new RangeError('Player physics delta time must be finite.');
    }
    if (deltaSeconds <= 0) return;

    this.actionCooldown = Math.max(0, this.actionCooldown - deltaSeconds);

    if (
      this.currentState === PlayerActionState.JUMPING ||
      this.currentState === PlayerActionState.FALLING
    ) {
      this.verticalVelocity -= JUMP_CONFIG.gravity * deltaSeconds;
      this.jumpHeight = Math.min(
        JUMP_CONFIG.maximumHeight,
        Math.max(0, this.jumpHeight + this.verticalVelocity * deltaSeconds),
      );
      if (this.jumpHeight >= JUMP_CONFIG.maximumHeight && this.verticalVelocity > 0) {
        this.verticalVelocity = 0;
      }
      this.player.setVerticalOffset(this.jumpHeight);

      if (this.verticalVelocity <= 0 && this.currentState === PlayerActionState.JUMPING) {
        this.currentState = PlayerActionState.FALLING;
        this.updateVisualState();
      }
      if (this.jumpHeight === 0 && this.currentState === PlayerActionState.FALLING) {
        this.verticalVelocity = 0;
        this.currentState = PlayerActionState.LANDING;
        this.actionElapsed = 0;
        this.updateVisualState();
      }
    } else if (this.currentState === PlayerActionState.SLIDING) {
      this.actionElapsed += deltaSeconds;
      if (this.actionElapsed >= SLIDE_CONFIG.duration) {
        this.currentState = PlayerActionState.GROUNDED;
        this.actionElapsed = 0;
        this.updateVisualState();
      }
    } else if (this.currentState === PlayerActionState.LANDING) {
      this.actionElapsed += deltaSeconds;
      if (this.actionElapsed >= JUMP_CONFIG.landingDuration) {
        this.currentState = PlayerActionState.GROUNDED;
        this.actionElapsed = 0;
        this.updateVisualState();
      }
    }

    this.hitbox.update(this.currentState);
    this.collectCollisions(this.hitbox.bounds, this.collisionIds);
  }

  reset(): void {
    this.currentState = PlayerActionState.GROUNDED;
    this.verticalVelocity = 0;
    this.jumpHeight = 0;
    this.actionElapsed = 0;
    this.actionCooldown = 0;
    this.player.setVerticalOffset(0);
    this.updateVisualState();
    this.hitbox.update(this.currentState);
    this.collisionIds.length = 0;
  }

  resume(): void {
    this.updateVisualState();
  }

  private updateVisualState(): void {
    const animation =
      this.currentState === PlayerActionState.JUMPING
        ? AnimationState.JUMPING
        : this.currentState === PlayerActionState.FALLING
          ? AnimationState.FALLING
          : this.currentState === PlayerActionState.LANDING
            ? AnimationState.LANDING
            : this.currentState === PlayerActionState.SLIDING
              ? AnimationState.SLIDING
              : AnimationState.RUNNING;
    this.player.setAnimation(animation);
    this.hitbox.update(this.currentState);
  }
}
