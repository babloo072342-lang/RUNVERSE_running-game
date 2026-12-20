import { DISTANCE_CONFIG } from '../config/EconomyConfig';

export class DistanceTracker {
  private distance = 0;

  get distanceMeters(): number {
    return this.distance;
  }

  update(deltaSeconds: number, runningSpeed: number): number {
    if (!Number.isFinite(deltaSeconds) || !Number.isFinite(runningSpeed)) {
      throw new RangeError('Distance update values must be finite.');
    }
    if (deltaSeconds <= 0 || runningSpeed <= 0) return this.distance;

    this.distance +=
      runningSpeed * deltaSeconds * DISTANCE_CONFIG.metersPerWorldUnit;
    return this.distance;
  }

  reset(): void {
    this.distance = 0;
  }
}
