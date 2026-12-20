import * as THREE from 'three';
import { CityEnvironment } from '../city/CityEnvironment';
import { ENVIRONMENT_CONFIG } from '../EnvironmentConfig';
import { TRACK_CONFIG } from './TrackConfig';
import { TrackMaterials } from './TrackMaterials';
import { TrackSegment } from './TrackSegment';

export class TrackManager {
  private readonly segments: TrackSegment[] = [];
  private runningSpeed = 0;
  private nextSeed = 0x73a5;

  constructor(
    private readonly scene: THREE.Scene,
    materials: TrackMaterials,
    city: CityEnvironment,
  ) {
    for (let index = 0; index < TRACK_CONFIG.visibleSegments; index += 1) {
      const segment = new TrackSegment(materials, city, this.nextSeed++);
      segment.root.position.z = -TRACK_CONFIG.segmentLength / 2 - index * TRACK_CONFIG.segmentLength;
      this.segments.push(segment);
      this.scene.add(segment.root);
    }
  }

  get activeSegmentCount(): number {
    return this.segments.length;
  }

  setRunningSpeed(speed: number): void {
    if (!Number.isFinite(speed)) throw new RangeError('Track speed must be a finite number.');
    this.runningSpeed = THREE.MathUtils.clamp(
      speed,
      -ENVIRONMENT_CONFIG.maxSpeed,
      ENVIRONMENT_CONFIG.maxSpeed,
    );
  }

  update(deltaSeconds: number): boolean {
    if (this.runningSpeed === 0 || deltaSeconds <= 0) return false;

    let recycled = false;
    for (const segment of this.segments) {
      segment.root.position.z += this.runningSpeed * deltaSeconds;
    }

    if (this.runningSpeed > 0) {
      for (const segment of this.segments) {
        while (segment.root.position.z >= TRACK_CONFIG.segmentLength / 2) {
          let farthestZ = Number.POSITIVE_INFINITY;
          for (const candidate of this.segments) {
            farthestZ = Math.min(farthestZ, candidate.root.position.z);
          }
          segment.root.position.z = farthestZ - TRACK_CONFIG.segmentLength;
          segment.regenerate();
          recycled = true;
        }
      }
    } else {
      const reverseRecycleBoundary =
        -TRACK_CONFIG.segmentLength / 2 -
        (TRACK_CONFIG.visibleSegments - 1) * TRACK_CONFIG.segmentLength;
      for (const segment of this.segments) {
        while (segment.root.position.z <= reverseRecycleBoundary) {
          let farthestZ = Number.NEGATIVE_INFINITY;
          for (const candidate of this.segments) {
            farthestZ = Math.max(farthestZ, candidate.root.position.z);
          }
          segment.root.position.z = farthestZ + TRACK_CONFIG.segmentLength;
          segment.regenerate();
          recycled = true;
        }
      }
    }
    return recycled;
  }

  dispose(): void {
    for (const segment of this.segments) segment.dispose();
    this.segments.length = 0;
  }
}
