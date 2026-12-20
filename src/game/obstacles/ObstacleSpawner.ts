export class ObstacleSpawner {
  private nextSpawnDistance = 0;

  reset(firstSpacing: number): void {
    this.nextSpawnDistance = firstSpacing;
  }

  isDueAt(distance: number): boolean {
    return distance >= this.nextSpawnDistance;
  }

  get scheduledDistance(): number {
    return this.nextSpawnDistance;
  }

  advance(spacing: number, currentDistance: number): void {
    this.nextSpawnDistance += spacing;
    while (this.nextSpawnDistance <= currentDistance) {
      this.nextSpawnDistance += spacing;
    }
  }
}
