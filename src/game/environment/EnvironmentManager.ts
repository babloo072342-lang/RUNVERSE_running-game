import * as THREE from 'three';
import { ENVIRONMENT_CONFIG, type EnvironmentType } from './EnvironmentConfig';
import { EnvironmentFactory } from './EnvironmentFactory';
import { TrackManager } from './track/TrackManager';
import { TrackMaterials } from './track/TrackMaterials';

export class EnvironmentManager {
  private readonly city: ReturnType<typeof EnvironmentFactory.create>;
  private readonly materials: TrackMaterials;
  private readonly track: TrackManager;

  constructor(scene: THREE.Scene, type: EnvironmentType = 'modern-city') {
    this.city = EnvironmentFactory.create(scene, type);
    this.materials = new TrackMaterials();
    this.track = new TrackManager(scene, this.materials, this.city);
  }

  get activeSegmentCount(): number {
    return this.track.activeSegmentCount;
  }

  setRunningSpeed(speed: number): void {
    if (!Number.isFinite(speed)) throw new RangeError('Environment speed must be a finite number.');
    this.track.setRunningSpeed(
      THREE.MathUtils.clamp(speed, -ENVIRONMENT_CONFIG.maxSpeed, ENVIRONMENT_CONFIG.maxSpeed),
    );
  }

  update(deltaSeconds: number): boolean {
    this.city.update(deltaSeconds);
    return this.track.update(deltaSeconds);
  }

  dispose(): void {
    this.track.dispose();
    this.city.dispose();
    this.materials.dispose();
  }
}
