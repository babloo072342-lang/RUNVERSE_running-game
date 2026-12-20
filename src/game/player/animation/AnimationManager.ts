import { PLAYER_CONFIG } from '../PlayerConfig';
import type { CharacterRig } from '../model/CharacterModel';
import { AnimationState } from './AnimationState';
import { IdleAnimation } from './IdleAnimation';
import { JumpAnimation } from './JumpAnimation';
import { RunAnimation } from './RunAnimation';
import { SlideAnimation } from './SlideAnimation';

export class AnimationManager {
  private currentState = AnimationState.IDLE;
  private runWeight = 0;
  private targetRunWeight = 0;
  private airWeight = 0;
  private targetAirWeight = 0;
  private slideWeight = 0;
  private targetSlideWeight = 0;
  private elapsed = 0;

  constructor(private readonly rig: CharacterRig) {}

  get state(): AnimationState {
    return this.currentState;
  }

  setAnimation(state: AnimationState): void {
    this.currentState = state;
    this.targetRunWeight = state === AnimationState.RUNNING ? 1 : 0;
    this.targetAirWeight =
      state === AnimationState.JUMPING ||
      state === AnimationState.FALLING ||
      state === AnimationState.LANDING
        ? 1
        : 0;
    this.targetSlideWeight = state === AnimationState.SLIDING ? 1 : 0;
  }

  update(deltaSeconds: number, reducedMotion = false): void {
    if (!Number.isFinite(deltaSeconds)) {
      throw new RangeError('Animation delta time must be finite.');
    }
    if (reducedMotion) {
      this.runWeight = this.targetRunWeight;
      this.airWeight = this.targetAirWeight;
      this.slideWeight = this.targetSlideWeight;
    } else if (deltaSeconds > 0) {
      this.elapsed += deltaSeconds;
      const blend = 1 - Math.exp(-PLAYER_CONFIG.animationBlendRate * deltaSeconds);
      this.runWeight += (this.targetRunWeight - this.runWeight) * blend;
      this.airWeight += (this.targetAirWeight - this.airWeight) * blend;
      this.slideWeight += (this.targetSlideWeight - this.slideWeight) * blend;
    }

    IdleAnimation.apply(this.rig, this.elapsed, 1 - this.runWeight);
    RunAnimation.apply(
      this.rig,
      this.elapsed * Math.PI * 2 * PLAYER_CONFIG.runCyclesPerSecond,
      this.runWeight,
    );
    JumpAnimation.apply(this.rig, this.currentState, this.airWeight);
    SlideAnimation.apply(this.rig, this.slideWeight);
  }
}
