import * as THREE from 'three';

export class CollisionManager {
  private readonly targets = new Map<string, THREE.Box3>();

  register(id: string, bounds: THREE.Box3): () => void {
    if (!id) throw new Error('A collision target must have a non-empty id.');
    if (this.targets.has(id)) throw new Error(`Collision target "${id}" is already registered.`);
    this.targets.set(id, bounds);
    return () => this.targets.delete(id);
  }

  collectIntersections(bounds: THREE.Box3, output: string[]): number {
    output.length = 0;
    for (const [id, targetBounds] of this.targets) {
      if (bounds.intersectsBox(targetBounds)) output.push(id);
    }
    return output.length;
  }

  dispose(): void {
    this.targets.clear();
  }
}
