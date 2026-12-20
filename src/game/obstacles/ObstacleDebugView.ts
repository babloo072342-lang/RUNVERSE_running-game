import * as THREE from 'three';
import type { DifficultyManager } from '../systems/DifficultyManager';
import { OBSTACLE_CONFIG } from './ObstacleConfig';
import type { Obstacle } from './Obstacle';

export class ObstacleDebugView {
  private readonly helpers = new Map<Obstacle, THREE.Box3Helper>();
  private readonly label = document.createElement('pre');
  private elapsed = 0;

  constructor(
    private readonly scene: THREE.Scene,
    parent: HTMLElement,
  ) {
    this.label.className = 'obstacle-debug';
    this.label.setAttribute('aria-hidden', 'true');
    parent.append(this.label);
  }

  update(
    deltaSeconds: number,
    obstacles: readonly Obstacle[],
    difficulty: DifficultyManager,
    playerZ: number,
  ): void {
    this.elapsed += deltaSeconds;
    if (this.elapsed < OBSTACLE_CONFIG.debugUpdateInterval) return;
    this.elapsed = 0;

    for (const obstacle of obstacles) {
      if (!obstacle.collidable || this.helpers.has(obstacle)) continue;
      const color =
        obstacle.category === 'jump'
          ? '#ff9a57'
          : obstacle.category === 'slide'
            ? '#5ed7e5'
            : '#ffd85a';
      const helper = new THREE.Box3Helper(obstacle.bounds, color);
      this.helpers.set(obstacle, helper);
      this.scene.add(helper);
    }

    for (const [obstacle, helper] of this.helpers) {
      if (obstacle.isActive) continue;
      this.scene.remove(helper);
      helper.geometry.dispose();
      this.disposeMaterial(helper.material);
      this.helpers.delete(obstacle);
    }

    const lines = [
      'OBSTACLE DEBUG',
      `difficulty: ${difficulty.currentDifficulty}`,
      `distance: ${difficulty.distanceMeters.toFixed(1)} m`,
    ];
    for (const obstacle of obstacles) {
      const lane = obstacle.lane === null ? 'side' : String(obstacle.lane);
      const distance = Math.max(0, playerZ - obstacle.root.position.z);
      lines.push(`${obstacle.type} · lane ${lane} · ${distance.toFixed(1)} m`);
    }
    this.label.textContent = lines.join('\n');
  }

  dispose(): void {
    for (const helper of this.helpers.values()) {
      this.scene.remove(helper);
      helper.geometry.dispose();
      this.disposeMaterial(helper.material);
    }
    this.helpers.clear();
    this.label.remove();
  }

  private disposeMaterial(material: THREE.Material | THREE.Material[]): void {
    if (Array.isArray(material)) {
      for (const item of material) item.dispose();
    } else {
      material.dispose();
    }
  }
}
