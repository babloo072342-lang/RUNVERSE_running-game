import * as THREE from 'three';
import { OBSTACLE_CONFIG, type ObstacleType } from './ObstacleConfig';
import { Obstacle } from './Obstacle';
import { ObstacleFactory } from './ObstacleFactory';

export class ObstaclePool {
  private readonly available = new Map<ObstacleType, Obstacle[]>();
  private readonly active: Obstacle[] = [];
  private readonly all: Obstacle[] = [];

  constructor(
    private readonly scene: THREE.Scene,
    private readonly factory: ObstacleFactory,
    private readonly capacity = OBSTACLE_CONFIG.maximumPooledObstacles,
  ) {}

  get activeObstacles(): readonly Obstacle[] {
    return this.active;
  }

  get activeCount(): number {
    return this.active.length;
  }

  acquire(
    type: ObstacleType,
    id: string,
    lane: Obstacle['lane'],
    x: number,
    z: number,
  ): Obstacle | undefined {
    let obstacle = this.available.get(type)?.pop();
    if (!obstacle) {
      if (this.all.length >= this.capacity) return undefined;
      obstacle = new Obstacle(type, this.factory.createVisual(type));
      this.all.push(obstacle);
      this.scene.add(obstacle.root);
    }

    obstacle.activate(id, lane, x, z);
    this.active.push(obstacle);
    return obstacle;
  }

  release(obstacle: Obstacle): void {
    const index = this.active.indexOf(obstacle);
    if (index < 0) return;
    this.active.splice(index, 1);
    obstacle.deactivate();
    const bucket = this.available.get(obstacle.type) ?? [];
    bucket.push(obstacle);
    this.available.set(obstacle.type, bucket);
  }

  dispose(): void {
    for (const obstacle of this.all) {
      obstacle.root.removeFromParent();
      obstacle.deactivate();
    }
    this.active.length = 0;
    this.available.clear();
    this.all.length = 0;
  }
}
