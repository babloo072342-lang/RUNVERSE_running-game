import * as THREE from 'three';
import {
  OBSTACLE_DEFINITIONS,
  type ObstacleCategory,
  type ObstacleLane,
  type ObstacleType,
} from './ObstacleConfig';

export class Obstacle {
  readonly root = new THREE.Group();
  readonly bounds = new THREE.Box3();
  readonly sweptBounds = new THREE.Box3();
  private readonly previousBounds = new THREE.Box3();
  private readonly center = new THREE.Vector3();
  private readonly size: THREE.Vector3;
  private active = false;
  lane: ObstacleLane | null = null;
  id = '';

  constructor(
    readonly type: ObstacleType,
    visual: THREE.Group,
    private readonly definition = OBSTACLE_DEFINITIONS[type],
  ) {
    this.root.name = `Obstacle:${type}`;
    this.root.add(visual);
    this.size = new THREE.Vector3(...definition.size);
  }

  get category(): ObstacleCategory {
    return this.definition.category;
  }

  get collidable(): boolean {
    return this.definition.collidable;
  }

  get isActive(): boolean {
    return this.active;
  }

  activate(id: string, lane: ObstacleLane | null, x: number, z: number): void {
    this.id = id;
    this.lane = lane;
    this.root.position.set(x, 0, z);
    this.root.visible = true;
    this.active = true;
    this.updateBounds();
  }

  moveZ(distance: number): void {
    this.previousBounds.copy(this.bounds);
    this.root.position.z += distance;
    this.updateBounds();
    this.sweptBounds.union(this.previousBounds);
  }

  updateBounds(): void {
    this.center.set(
      this.root.position.x,
      this.definition.centerY,
      this.root.position.z,
    );
    this.bounds.setFromCenterAndSize(this.center, this.size);
    this.sweptBounds.copy(this.bounds);
  }

  deactivate(): void {
    this.active = false;
    this.lane = null;
    this.id = '';
    this.root.visible = false;
  }
}
