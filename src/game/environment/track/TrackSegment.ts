import * as THREE from 'three';
import { CityEnvironment } from '../city/CityEnvironment';
import { TRACK_CONFIG } from './TrackConfig';
import { TrackMaterials } from './TrackMaterials';

export class TrackSegment {
  readonly root = new THREE.Group();
  private readonly regenerateCity: () => void;

  constructor(
    private readonly materials: TrackMaterials,
    city: CityEnvironment,
    seed: number,
  ) {
    this.addRoad();
    this.regenerateCity = city.addSegmentDetails(this.root, seed);
  }

  regenerate(): void {
    this.regenerateCity();
  }

  dispose(): void {
    this.root.removeFromParent();
  }

  private addRoad(): void {
    const ground = new THREE.Mesh(this.materials.groundGeometry, this.materials.ground);
    ground.rotation.x = -Math.PI / 2;
    ground.position.y = -0.5;
    ground.receiveShadow = true;
    this.root.add(ground);

    const road = new THREE.Mesh(this.materials.roadGeometry, this.materials.road);
    road.rotation.x = -Math.PI / 2;
    road.position.y = TRACK_CONFIG.roadSurfaceY;
    road.receiveShadow = true;
    this.root.add(road);

    const laneDashes = new THREE.InstancedMesh(
      this.materials.dashGeometry,
      this.materials.laneMarking,
      (TRACK_CONFIG.laneCount - 1) * 9,
    );
    const transform = new THREE.Object3D();
    let dashIndex = 0;
    for (let divider = 1; divider < TRACK_CONFIG.laneCount; divider += 1) {
      const x = -TRACK_CONFIG.trackWidth / 2 + divider * TRACK_CONFIG.laneWidth;
      for (let index = 0; index < 9; index += 1) {
        transform.position.set(x, TRACK_CONFIG.roadSurfaceY + 0.019, -27 + index * 6.7);
        transform.updateMatrix();
        laneDashes.setMatrixAt(dashIndex, transform.matrix);
        dashIndex += 1;
      }
    }
    laneDashes.instanceMatrix.needsUpdate = true;
    this.root.add(laneDashes);

    const sidewalkSeams = new THREE.InstancedMesh(
      this.materials.seamGeometry,
      this.materials.sidewalkSeam,
      30,
    );
    for (let sideIndex = 0; sideIndex < 2; sideIndex += 1) {
      const side = sideIndex === 0 ? -1 : 1;
      for (let index = 0; index < 15; index += 1) {
        transform.position.set(
          side * (TRACK_CONFIG.trackWidth / 2 + TRACK_CONFIG.sidewalkWidth / 2),
          0.337,
          -28 + index * 4,
        );
        transform.updateMatrix();
        sidewalkSeams.setMatrixAt(sideIndex * 15 + index, transform.matrix);
      }
    }
    sidewalkSeams.instanceMatrix.needsUpdate = true;
    this.root.add(sidewalkSeams);

    for (const side of [-1, 1]) {
      const sidewalk = new THREE.Mesh(this.materials.sidewalkGeometry, this.materials.sidewalk);
      sidewalk.position.set(
        side * (TRACK_CONFIG.trackWidth / 2 + TRACK_CONFIG.sidewalkWidth / 2),
        0.18,
        0,
      );
      sidewalk.receiveShadow = true;
      this.root.add(sidewalk);

      const curb = new THREE.Mesh(this.materials.curbGeometry, this.materials.curb);
      curb.position.set(side * (TRACK_CONFIG.trackWidth / 2 + 0.09), 0.18, 0);
      curb.receiveShadow = true;
      this.root.add(curb);

      const edge = new THREE.Mesh(this.materials.edgeGeometry, this.materials.roadEdge);
      edge.position.set(
        side * (TRACK_CONFIG.trackWidth / 2 - 0.08),
        TRACK_CONFIG.roadSurfaceY + 0.02,
        0,
      );
      this.root.add(edge);
    }
  }
}
