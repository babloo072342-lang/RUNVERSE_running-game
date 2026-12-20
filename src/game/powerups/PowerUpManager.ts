import * as THREE from 'three';
import type { CoinManager } from '../coins/CoinManager';
import type { CollisionManager } from '../systems/CollisionManager';
import { MagnetSystem } from '../systems/MagnetSystem';
import { ScoreMultiplierSystem } from '../systems/ScoreMultiplierSystem';
import { ShieldSystem } from '../systems/ShieldSystem';
import type { Obstacle } from '../obstacles/Obstacle';
import { TRACK_CONFIG } from '../environment/track/TrackConfig';
import {
  POWER_UP_CONFIG,
  type PowerUpLane,
  type PowerUpSpawnRequest,
  type PowerUpStatusCollection,
} from './PowerUpConfig';
import { PowerUpEffectManager } from './PowerUpEffectManager';
import { PowerUpFactory } from './PowerUpFactory';
import { PowerUpPool } from './PowerUpPool';
import { PowerUpSpawner } from './PowerUpSpawner';
import type { PowerUp } from './PowerUp';

export type PowerUpAudioEvent = 'power-up-collected' | 'shield-blocked';

export class PowerUpManager {
  private readonly factory = new PowerUpFactory();
  private readonly pool: PowerUpPool;
  private readonly spawner = new PowerUpSpawner();
  private readonly magnet = new MagnetSystem();
  private readonly shield = new ShieldSystem();
  private readonly scoreMultiplier = new ScoreMultiplierSystem();
  private readonly effects: PowerUpEffectManager;
  private readonly activeById = new Map<string, PowerUp>();
  private readonly unregisterCollision = new Map<string, () => void>();
  private readonly spawnSphere = new THREE.Sphere(
    new THREE.Vector3(),
    POWER_UP_CONFIG.pickup.radius,
  );
  private readonly magnetTarget = new THREE.Vector3();
  private readonly status: PowerUpStatusCollection = {
    magnet: {
      active: false,
      remainingSeconds: 0,
      durationSeconds: POWER_UP_CONFIG.magnet.durationSeconds,
      usesRemaining: 0,
      multiplier: 1,
    },
    shield: {
      active: false,
      remainingSeconds: 0,
      durationSeconds: POWER_UP_CONFIG.shield.durationSeconds,
      usesRemaining: 0,
      multiplier: 1,
    },
    scoreMultiplier: {
      active: false,
      remainingSeconds: 0,
      durationSeconds: POWER_UP_CONFIG.scoreMultiplier.durationSeconds,
      usesRemaining: 0,
      multiplier: POWER_UP_CONFIG.scoreMultiplier.multiplier,
    },
  };
  private readonly handleSpawnRequest = (request: PowerUpSpawnRequest): void => {
    this.spawn(request, this.obstaclesForSpawn);
  };
  private obstaclesForSpawn: readonly Obstacle[] = [];
  private running = false;
  private elapsed = 0;
  private collectedCountValue = 0;

  constructor(
    scene: THREE.Scene,
    private readonly player: THREE.Object3D,
    private readonly collisions: CollisionManager,
    private readonly coins: CoinManager,
    private readonly onAudioEvent: (event: PowerUpAudioEvent) => void = () => {},
    private readonly onStatusUpdate: (status: PowerUpStatusCollection) => void = () => {},
  ) {
    this.pool = new PowerUpPool(scene, this.factory);
    this.effects = new PowerUpEffectManager(player, scene);
    this.syncStatus();
  }

  get hudStatus(): PowerUpStatusCollection {
    return this.status;
  }

  get distanceScoreMultiplier(): number {
    return this.scoreMultiplier.multiplier;
  }

  scoreMultiplierActiveSeconds(deltaSeconds: number): number {
    return this.scoreMultiplier.activeSecondsIn(deltaSeconds);
  }

  get activePickupCount(): number {
    return this.pool.activeCount;
  }

  get collectedCount(): number {
    return this.collectedCountValue;
  }

  start(): void {
    this.stop();
    this.running = true;
    this.elapsed = 0;
    this.collectedCountValue = 0;
    this.spawner.start();
    this.syncStatus();
  }

  update(
    deltaSeconds: number,
    runningSpeed: number,
    playerHitbox: THREE.Box3,
    obstacles: readonly Obstacle[],
  ): void {
    if (!this.running || deltaSeconds <= 0) return;
    if (!Number.isFinite(deltaSeconds) || !Number.isFinite(runningSpeed)) {
      throw new RangeError('Power-up update values must be finite.');
    }

    this.elapsed += deltaSeconds;
    if (this.magnet.update(deltaSeconds)) this.coins.clearAttraction();
    this.shield.update(deltaSeconds);
    this.scoreMultiplier.update(deltaSeconds);

    const pickups = this.pool.activePowerUps;
    for (let index = 0; index < pickups.length; ) {
      const pickup = pickups[index];
      pickup.update(deltaSeconds, runningSpeed, this.elapsed);
      if (
        pickup.root.position.z > this.player.position.z + POWER_UP_CONFIG.pickup.recycleDistance ||
        pickup.root.position.z <
          this.player.position.z - POWER_UP_CONFIG.pickup.maximumAheadDistance ||
        this.intersectsObstacle(pickup.sphere, obstacles)
      ) {
        this.release(pickup);
        continue;
      }

      if (playerHitbox.intersectsBox(pickup.bounds)) {
        this.collect(pickup);
        continue;
      }
      index += 1;
    }

    if (this.magnet.isActive) {
      this.magnetTarget.set(
        this.player.position.x,
        this.player.position.y + 1.35,
        this.player.position.z,
      );
      this.coins.attractCoins(
        this.magnetTarget,
        POWER_UP_CONFIG.magnet.attractionRadius,
        POWER_UP_CONFIG.magnet.attractionSpeed,
        deltaSeconds,
      );
    }

    this.obstaclesForSpawn = obstacles;
    this.spawner.update(
      deltaSeconds,
      runningSpeed,
      this.player.position.z,
      this.handleSpawnRequest,
    );
    this.syncStatus();
    this.effects.update(deltaSeconds, this.status);
    this.onStatusUpdate(this.status);
  }

  collectCollisions(collisionIds: readonly string[]): void {
    for (const id of collisionIds) {
      const pickup = this.activeById.get(id);
      if (pickup) this.collect(pickup);
    }
  }

  blockObstacleCollision(): boolean {
    if (!this.shield.tryBlockCollision()) return false;

    this.magnetTarget.set(
      this.player.position.x,
      this.player.position.y + 1.35,
      this.player.position.z,
    );
    this.effects.triggerShieldBlock(this.magnetTarget);
    this.onAudioEvent('shield-blocked');
    this.syncStatus();
    this.onStatusUpdate(this.status);
    return true;
  }

  stop(): void {
    this.running = false;
    this.spawner.stop();
    const pickups = this.pool.activePowerUps;
    while (pickups.length > 0) this.release(pickups[pickups.length - 1]);
    this.magnet.reset();
    this.shield.reset();
    this.scoreMultiplier.reset();
    this.coins.clearAttraction();
    this.elapsed = 0;
    this.effects.clear();
    this.syncStatus();
    this.onStatusUpdate(this.status);
  }

  dispose(): void {
    this.stop();
    this.effects.dispose();
    this.pool.dispose();
    this.factory.dispose();
    this.activeById.clear();
    this.unregisterCollision.clear();
  }

  private collect(pickup: PowerUp): void {
    if (!pickup.isActive || !this.activeById.has(pickup.id)) return;

    this.collectedCountValue += 1;
    this.effects.triggerCollection(pickup.root.position, pickup.type);
    if (pickup.type === 'coin-magnet') this.magnet.activate();
    else if (pickup.type === 'shield') this.shield.activate();
    else this.scoreMultiplier.activate();

    this.release(pickup);
    this.onAudioEvent('power-up-collected');
    this.syncStatus();
    this.onStatusUpdate(this.status);
  }

  private spawn(request: PowerUpSpawnRequest, obstacles: readonly Obstacle[]): void {
    if (this.pool.activeCount >= POWER_UP_CONFIG.pickup.maximumActive) return;

    const lanes: PowerUpLane[] = [
      request.lane,
      ...([-1, 0, 1] as const).filter((lane) => lane !== request.lane),
    ];
    for (const lane of lanes) {
      const x = lane * TRACK_CONFIG.laneWidth;
      const y = TRACK_CONFIG.roadSurfaceY + POWER_UP_CONFIG.pickup.height;
      this.spawnSphere.center.set(x, y, request.z);
      if (this.isSpawnBlocked(this.spawnSphere, obstacles)) continue;

      const pickup = this.pool.acquire(
        request.type,
        x,
        y,
        request.z,
        this.elapsed * 1.73,
      );
      if (!pickup) return;

      this.activeById.set(pickup.id, pickup);
      this.unregisterCollision.set(
        pickup.id,
        this.collisions.register(pickup.id, pickup.bounds),
      );
      return;
    }
  }

  private isSpawnBlocked(
    sphere: THREE.Sphere,
    obstacles: readonly Obstacle[],
  ): boolean {
    for (const obstacle of obstacles) {
      if (obstacle.isActive && sphere.intersectsBox(obstacle.bounds)) return true;
    }
    for (const pickup of this.pool.activePowerUps) {
      if (sphere.intersectsBox(pickup.bounds)) return true;
    }
    return false;
  }

  private intersectsObstacle(
    sphere: THREE.Sphere,
    obstacles: readonly Obstacle[],
  ): boolean {
    for (const obstacle of obstacles) {
      if (obstacle.isActive && sphere.intersectsBox(obstacle.bounds)) return true;
    }
    return false;
  }

  private release(pickup: PowerUp): void {
    const unregister = this.unregisterCollision.get(pickup.id);
    if (unregister) unregister();
    this.unregisterCollision.delete(pickup.id);
    this.activeById.delete(pickup.id);
    this.pool.release(pickup);
  }

  private syncStatus(): void {
    this.status.magnet.active = this.magnet.isActive;
    this.status.magnet.remainingSeconds = this.magnet.remainingSeconds;
    this.status.shield.active = this.shield.isActive;
    this.status.shield.remainingSeconds = this.shield.remainingSeconds;
    this.status.shield.usesRemaining = this.shield.usesRemaining;
    this.status.scoreMultiplier.active = this.scoreMultiplier.isActive;
    this.status.scoreMultiplier.remainingSeconds =
      this.scoreMultiplier.remainingSeconds;
    this.status.scoreMultiplier.multiplier = this.scoreMultiplier.multiplier;
  }
}
