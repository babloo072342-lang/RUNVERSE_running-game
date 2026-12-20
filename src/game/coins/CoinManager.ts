import * as THREE from 'three';
import { TRACK_CONFIG } from '../environment/track/TrackConfig';
import type { HitboxManager } from '../player/HitboxManager';
import type { Obstacle } from '../obstacles/Obstacle';
import { COIN_CONFIG, COIN_LANE_SEQUENCES, type CoinPatternType } from './CoinConfig';
import { CoinCollectionEffect } from './CoinCollectionEffect';
import { CoinFactory } from './CoinFactory';
import { CoinPool } from './CoinPool';

type Lane = -1 | 0 | 1;

export class CoinManager {
  private readonly factory = new CoinFactory();
  private readonly pool: CoinPool;
  private readonly collectionEffect: CoinCollectionEffect;
  private running = false;
  private elapsed = 0;
  private distance = 0;
  private nextPatternDistance = 0;
  private randomState = COIN_CONFIG.randomSeed;
  private collected = 0;

  constructor(
    scene: THREE.Scene,
    private readonly onCollected: () => void = () => {},
  ) {
    this.pool = new CoinPool(scene, this.factory);
    this.collectionEffect = new CoinCollectionEffect(scene);
  }

  get collectedCount(): number {
    return this.collected;
  }

  get activeCoinCount(): number {
    return this.pool.activeCount;
  }

  attractCoins(
    target: THREE.Vector3,
    radius: number,
    speed: number,
    deltaSeconds: number,
  ): void {
    if (deltaSeconds <= 0 || radius <= 0 || speed <= 0) return;
    const radiusSquared = radius * radius;
    for (const coin of this.pool.activeCoins) {
      const dx = coin.root.position.x - target.x;
      const dy = coin.root.position.y - target.y;
      const dz = coin.root.position.z - target.z;
      if (dx * dx + dy * dy + dz * dz <= radiusSquared) {
        coin.attractToward(target, deltaSeconds, speed);
      } else coin.stopAttraction();
    }
  }

  clearAttraction(): void {
    for (const coin of this.pool.activeCoins) coin.stopAttraction();
  }

  start(playerZ: number, obstacles: readonly Obstacle[] = []): void {
    this.stop(true);
    this.running = true;
    this.elapsed = 0;
    this.distance = 0;
    this.collected = 0;
    this.randomState = COIN_CONFIG.randomSeed;
    this.spawnPattern(
      playerZ - COIN_CONFIG.initialSpawnDistance,
      obstacles,
    );
    this.nextPatternDistance = this.randomSpacing();
  }

  update(
    deltaSeconds: number,
    runningSpeed: number,
    playerZ: number,
    distanceMeters: number,
    playerHitbox: HitboxManager['bounds'],
    obstacles: readonly Obstacle[],
  ): void {
    if (!this.running || deltaSeconds <= 0) return;
    if (
      !Number.isFinite(deltaSeconds) ||
      !Number.isFinite(runningSpeed) ||
      !Number.isFinite(distanceMeters)
    ) {
      throw new RangeError('Coin update values must be finite.');
    }

    this.elapsed += deltaSeconds;
    this.distance = distanceMeters;

    const coins = this.pool.activeCoins;
    for (let index = 0; index < coins.length; ) {
      const coin = coins[index];
      coin.update(deltaSeconds, runningSpeed, this.elapsed);

      const tooFarBehind = coin.root.position.z > playerZ + COIN_CONFIG.recycleDistance;
      const tooFarAhead = coin.root.position.z < playerZ - COIN_CONFIG.maximumAheadDistance;
      if (tooFarBehind || tooFarAhead || this.intersectsObstacle(coin.sphere, obstacles)) {
        this.pool.release(coin);
        continue;
      }

      if (playerHitbox.intersectsSphere(coin.sphere)) {
        this.collectionEffect.trigger(coin.root.position);
        this.pool.release(coin);
        this.collected += 1;
        this.onCollected();
        continue;
      }
      index += 1;
    }

    this.collectionEffect.update(deltaSeconds);

    if (runningSpeed > 0) {
      while (
        this.distance >= this.nextPatternDistance &&
        this.pool.activeCount < COIN_CONFIG.maximumActiveCoins
      ) {
        const scheduledDistance = this.nextPatternDistance;
        const spawnZ =
          playerZ -
          COIN_CONFIG.initialSpawnDistance -
          Math.max(0, this.distance - scheduledDistance);
        this.spawnPattern(spawnZ, obstacles);
        this.nextPatternDistance += this.randomSpacing();
      }
    }
  }

  stop(clearActive: boolean): void {
    this.running = false;
    if (clearActive) {
      const coins = this.pool.activeCoins;
      while (coins.length > 0) this.pool.release(coins[coins.length - 1]);
      this.collectionEffect.clear();
    }
  }

  dispose(): void {
    this.stop(true);
    this.collectionEffect.dispose();
    this.pool.dispose();
    this.factory.dispose();
  }

  private spawnPattern(spawnZ: number, obstacles: readonly Obstacle[] = []): void {
    if (this.pool.activeCount >= COIN_CONFIG.maximumActiveCoins) return;

    const pattern = this.randomPattern();
    const lane = this.randomLane();
    if (pattern === 'line') {
      for (let index = 0; index < 5; index += 1) {
        this.spawnCoin(
          lane,
          TRACK_CONFIG.roadSurfaceY + COIN_CONFIG.normalHeight,
          spawnZ - index * COIN_CONFIG.coinSpacing,
          obstacles,
        );
      }
      return;
    }

    if (pattern === 'jump-arc') {
      for (let index = 0; index < COIN_CONFIG.jumpArcHeights.length; index += 1) {
        this.spawnCoin(
          lane,
          TRACK_CONFIG.roadSurfaceY + COIN_CONFIG.jumpArcHeights[index],
          spawnZ - index * COIN_CONFIG.coinSpacing,
          obstacles,
        );
      }
      return;
    }

    const sequence = COIN_LANE_SEQUENCES[
      Math.floor(this.random() * COIN_LANE_SEQUENCES.length)
    ];
    for (let index = 0; index < sequence.length; index += 1) {
      this.spawnCoin(
        sequence[index],
        TRACK_CONFIG.roadSurfaceY + COIN_CONFIG.normalHeight,
        spawnZ - index * COIN_CONFIG.laneSequenceSpacing,
        obstacles,
      );
    }
  }

  private spawnCoin(
    lane: Lane,
    y: number,
    z: number,
    obstacles: readonly Obstacle[],
  ): void {
    const x = lane * TRACK_CONFIG.laneWidth;
    const coin = this.pool.acquire(x, y, z, this.random() * Math.PI * 2);
    if (coin && this.intersectsObstacle(coin.sphere, obstacles)) {
      this.pool.release(coin);
    }
  }

  private intersectsObstacle(
    sphere: THREE.Sphere,
    obstacles: readonly Obstacle[],
  ): boolean {
    for (const obstacle of obstacles) {
      if (obstacle.isActive && obstacle.collidable && sphere.intersectsBox(obstacle.bounds)) {
        return true;
      }
    }
    return false;
  }

  private randomPattern(): CoinPatternType {
    const value = this.random();
    return value < 0.4 ? 'line' : value < 0.7 ? 'jump-arc' : 'lane-sequence';
  }

  private randomLane(): Lane {
    return (Math.floor(this.random() * TRACK_CONFIG.laneCount) - 1) as Lane;
  }

  private randomSpacing(): number {
    return (
      COIN_CONFIG.minimumPatternSpacing +
      this.random() *
        (COIN_CONFIG.maximumPatternSpacing - COIN_CONFIG.minimumPatternSpacing)
    );
  }

  private random(): number {
    this.randomState ^= this.randomState << 13;
    this.randomState ^= this.randomState >>> 17;
    this.randomState ^= this.randomState << 5;
    return (this.randomState >>> 0) / 0x1_0000_0000;
  }
}
