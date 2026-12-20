import * as THREE from 'three';
import type {
  PowerUpStatusCollection,
  PowerUpType,
} from './PowerUpConfig';

class PowerUpParticleBurst {
  private readonly count: number;
  private readonly positions: Float32Array;
  private readonly velocities: Float32Array;
  private readonly initialVerticalVelocities: Float32Array;
  private readonly geometry = new THREE.BufferGeometry();
  private readonly material: THREE.PointsMaterial;
  private readonly points: THREE.Points;
  private elapsed = Number.POSITIVE_INFINITY;

  constructor(
    parent: THREE.Object3D,
    count: number,
    color: string,
    private readonly duration: number,
  ) {
    this.count = count;
    this.positions = new Float32Array(count * 3);
    this.velocities = new Float32Array(count * 3);
    this.initialVerticalVelocities = new Float32Array(count);
    this.material = new THREE.PointsMaterial({
      color,
      size: 0.13,
      transparent: true,
      opacity: 0,
      depthWrite: false,
      sizeAttenuation: true,
    });
    this.points = new THREE.Points(this.geometry, this.material);
    this.geometry.setAttribute(
      'position',
      new THREE.BufferAttribute(this.positions, 3).setUsage(THREE.DynamicDrawUsage),
    );
    this.points.visible = false;
    this.points.renderOrder = 6;
    parent.add(this.points);
    this.initializeVelocities();
  }

  trigger(origin: THREE.Vector3, color: string): void {
    for (let index = 0; index < this.count; index += 1) {
      const offset = index * 3;
      this.positions[offset] = origin.x;
      this.positions[offset + 1] = origin.y;
      this.positions[offset + 2] = origin.z;
      this.velocities[offset + 1] = this.initialVerticalVelocities[index];
    }
    this.material.color.set(color);
    this.material.opacity = 0.9;
    this.elapsed = 0;
    this.points.visible = true;
    this.geometry.attributes.position.needsUpdate = true;
  }

  update(deltaSeconds: number): void {
    if (!this.points.visible || deltaSeconds <= 0) return;
    this.elapsed += deltaSeconds;
    if (this.elapsed >= this.duration) {
      this.points.visible = false;
      this.material.opacity = 0;
      return;
    }

    for (let index = 0; index < this.count; index += 1) {
      const offset = index * 3;
      this.positions[offset] += this.velocities[offset] * deltaSeconds;
      this.positions[offset + 1] += this.velocities[offset + 1] * deltaSeconds;
      this.positions[offset + 2] += this.velocities[offset + 2] * deltaSeconds;
      this.velocities[offset + 1] -= 3.8 * deltaSeconds;
    }
    this.material.opacity = 0.9 * (1 - this.elapsed / this.duration);
    this.geometry.attributes.position.needsUpdate = true;
  }

  clear(): void {
    this.points.visible = false;
    this.material.opacity = 0;
    this.elapsed = Number.POSITIVE_INFINITY;
  }

  dispose(): void {
    this.points.removeFromParent();
    this.geometry.dispose();
    this.material.dispose();
  }

  private initializeVelocities(): void {
    for (let index = 0; index < this.count; index += 1) {
      const offset = index * 3;
      const angle = (index / this.count) * Math.PI * 2;
      const speed = 1.3 + (index % 4) * 0.18;
      this.velocities[offset] = Math.cos(angle) * speed;
      this.initialVerticalVelocities[index] = 0.7 + (index % 3) * 0.22;
      this.velocities[offset + 1] = this.initialVerticalVelocities[index];
      this.velocities[offset + 2] = Math.sin(angle) * speed;
    }
  }
}

export class PowerUpEffectManager {
  private readonly magnetGroup = new THREE.Group();
  private readonly shieldGroup = new THREE.Group();
  private readonly multiplierGroup = new THREE.Group();
  private readonly magnetRingGeometry = new THREE.TorusGeometry(0.82, 0.025, 7, 40);
  private readonly shieldGeometry = new THREE.SphereGeometry(1, 16, 12);
  private readonly effectRingGeometry = new THREE.TorusGeometry(0.72, 0.022, 7, 40);
  private readonly orbitGeometry = new THREE.BufferGeometry();
  private readonly orbitMaterial = new THREE.PointsMaterial({
    color: '#78dfff',
    size: 0.085,
    transparent: true,
    opacity: 0.82,
    depthWrite: false,
  });
  private readonly goldOrbitMaterial = new THREE.PointsMaterial({
    color: '#ffd36e',
    size: 0.09,
    transparent: true,
    opacity: 0.9,
    depthWrite: false,
  });
  private readonly shieldMaterial = new THREE.MeshBasicMaterial({
    color: '#51cfff',
    transparent: true,
    opacity: 0.16,
    wireframe: true,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  private readonly shieldRingMaterial = new THREE.MeshBasicMaterial({
    color: '#99edff',
    transparent: true,
    opacity: 0.72,
    depthWrite: false,
  });
  private readonly magnetRingMaterial = new THREE.MeshBasicMaterial({
    color: '#82dcff',
    transparent: true,
    opacity: 0.58,
    depthWrite: false,
  });
  private readonly goldRingMaterial = new THREE.MeshBasicMaterial({
    color: '#ffd36e',
    transparent: true,
    opacity: 0.62,
    depthWrite: false,
  });
  private readonly collectionBurst: PowerUpParticleBurst;
  private readonly shieldImpactBurst: PowerUpParticleBurst;
  private readonly magnetRings: THREE.Mesh[] = [];
  private readonly shieldRings: THREE.Mesh[] = [];
  private readonly multiplierRings: THREE.Mesh[] = [];

  constructor(
    private readonly player: THREE.Object3D,
    scene: THREE.Scene,
  ) {
    this.magnetGroup.name = 'CoinMagnetPlayerEffect';
    this.shieldGroup.name = 'ShieldPlayerEffect';
    this.multiplierGroup.name = 'ScoreMultiplierPlayerEffect';
    this.magnetGroup.position.y = 1.35;
    this.shieldGroup.position.y = 1.35;
    this.multiplierGroup.position.y = 1.35;

    this.addOrbit(this.magnetGroup, this.orbitMaterial);
    this.addOrbit(this.multiplierGroup, this.goldOrbitMaterial);
    this.addRing(this.magnetGroup, this.magnetRingGeometry, this.magnetRingMaterial, 0);
    this.addRing(this.magnetGroup, this.magnetRingGeometry, this.magnetRingMaterial, 0.9);
    this.addRing(this.shieldGroup, this.effectRingGeometry, this.shieldRingMaterial, 0);
    this.addRing(this.shieldGroup, this.effectRingGeometry, this.shieldRingMaterial, 2.45);
    this.addRing(this.multiplierGroup, this.effectRingGeometry, this.goldRingMaterial, 0.4);
    this.addRing(this.multiplierGroup, this.effectRingGeometry, this.goldRingMaterial, 2.2);

    const bubble = new THREE.Mesh(this.shieldGeometry, this.shieldMaterial);
    bubble.scale.set(0.78, 1.28, 0.68);
    this.shieldGroup.add(bubble);

    this.magnetGroup.visible = false;
    this.shieldGroup.visible = false;
    this.multiplierGroup.visible = false;
    this.player.add(this.magnetGroup, this.shieldGroup, this.multiplierGroup);
    this.collectionBurst = new PowerUpParticleBurst(
      scene,
      12,
      '#85e7ff',
      0.42,
    );
    this.shieldImpactBurst = new PowerUpParticleBurst(
      scene,
      16,
      '#a7f1ff',
      0.34,
    );
  }

  update(deltaSeconds: number, status: PowerUpStatusCollection): void {
    this.magnetGroup.visible = status.magnet.active;
    this.shieldGroup.visible =
      status.shield.active && status.shield.usesRemaining > 0;
    this.multiplierGroup.visible = status.scoreMultiplier.active;

    if (deltaSeconds > 0) {
      if (this.magnetGroup.visible) {
        this.magnetGroup.rotation.y += deltaSeconds * 0.75;
        this.rotateRings(this.magnetRings, deltaSeconds, 0.85);
      }
      if (this.shieldGroup.visible) {
        this.shieldGroup.rotation.y -= deltaSeconds * 0.38;
        this.rotateRings(this.shieldRings, deltaSeconds, 0.58);
      }
      if (this.multiplierGroup.visible) {
        this.multiplierGroup.rotation.y += deltaSeconds * 1.05;
        this.rotateRings(this.multiplierRings, deltaSeconds, 1.1);
      }
    }

    this.collectionBurst.update(deltaSeconds);
    this.shieldImpactBurst.update(deltaSeconds);
  }

  triggerCollection(position: THREE.Vector3, type: PowerUpType): void {
    const color =
      type === 'coin-magnet'
        ? '#84e6ff'
        : type === 'shield'
          ? '#72d9ff'
          : '#ffd36e';
    this.collectionBurst.trigger(position, color);
  }

  triggerShieldBlock(position: THREE.Vector3): void {
    this.shieldImpactBurst.trigger(position, '#9deaff');
  }

  clear(): void {
    this.magnetGroup.visible = false;
    this.shieldGroup.visible = false;
    this.multiplierGroup.visible = false;
    this.collectionBurst.clear();
    this.shieldImpactBurst.clear();
  }

  dispose(): void {
    this.player.remove(this.magnetGroup, this.shieldGroup, this.multiplierGroup);
    this.magnetRingGeometry.dispose();
    this.shieldGeometry.dispose();
    this.effectRingGeometry.dispose();
    this.orbitGeometry.dispose();
    this.orbitMaterial.dispose();
    this.goldOrbitMaterial.dispose();
    this.shieldMaterial.dispose();
    this.shieldRingMaterial.dispose();
    this.magnetRingMaterial.dispose();
    this.goldRingMaterial.dispose();
    this.collectionBurst.dispose();
    this.shieldImpactBurst.dispose();
  }

  private addOrbit(group: THREE.Group, material: THREE.PointsMaterial): void {
    const vertices = new Float32Array(10 * 3);
    for (let index = 0; index < 10; index += 1) {
      const angle = (index / 10) * Math.PI * 2;
      const radius = index % 2 === 0 ? 0.76 : 0.94;
      vertices[index * 3] = Math.cos(angle) * radius;
      vertices[index * 3 + 1] = Math.sin(angle * 2) * 0.72;
      vertices[index * 3 + 2] = Math.sin(angle) * 0.54;
    }
    this.orbitGeometry.setAttribute(
      'position',
      new THREE.BufferAttribute(vertices, 3),
    );
    const particles = new THREE.Points(this.orbitGeometry, material);
    group.add(particles);
  }

  private addRing(
    group: THREE.Group,
    geometry: THREE.TorusGeometry,
    material: THREE.MeshBasicMaterial,
    rotation: number,
  ): void {
    const ring = new THREE.Mesh(geometry, material);
    ring.rotation.x = Math.PI / 2;
    ring.rotation.z = rotation;
    ring.scale.set(1, 0.76, 1);
    group.add(ring);
    if (group === this.magnetGroup) this.magnetRings.push(ring);
    else if (group === this.shieldGroup) this.shieldRings.push(ring);
    else this.multiplierRings.push(ring);
  }

  private rotateRings(
    rings: readonly THREE.Mesh[],
    deltaSeconds: number,
    speed: number,
  ): void {
    for (const ring of rings) ring.rotation.z += deltaSeconds * speed;
  }
}
