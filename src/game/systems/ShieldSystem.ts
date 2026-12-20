import { POWER_UP_CONFIG } from '../powerups/PowerUpConfig';

export class ShieldSystem {
  private remaining = 0;
  private uses = 0;

  get isActive(): boolean {
    return this.remaining > 0;
  }

  get remainingSeconds(): number {
    return this.remaining;
  }

  get usesRemaining(): number {
    return this.uses;
  }

  activate(): void {
    this.remaining = POWER_UP_CONFIG.shield.durationSeconds;
    this.uses = POWER_UP_CONFIG.shield.protectionUses;
  }

  tryBlockCollision(): boolean {
    if (!this.isActive || this.uses <= 0) return false;
    this.uses -= 1;
    return true;
  }

  update(deltaSeconds: number): boolean {
    if (!this.isActive || deltaSeconds <= 0) return false;
    this.remaining = Math.max(0, this.remaining - deltaSeconds);
    if (this.remaining === 0) {
      this.uses = 0;
      return true;
    }
    return false;
  }

  reset(): void {
    this.remaining = 0;
    this.uses = 0;
  }
}
