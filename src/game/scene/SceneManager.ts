import * as THREE from 'three';
import { EnvironmentManager } from '../environment/EnvironmentManager';
import { AnimationState } from '../player/animation/AnimationState';
import { Player } from '../player/Player';
import { PLAYER_CONFIG } from '../player/PlayerConfig';
import { MenuEnvironment } from './MenuEnvironment';

export class SceneManager {
  readonly scene: THREE.Scene;
  private readonly environment: EnvironmentManager;
  readonly player: Player;
  private readonly menuEnvironment: MenuEnvironment;

  constructor() {
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color('#a7d6ea');
    this.scene.fog = new THREE.FogExp2('#c9e2dd', 0.0038);
    this.environment = new EnvironmentManager(this.scene);
    this.player = new Player();
    this.player.initialize();
    this.player.setPosition(
      PLAYER_CONFIG.defaultLaneX + PLAYER_CONFIG.menuPreviewXOffset,
      PLAYER_CONFIG.groundY,
      PLAYER_CONFIG.menuPreviewZ,
    );
    this.player.setAnimation(AnimationState.IDLE);
    this.scene.add(this.player.getModel());
    this.menuEnvironment = new MenuEnvironment(this.scene);
  }

  update(deltaSeconds: number, updatePlayer = true): boolean {
    const recycledSegment = this.environment.update(deltaSeconds);
    if (updatePlayer) this.player.update(deltaSeconds);
    this.menuEnvironment.update(deltaSeconds);
    return recycledSegment;
  }

  setRunningSpeed(speed: number): void {
    this.environment.setRunningSpeed(speed);
  }

  setPlayerAnimation(state: AnimationState): void {
    this.player.setAnimation(state);
  }

  setPlayerForwardFacing(forward: boolean): void {
    this.player.setForwardFacing(forward);
  }

  dispose(): void {
    this.menuEnvironment.dispose();
    this.player.dispose();
    this.environment.dispose();
  }
}
