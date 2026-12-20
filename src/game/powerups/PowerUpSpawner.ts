import { TRACK_CONFIG } from '../environment/track/TrackConfig';
import {
  POWER_UP_CONFIG,
  POWER_UP_TYPES,
  type PowerUpLane,
  type PowerUpSpawnRequest,
} from './PowerUpConfig';

export class PowerUpSpawner {
  private running = false;
  private elapsed = 0;
  private nextSpawnAt = 0;
  private typeIndex = 0;
  private laneIndex = 0;
  private randomState = POWER_UP_CONFIG.spawning.randomSeed;
  private readonly laneOrder: PowerUpLane[] = [-1, 0, 1];

  start(): void {
    this.running = true;
    this.elapsed = 0;
    this.randomState = POWER_UP_CONFIG.spawning.randomSeed;
    this.shuffleLanes();
    this.typeIndex = Math.floor(this.random() * POWER_UP_TYPES.length);
    this.laneIndex = 0;
    this.nextSpawnAt = this.randomInterval();
  }

  update(
    deltaSeconds: number,
    runningSpeed: number,
    playerZ: number,
    spawn: (request: PowerUpSpawnRequest) => void,
  ): void {
    if (!this.running || deltaSeconds <= 0 || runningSpeed <= 0) return;
    if (!Number.isFinite(deltaSeconds) || !Number.isFinite(runningSpeed)) {
      throw new RangeError('Power-up spawner values must be finite.');
    }

    this.elapsed += deltaSeconds;
    while (this.elapsed >= this.nextSpawnAt) {
      const scheduledTime = this.nextSpawnAt;
      const type = POWER_UP_TYPES[this.typeIndex];
      const lane = this.laneOrder[this.laneIndex];
      if (!type || lane === undefined) {
        throw new Error('Power-up spawn sequence is invalid.');
      }

      spawn({
        type,
        lane,
        z:
          playerZ -
          POWER_UP_CONFIG.pickup.initialSpawnDistance -
          Math.max(0, this.elapsed - scheduledTime) * runningSpeed,
      });

      this.typeIndex = (this.typeIndex + 1) % POWER_UP_TYPES.length;
      this.laneIndex += 1;
      if (this.laneIndex >= TRACK_CONFIG.laneCount) {
        this.shuffleLanes();
        this.laneIndex = 0;
      }
      this.nextSpawnAt += this.randomInterval();
    }
  }

  stop(): void {
    this.running = false;
    this.elapsed = 0;
    this.nextSpawnAt = 0;
  }

  private shuffleLanes(): void {
    for (let index = this.laneOrder.length - 1; index > 0; index -= 1) {
      const swapIndex = Math.floor(this.random() * (index + 1));
      [this.laneOrder[index], this.laneOrder[swapIndex]] = [
        this.laneOrder[swapIndex],
        this.laneOrder[index],
      ];
    }
  }

  private randomInterval(): number {
    return (
      POWER_UP_CONFIG.spawning.minimumIntervalSeconds +
      this.random() *
        (POWER_UP_CONFIG.spawning.maximumIntervalSeconds -
          POWER_UP_CONFIG.spawning.minimumIntervalSeconds)
    );
  }

  private random(): number {
    this.randomState ^= this.randomState << 13;
    this.randomState ^= this.randomState >>> 17;
    this.randomState ^= this.randomState << 5;
    return (this.randomState >>> 0) / 0x1_0000_0000;
  }
}
