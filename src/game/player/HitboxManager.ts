import * as THREE from 'three';
import { PLAYER_HITBOX_CONFIG } from '../config/PlayerActionConfig';
import { PlayerActionState } from './PlayerActionState';
import type { Player } from './Player';

export class HitboxManager {
  readonly bounds = new THREE.Box3();
  private readonly center = new THREE.Vector3();
  private readonly size = new THREE.Vector3();
  private currentHeight: number = PLAYER_HITBOX_CONFIG.standingHeight;

  constructor(private readonly player: Player) {
    this.update(PlayerActionState.GROUNDED);
  }

  get height(): number {
    return this.currentHeight;
  }

  update(state: PlayerActionState): void {
    this.currentHeight =
      state === PlayerActionState.SLIDING
        ? PLAYER_HITBOX_CONFIG.slidingHeight
        : state === PlayerActionState.JUMPING || state === PlayerActionState.FALLING
          ? PLAYER_HITBOX_CONFIG.airborneHeight
          : PLAYER_HITBOX_CONFIG.standingHeight;
    const position = this.player.getModel().position;
    this.center.set(
      position.x,
      position.y + PLAYER_HITBOX_CONFIG.groundOffset + this.currentHeight / 2,
      position.z,
    );
    this.size.set(
      PLAYER_HITBOX_CONFIG.width,
      this.currentHeight,
      PLAYER_HITBOX_CONFIG.depth,
    );
    this.bounds.setFromCenterAndSize(this.center, this.size);
  }
}
