import * as THREE from 'three';
import { AnimationManager } from './animation/AnimationManager';
import { AnimationState } from './animation/AnimationState';
import { PlayerFactory } from './PlayerFactory';

function createShadowTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 64;
  const context = canvas.getContext('2d');
  if (!context) throw new Error('RUNVERSE could not create the player shadow texture.');

  const gradient = context.createRadialGradient(32, 32, 2, 32, 32, 32);
  gradient.addColorStop(0, 'rgba(25, 38, 44, 0.42)');
  gradient.addColorStop(0.58, 'rgba(25, 38, 44, 0.2)');
  gradient.addColorStop(1, 'rgba(25, 38, 44, 0)');
  context.fillStyle = gradient;
  context.fillRect(0, 0, 64, 64);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

export class Player {
  private readonly root = new THREE.Group();
  private readonly characterFactory = new PlayerFactory();
  private readonly rig = this.characterFactory.create();
  private readonly animationManager = new AnimationManager(this.rig);
  private readonly shadowTexture = createShadowTexture();
  private readonly shadowGeometry = new THREE.PlaneGeometry(1, 1);
  private readonly shadowMaterial = new THREE.MeshBasicMaterial({
    color: '#ffffff',
    map: this.shadowTexture,
    transparent: true,
    depthWrite: false,
    opacity: 0.68,
    toneMapped: false,
  });
  private readonly shadow = new THREE.Mesh(this.shadowGeometry, this.shadowMaterial);
  private readonly reducedMotionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
  private initialized = false;
  private disposed = false;
  private groundY = 0;

  constructor() {
    this.root.name = 'Player';
    this.shadow.name = 'PlayerGroundShadow';
    this.shadow.rotation.x = -Math.PI / 2;
    this.shadow.position.y = 0.006;
    this.shadow.scale.set(1.38, 0.82, 1);
    this.shadow.renderOrder = 1;
    this.shadow.castShadow = false;
    this.shadow.receiveShadow = false;
    this.root.add(this.shadow, this.rig.root);
  }

  initialize(): void {
    if (this.disposed) throw new Error('A disposed player cannot be initialized.');
    this.initialized = true;
  }

  update(deltaSeconds: number): void {
    if (!this.initialized || this.disposed) return;
    if (this.reducedMotionQuery.matches) {
      this.animationManager.update(0, true);
      return;
    }
    this.animationManager.update(deltaSeconds);
  }

  setAnimation(state: AnimationState): void {
    this.animationManager.setAnimation(state);
  }

  setForwardFacing(forward: boolean): void {
    this.rig.root.rotation.y = forward ? Math.PI : 0;
  }

  setPosition(x: number, y: number, z: number): void {
    this.groundY = y;
    this.root.position.set(x, y, z);
    this.shadow.position.y = 0.006;
  }

  setVerticalOffset(offset: number): void {
    this.root.position.y = this.groundY + offset;
    this.shadow.position.y = 0.006 - offset;
    this.shadow.scale.set(1.38 + offset * 0.16, 0.82 + offset * 0.1, 1);
    this.shadowMaterial.opacity = Math.max(0.28, 0.68 - offset * 0.2);
  }

  setLaneX(x: number): void {
    this.root.position.x = x;
  }

  setBodyLean(radians: number): void {
    this.rig.spine.rotation.z = radians;
  }

  setVisible(visible: boolean): void {
    this.root.visible = visible;
  }

  getModel(): THREE.Group {
    return this.root;
  }

  dispose(): void {
    if (this.disposed) return;
    this.disposed = true;
    this.root.removeFromParent();
    this.shadowGeometry.dispose();
    this.shadowMaterial.dispose();
    this.shadowTexture.dispose();
    this.characterFactory.dispose();
  }
}
