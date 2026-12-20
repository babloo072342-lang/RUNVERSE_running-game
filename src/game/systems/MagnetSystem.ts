import { POWER_UP_CONFIG } from '../powerups/PowerUpConfig';

export class MagnetSystem {
  private remaining = 0;

  get isActive(): boolean {
    return this.remaining > 0;
  }

  get remainingSeconds(): number {
    return this.remaining;
  }

  activate(): void {
    this.remaining = POWER_UP_CONFIG.magnet.durationSeconds;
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
