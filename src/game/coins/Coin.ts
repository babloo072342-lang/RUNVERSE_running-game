import * as THREE from 'three';
import { COIN_CONFIG } from './CoinConfig';

export class Coin {
  readonly root = new THREE.Group();
  readonly sphere = new THREE.Sphere(new THREE.Vector3(), COIN_CONFIG.coinRadius);
  private active = false;
  private attracted = false;
  private baseY = 0;
  private phase = 0;

  constructor(private readonly spinGroup: THREE.Group) {
    this.root.add(spinGroup);
    this.root.visible = false;
    this.root.name = 'PooledCoin';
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
    this.updateCollider();
  }

  update(deltaSeconds: number, runningSpeed: number, elapsed: number): void {
    this.root.position.z += runningSpeed * deltaSeconds;
    if (!this.attracted) {
      this.root.position.y =
        this.baseY +
        Math.sin(elapsed * COIN_CONFIG.floatFrequency + this.phase) *
          COIN_CONFIG.floatAmplitude;
    }
    this.spinGroup.rotation.y += COIN_CONFIG.spinSpeed * deltaSeconds;
    this.updateCollider();
  }

  attractToward(target: THREE.Vector3, deltaSeconds: number, speed: number): void {
    const dx = target.x - this.root.position.x;
    const dy = target.y - this.root.position.y;
    const dz = target.z - this.root.position.z;
    const distance = Math.sqrt(dx * dx + dy * dy + dz * dz);
    if (distance <= 0.0001) return;

    const amount = Math.min(1, (speed * deltaSeconds) / distance);
    this.root.position.x += dx * amount;
    this.root.position.y += dy * amount;
    this.root.position.z += dz * amount;
    this.attracted = true;
    this.updateCollider();
  }

  stopAttraction(): void {
    this.attracted = false;
    this.baseY = this.root.position.y;
  }

  deactivate(): void {
    this.active = false;
    this.attracted = false;
    this.root.visible = false;
  }

  private updateCollider(): void {
    this.sphere.center.copy(this.root.position);
  }
}
