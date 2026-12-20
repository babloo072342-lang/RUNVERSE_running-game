import * as THREE from 'three';
import { POWER_UP_CONFIG, type PowerUpType } from './PowerUpConfig';
import { PowerUp } from './PowerUp';
import { PowerUpFactory } from './PowerUpFactory';

export class PowerUpPool {
  private readonly available = new Map<PowerUpType, PowerUp[]>();
  private readonly active: PowerUp[] = [];
  private readonly all: PowerUp[] = [];
  private nextId = 0;

  constructor(
    private readonly scene: THREE.Scene,
    private readonly factory: PowerUpFactory,
    private readonly capacity = POWER_UP_CONFIG.pickup.maximumPooled,
  ) {}

  get activePowerUps(): readonly PowerUp[] {
    return this.active;
  }

  get activeCount(): number {
    return this.active.length;
  }

  acquire(
    type: PowerUpType,
    x: number,
    y: number,
    z: number,
    phase: number,
  ): PowerUp | undefined {
    let powerUp = this.available.get(type)?.pop();
    if (!powerUp) {
      if (this.all.length >= this.capacity) return undefined;
      const id = `power-up-${this.nextId++}`;
      powerUp = new PowerUp(id, type, this.factory.createVisual(type));
      this.all.push(powerUp);
      this.scene.add(powerUp.root);
    }

    powerUp.activate(x, y, z, phase);
    this.active.push(powerUp);
    return powerUp;
  }

  release(powerUp: PowerUp): void {
    const index = this.active.indexOf(powerUp);
    if (index < 0) return;
    this.active.splice(index, 1);
    powerUp.deactivate();
    const bucket = this.available.get(powerUp.type) ?? [];
    bucket.push(powerUp);
    this.available.set(powerUp.type, bucket);
  }

  dispose(): void {
    for (const powerUp of this.all) {
      powerUp.root.removeFromParent();
      powerUp.deactivate();
    }
    this.active.length = 0;
    this.available.clear();
    this.all.length = 0;
  }
}
