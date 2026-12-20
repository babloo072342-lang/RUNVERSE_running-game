import { POWER_UP_CONFIG } from '../powerups/PowerUpConfig';

export class ScoreMultiplierSystem {
  private remaining = 0;

  get isActive(): boolean {
    return this.remaining > 0;
  }

  get remainingSeconds(): number {
    return this.remaining;
  }

  get multiplier(): number {
    return this.isActive ? POWER_UP_CONFIG.scoreMultiplier.multiplier : 1;
  }

  activeSecondsIn(deltaSeconds: number): number {
    if (!Number.isFinite(deltaSeconds) || deltaSeconds < 0) {
      throw new RangeError('Score multiplier delta time must be finite and non-negative.');
    }
    return this.isActive ? Math.min(deltaSeconds, this.remaining) : 0;
  }

  activate(): void {
    this.remaining = POWER_UP_CONFIG.scoreMultiplier.durationSeconds;
  }

  update(deltaSeconds: number): boolean {
    if (!this.isActive || deltaSeconds <= 0) return false;
    this.remaining = Math.max(0, this.remaining - deltaSeconds);
    return this.remaining === 0;
  }

  reset(): void {
    this.remaining = 0;
  }
}
