import * as THREE from 'three';
import { CollisionManager } from '../systems/CollisionManager';
import { DifficultyManager, type DifficultyLevel } from '../systems/DifficultyManager';
import { OBSTACLE_CONFIG, type ObstacleType } from './ObstacleConfig';
import { ObstacleDebugView } from './ObstacleDebugView';
import { ObstacleFactory } from './ObstacleFactory';
import type { Obstacle } from './Obstacle';
import { ObstaclePatternManager } from './ObstaclePatternManager';
import { ObstaclePool } from './ObstaclePool';
import { ObstacleSpawner } from './ObstacleSpawner';

export class ObstacleManager {
  private readonly factory = new ObstacleFactory();
  private readonly pool: ObstaclePool;
  private readonly patterns = new ObstaclePatternManager(OBSTACLE_CONFIG.randomSeed);
  private readonly spawner = new ObstacleSpawner();
  private readonly difficulty = new DifficultyManager();
  private readonly unregisterCollision = new Map<string, () => void>();
  private readonly debugView: ObstacleDebugView | undefined;
  private nextObstacleId = 0;
  private distance = 0;
  private lastPlayerZ = 0;
  private running = false;

  constructor(
    scene: THREE.Scene,
    private readonly collisions: CollisionManager,
    debugParent?: HTMLElement,
    enableDebug = false,
  ) {
    this.pool = new ObstaclePool(scene, this.factory);
    if (enableDebug && debugParent) this.debugView = new ObstacleDebugView(scene, debugParent);
  }

  get activeObstacles(): readonly Obstacle[] {
    return this.pool.activeObstacles;
  }

  get distanceMeters(): number {
    return this.distance;
  }

  get currentDifficulty(): DifficultyLevel {
    return this.difficulty.currentDifficulty;
  }

  start(playerZ: number): void {
    this.stop(true);
    this.running = true;
    this.distance = 0;
    this.lastPlayerZ = playerZ;
    this.difficulty.reset();
    this.patterns.reset(OBSTACLE_CONFIG.randomSeed);
    this.spawner.reset(this.difficulty.spawnSpacing);
    this.spawnGroup(playerZ - OBSTACLE_CONFIG.initialSpawnDistance, playerZ);
  }

  update(deltaSeconds: number, runningSpeed: number, playerZ: number): void {
    if (!this.running || deltaSeconds <= 0) return;
    if (!Number.isFinite(deltaSeconds) || !Number.isFinite(runningSpeed)) {
      throw new RangeError('Obstacle update values must be finite.');
    }

    const forwardDistance = Math.max(0, runningSpeed) * deltaSeconds;
    this.lastPlayerZ = playerZ;
    this.distance += forwardDistance;
    this.difficulty.update(forwardDistance);

    const obstacles = this.pool.activeObstacles;
    for (let index = 0; index < obstacles.length; ) {
      const obstacle = obstacles[index];
      obstacle.moveZ(runningSpeed * deltaSeconds);
      if (obstacle.root.position.z > playerZ + OBSTACLE_CONFIG.recycleDistance) {
        this.release(obstacle);
      } else {
        index += 1;
      }
    }

    if (runningSpeed > 0) {
      while (
        this.spawner.isDueAt(this.distance) &&
        this.pool.activeCount < OBSTACLE_CONFIG.maximumActiveObstacles
      ) {
        const scheduledDistance = this.spawner.scheduledDistance;
        const spawnZ =
          playerZ -
          OBSTACLE_CONFIG.initialSpawnDistance -
          Math.max(0, this.distance - scheduledDistance);
        this.spawnGroup(spawnZ, playerZ);
        this.spawner.advance(this.difficulty.spawnSpacing, this.distance);
      }
    }

    this.debugView?.update(
      deltaSeconds,
      obstacles,
      this.difficulty,
      playerZ,
    );
  }

  hasCollision(collisionIds: readonly string[]): boolean {
    for (const id of collisionIds) {
      if (this.unregisterCollision.has(id)) return true;
    }
    return false;
  }

  consumeCollisions(collisionIds: readonly string[]): void {
    for (const id of collisionIds) {
      if (!this.unregisterCollision.has(id)) continue;
      const obstacle = this.pool.activeObstacles.find((candidate) => candidate.id === id);
      if (obstacle) this.release(obstacle);
    }
  }

  stop(clearActive: boolean): void {
    this.running = false;
    if (clearActive) {
      const obstacles = this.pool.activeObstacles;
      while (obstacles.length > 0) this.release(obstacles[obstacles.length - 1]);
    }
    this.debugView?.update(
      OBSTACLE_CONFIG.debugUpdateInterval,
      this.pool.activeObstacles,
      this.difficulty,
      this.lastPlayerZ,
    );
  }

  dispose(): void {
    this.stop(true);
    this.debugView?.dispose();
    this.pool.dispose();
    this.factory.dispose();
    this.unregisterCollision.clear();
  }

  private spawnGroup(z: number, playerZ: number): void {
    const availableSlots = OBSTACLE_CONFIG.maximumActiveObstacles - this.pool.activeCount;
    if (availableSlots <= 0) return;

    const pattern = this.patterns.generate(this.difficulty.currentDifficulty);
    if (!this.patterns.isValid(pattern)) {
      throw new Error('Obstacle pattern validation rejected a generated pattern.');
    }
    const specs = pattern.slice(0, availableSlots);
    for (const spec of specs) {
      const x = OBSTACLE_CONFIG.laneCenters[spec.lane + 1];
      this.activateObstacle(spec.type, spec.lane, x, z, playerZ);
    }

    if (
      this.pool.activeCount < OBSTACLE_CONFIG.maximumActiveObstacles &&
      this.patterns.shouldSpawnDecoration()
    ) {
      const side = this.patterns.nextRoadsideSide();
      const type: ObstacleType = this.patterns.nextDecorationType();
      this.activateObstacle(
        type,
        null,
        side * OBSTACLE_CONFIG.roadsideX,
        z,
        playerZ,
      );
    }
  }

  private activateObstacle(
    type: ObstacleType,
    lane: -1 | 0 | 1 | null,
    x: number,
    z: number,
    playerZ: number,
  ): void {
    const id = `obstacle-${this.nextObstacleId++}`;
    const obstacle = this.pool.acquire(type, id, lane, x, z);
    if (!obstacle) return;
    if (obstacle.collidable) {
      this.unregisterCollision.set(
        id,
        this.collisions.register(id, obstacle.sweptBounds),
      );
    }
    if (z > playerZ - OBSTACLE_CONFIG.initialSpawnDistance + 0.01) {
      throw new Error('An obstacle spawned inside the protected player reaction distance.');
    }
  }

  private release(obstacle: Obstacle): void {
    this.unregisterCollision.get(obstacle.id)?.();
    this.unregisterCollision.delete(obstacle.id);
    this.pool.release(obstacle);
  }
}
