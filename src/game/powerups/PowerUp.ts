import * as THREE from 'three';
import { POWER_UP_CONFIG, type PowerUpType } from './PowerUpConfig';

export class PowerUp {
  readonly root = new THREE.Group();
  readonly sphere = new THREE.Sphere(new THREE.Vector3(), POWER_UP_CONFIG.pickup.radius);
  readonly bounds = new THREE.Box3();
  readonly id: string;
  private readonly boundsSize = new THREE.Vector3(
    POWER_UP_CONFIG.pickup.radius * 2,
    POWER_UP_CONFIG.pickup.radius * 2,
    POWER_UP_CONFIG.pickup.radius * 2,
  );
  private active = false;
  private baseY = 0;
  private phase = 0;

  constructor(
    id: string,
    readonly type: PowerUpType,
    private readonly visual: THREE.Group,
  ) {
    this.id = id;
    this.root.name = `PowerUp:${type}`;
    this.root.add(visual);
    this.root.visible = false;
  }

  get isActive(): boolean {
    return this.active;
  }

  activate(x: number, y: number, z: number, phase: number): void {
    this.root.position.set(x, y, z);
    this.baseY = y;
    this.phase = phase;
    this.active = true;
    this.root.visible = true;
    this.updateBounds();
  }

  update(deltaSeconds: number, runningSpeed: number, elapsed: number): void {
    this.root.position.z += runningSpeed * deltaSeconds;
    this.root.position.y =
      this.baseY +
      Math.sin(elapsed * POWER_UP_CONFIG.pickup.floatFrequency + this.phase) *
        POWER_UP_CONFIG.pickup.floatAmplitude;
    this.visual.rotation.y += POWER_UP_CONFIG.pickup.rotationSpeed * deltaSeconds;
    this.updateBounds();
  }

  deactivate(): void {
    this.active = false;
    this.root.visible = false;
  }

  private updateBounds(): void {
    this.sphere.center.copy(this.root.position);
    this.bounds.setFromCenterAndSize(this.root.position, this.boundsSize);
  }
}
