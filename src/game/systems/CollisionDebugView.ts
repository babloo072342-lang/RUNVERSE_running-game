import * as THREE from 'three';
import { COLLISION_DEBUG_CONFIG } from '../config/PlayerActionConfig';
import { PlayerPhysics } from '../player/PlayerPhysics';
import { CollisionManager } from './CollisionManager';

export class CollisionDebugView {
  private readonly playerHelper: THREE.Box3Helper;
  private readonly targetBounds = new THREE.Box3();
  private readonly targetHelper: THREE.Box3Helper;
  private readonly unregisterTarget: () => void;
  private readonly label = document.createElement('pre');
  private elapsed = 0;

  constructor(
    private readonly scene: THREE.Scene,
    parent: HTMLElement,
    private readonly physics: PlayerPhysics,
    collisions: CollisionManager,
  ) {
    this.playerHelper = new THREE.Box3Helper(physics.hitbox.bounds, '#68f2a0');
    this.playerHelper.name = 'PlayerHitboxDebug';

    this.targetBounds.setFromCenterAndSize(
      new THREE.Vector3(
        COLLISION_DEBUG_CONFIG.previewTargetPosition.x,
        COLLISION_DEBUG_CONFIG.previewTargetPosition.y,
        COLLISION_DEBUG_CONFIG.previewTargetPosition.z,
      ),
      new THREE.Vector3(
        COLLISION_DEBUG_CONFIG.previewTargetSize.x,
        COLLISION_DEBUG_CONFIG.previewTargetSize.y,
        COLLISION_DEBUG_CONFIG.previewTargetSize.z,
      ),
    );
    this.targetHelper = new THREE.Box3Helper(this.targetBounds, '#ffbf69');
    this.targetHelper.name = 'HarmlessCollisionTestVolume';
    this.unregisterTarget = collisions.register('debug-test-volume', this.targetBounds);
    this.scene.add(this.playerHelper, this.targetHelper);

    this.label.className = 'collision-debug';
    this.label.setAttribute('aria-hidden', 'true');
    parent.append(this.label);
    this.renderStatus();
  }

  update(deltaSeconds: number): void {
    this.elapsed += deltaSeconds;
    if (this.elapsed < COLLISION_DEBUG_CONFIG.updateInterval) return;
    this.elapsed = 0;
    this.renderStatus();
  }

  dispose(): void {
    this.unregisterTarget();
    this.scene.remove(this.playerHelper, this.targetHelper);
    this.playerHelper.geometry.dispose();
    this.targetHelper.geometry.dispose();
    if (Array.isArray(this.playerHelper.material)) {
      for (const material of this.playerHelper.material) material.dispose();
    } else {
      this.playerHelper.material.dispose();
    }
    if (Array.isArray(this.targetHelper.material)) {
      for (const material of this.targetHelper.material) material.dispose();
    } else {
      this.targetHelper.material.dispose();
    }
    this.label.remove();
  }

  private renderStatus(): void {
    const contact = this.physics.collisions.includes('debug-test-volume') ? 'YES' : 'NO';
    this.label.textContent = [
      'COLLISION DEBUG',
      `state: ${this.physics.state}`,
      `velocity Y: ${this.physics.velocityY.toFixed(2)}`,
      `jump height: ${this.physics.height.toFixed(2)} m`,
      `test volume overlap: ${contact}`,
    ].join('\n');
  }
}
