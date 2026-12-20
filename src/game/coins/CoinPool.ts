import * as THREE from 'three';
import { COIN_CONFIG } from './CoinConfig';
import { Coin } from './Coin';
import { CoinFactory } from './CoinFactory';

export class CoinPool {
  private readonly available: Coin[] = [];
  private readonly active: Coin[] = [];
  private readonly all: Coin[] = [];

  constructor(
    private readonly scene: THREE.Scene,
    private readonly factory: CoinFactory,
    private readonly capacity = COIN_CONFIG.maximumPooledCoins,
  ) {}

  get activeCoins(): readonly Coin[] {
    return this.active;
  }

  get activeCount(): number {
    return this.active.length;
  }

  acquire(x: number, y: number, z: number, phase: number): Coin | undefined {
    let coin = this.available.pop();
    if (!coin) {
      if (this.all.length >= this.capacity) return undefined;
      coin = new Coin(this.factory.createVisual());
      this.all.push(coin);
      this.scene.add(coin.root);
    }

    coin.activate(x, y, z, phase);
    this.active.push(coin);
    return coin;
  }

  release(coin: Coin): void {
    const index = this.active.indexOf(coin);
    if (index < 0) return;
    this.active.splice(index, 1);
    coin.deactivate();
    this.available.push(coin);
  }

  dispose(): void {
    for (const coin of this.all) {
      coin.root.removeFromParent();
      coin.deactivate();
    }
    this.active.length = 0;
    this.available.length = 0;
    this.all.length = 0;
  }
}
