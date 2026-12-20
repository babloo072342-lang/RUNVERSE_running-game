import * as THREE from 'three';
import { COIN_CONFIG } from './CoinConfig';

export class CoinCollectionEffect {
  private readonly positions = new Float32Array(
    COIN_CONFIG.collectionEffect.particleCount * 3,
  );
  private readonly velocities = new Float32Array(
    COIN_CONFIG.collectionEffect.particleCount * 3,
  );
  private readonly initialVerticalVelocities = new Float32Array(
    COIN_CONFIG.collectionEffect.particleCount,
  );
  private readonly geometry = new THREE.BufferGeometry();
  private readonly material = new THREE.PointsMaterial({
    color: '#ffe49a',
    size: 0.16,
    transparent: true,
    opacity: 0,
    depthWrite: false,
    sizeAttenuation: true,
  });
  private readonly particles = new THREE.Points(this.geometry, this.material);
  private elapsed: number = COIN_CONFIG.collectionEffect.duration;

  constructor(private readonly scene: THREE.Scene) {
    this.geometry.setAttribute(
      'position',
      new THREE.BufferAttribute(this.positions, 3).setUsage(THREE.DynamicDrawUsage),
    );
    this.particles.visible = false;
    this.particles.renderOrder = 5;
    this.scene.add(this.particles);
    this.initializeVelocities();
  }

  trigger(origin: THREE.Vector3): void {
    for (let index = 0; index < COIN_CONFIG.collectionEffect.particleCount; index += 1) {
      const offset = index * 3;
      this.positions[offset] = origin.x;
      this.positions[offset + 1] = origin.y;
      this.positions[offset + 2] = origin.z;
      this.velocities[offset + 1] = this.initialVerticalVelocities[index];
    }
    this.elapsed = 0;
    this.material.opacity = 0.95;
    this.particles.visible = true;
    this.geometry.attributes.position.needsUpdate = true;
  }

  update(deltaSeconds: number): void {
    if (!this.particles.visible || deltaSeconds <= 0) return;

    this.elapsed += deltaSeconds;
    if (this.elapsed >= COIN_CONFIG.collectionEffect.duration) {
      this.particles.visible = false;
      this.material.opacity = 0;
      return;
    }

    for (let index = 0; index < COIN_CONFIG.collectionEffect.particleCount; index += 1) {
      const offset = index * 3;
      this.positions[offset] += this.velocities[offset] * deltaSeconds;
      this.positions[offset + 1] += this.velocities[offset + 1] * deltaSeconds;
      this.positions[offset + 2] += this.velocities[offset + 2] * deltaSeconds;
      this.velocities[offset + 1] -=
        COIN_CONFIG.collectionEffect.gravity * deltaSeconds;
    }

    this.material.opacity =
      0.95 * (1 - this.elapsed / COIN_CONFIG.collectionEffect.duration);
    this.geometry.attributes.position.needsUpdate = true;
  }

  clear(): void {
    this.particles.visible = false;
    this.material.opacity = 0;
    this.elapsed = COIN_CONFIG.collectionEffect.duration;
  }

  dispose(): void {
    this.particles.removeFromParent();
    this.geometry.dispose();
    this.material.dispose();
  }

  private initializeVelocities(): void {
    const count = COIN_CONFIG.collectionEffect.particleCount;
    for (let index = 0; index < count; index += 1) {
      const offset = index * 3;
      const angle = (index / count) * Math.PI * 2;
      const speed =
        COIN_CONFIG.collectionEffect.initialSpeed + (index % 3) * 0.22;
      this.velocities[offset] = Math.cos(angle) * speed;
      this.initialVerticalVelocities[index] = 0.8 + (index % 4) * 0.25;
      this.velocities[offset + 1] = this.initialVerticalVelocities[index];
      this.velocities[offset + 2] = Math.sin(angle) * speed;
    }
  }
}
