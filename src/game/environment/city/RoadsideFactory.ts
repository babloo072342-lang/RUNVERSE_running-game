import * as THREE from 'three';

class RoadsideSet {
  private readonly poles: THREE.InstancedMesh;
  private readonly lampArms: THREE.InstancedMesh;
  private readonly bulbs: THREE.InstancedMesh;
  private readonly trunks: THREE.InstancedMesh;
  private readonly crowns: THREE.InstancedMesh;
  private readonly shrubs: THREE.InstancedMesh;
  private readonly planters: THREE.InstancedMesh;
  private readonly benches: THREE.InstancedMesh;
  private readonly signs: THREE.InstancedMesh;
  private readonly barriers: THREE.InstancedMesh;
  private readonly transform = new THREE.Object3D();

  constructor(
    root: THREE.Group,
    geometries: THREE.BufferGeometry[],
    materials: THREE.Material[],
  ) {
    this.poles = new THREE.InstancedMesh(geometries[0], materials[0], 4);
    this.lampArms = new THREE.InstancedMesh(geometries[1], materials[0], 4);
    this.bulbs = new THREE.InstancedMesh(geometries[2], materials[1], 4);
    this.trunks = new THREE.InstancedMesh(geometries[3], materials[2], 4);
    this.crowns = new THREE.InstancedMesh(geometries[4], materials[3], 4);
    this.shrubs = new THREE.InstancedMesh(geometries[5], materials[3], 8);
    this.planters = new THREE.InstancedMesh(geometries[6], materials[4], 4);
    this.benches = new THREE.InstancedMesh(geometries[7], materials[5], 2);
    this.signs = new THREE.InstancedMesh(geometries[8], materials[6], 2);
    this.barriers = new THREE.InstancedMesh(geometries[9], materials[7], 2);
    this.trunks.castShadow = true;
    this.crowns.castShadow = true;
    this.benches.castShadow = true;
    this.poles.castShadow = true;
    root.add(
      this.poles,
      this.lampArms,
      this.bulbs,
      this.trunks,
      this.crowns,
      this.shrubs,
      this.planters,
      this.benches,
      this.signs,
      this.barriers,
    );
  }

  regenerate(seed: number): void {
    let state = seed >>> 0;
    const random = (): number => {
      state = (state * 1664525 + 1013904223) >>> 0;
      return state / 4294967296;
    };

    for (let index = 0; index < 4; index += 1) {
      const side = index % 2 === 0 ? -1 : 1;
      const row = Math.floor(index / 2);
      const x = side * (6.72 + random() * 0.18);
      const z = -17 + row * 34 + (random() - 0.5) * 4;
      this.setTransform(this.poles, index, x, 2.2, z, 0.1, 4.4, 0.1);
      this.setTransform(this.lampArms, index, x - side * 0.46, 4.27, z, 0.95, 0.09, 0.09);
      this.setTransform(this.bulbs, index, x - side * 0.87, 4.08, z, 0.24, 0.2, 0.24);
    }

    for (let index = 0; index < 4; index += 1) {
      const side = index % 2 === 0 ? -1 : 1;
      const row = Math.floor(index / 2);
      const x = side * (7.12 + random() * 0.32);
      const z = -24 + row * 35 + (random() - 0.5) * 5;
      this.setTransform(this.trunks, index, x, 1.15, z, 0.34, 2.3, 0.34);
      this.setTransform(
        this.crowns,
        index,
        x,
        3.12 + random() * 0.3,
        z,
        1.2 + random() * 0.28,
        1.18 + random() * 0.3,
        1.15,
      );
      this.crowns.setColorAt(index, new THREE.Color(index % 2 === 0 ? '#6eaa82' : '#79b68d'));
    }

    for (let index = 0; index < 8; index += 1) {
      const side = index % 2 === 0 ? -1 : 1;
      const row = Math.floor(index / 2);
      this.setTransform(
        this.shrubs,
        index,
        side * (6.82 + random() * 0.45),
        0.72,
        -27 + row * 8.8 + (random() - 0.5) * 2,
        0.48 + random() * 0.22,
        0.65 + random() * 0.25,
        0.48 + random() * 0.22,
      );
      this.shrubs.setColorAt(index, new THREE.Color(index % 3 === 0 ? '#85b77d' : '#659a72'));
    }

    for (let index = 0; index < 4; index += 1) {
      const side = index % 2 === 0 ? -1 : 1;
      const z = -10 + Math.floor(index / 2) * 20 + (random() - 0.5) * 3;
      this.setTransform(this.planters, index, side * 6.58, 0.34, z, 0.74, 0.58, 0.74);
    }

    for (let index = 0; index < 2; index += 1) {
      const side = index === 0 ? -1 : 1;
      const z = -1 + (random() - 0.5) * 8;
      this.setTransform(this.benches, index, side * 6.95, 0.46, z, 1.5, 0.22, 0.55);
      this.setTransform(this.signs, index, side * 7.1, 2.15, -25 + index * 50, 0.72, 0.8, 0.16);
      this.signs.setColorAt(index, new THREE.Color(index === 0 ? '#5d9ba0' : '#d09c61'));
      this.setTransform(this.barriers, index, side * 6.75, 0.52, -11 + index * 22, 1.35, 0.75, 0.36);
      this.barriers.setColorAt(index, new THREE.Color(index === 0 ? '#dc815d' : '#d7aa53'));
    }

    this.finish(this.poles, this.lampArms, this.bulbs, this.trunks, this.crowns, this.shrubs);
    this.finish(this.planters, this.benches, this.signs, this.barriers);
  }

  private setTransform(
    mesh: THREE.InstancedMesh,
    index: number,
    x: number,
    y: number,
    z: number,
    sx: number,
    sy: number,
    sz: number,
  ): void {
    this.transform.position.set(x, y, z);
    this.transform.scale.set(sx, sy, sz);
    this.transform.updateMatrix();
    mesh.setMatrixAt(index, this.transform.matrix);
  }

  private finish(...meshes: THREE.InstancedMesh[]): void {
    for (const mesh of meshes) {
      mesh.instanceMatrix.needsUpdate = true;
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
      mesh.computeBoundingSphere();
    }
  }
}

export class RoadsideFactory {
  private readonly geometries = [
    new THREE.CylinderGeometry(0.055, 0.085, 1, 7),
    new THREE.BoxGeometry(1, 1, 1),
    new THREE.SphereGeometry(0.5, 8, 6),
    new THREE.CylinderGeometry(0.13, 0.17, 1, 7),
    new THREE.IcosahedronGeometry(0.5, 1),
    new THREE.IcosahedronGeometry(0.5, 1),
    new THREE.CylinderGeometry(0.45, 0.55, 1, 8),
    new THREE.BoxGeometry(1, 1, 1),
    new THREE.BoxGeometry(1, 1, 1),
    new THREE.BoxGeometry(1, 1, 1),
  ];
  private readonly materials = [
    new THREE.MeshStandardMaterial({ color: '#4f7275', roughness: 0.54, metalness: 0.24 }),
    new THREE.MeshStandardMaterial({
      color: '#fff0bd',
      emissive: '#ffcb74',
      emissiveIntensity: 0.85,
      roughness: 0.5,
    }),
    new THREE.MeshStandardMaterial({ color: '#896345', roughness: 0.9 }),
    new THREE.MeshStandardMaterial({ color: '#78aa79', roughness: 0.94 }),
    new THREE.MeshStandardMaterial({ color: '#c78f6c', roughness: 0.84 }),
    new THREE.MeshStandardMaterial({ color: '#d3b27e', roughness: 0.72 }),
    new THREE.MeshStandardMaterial({ color: '#72999a', roughness: 0.76 }),
    new THREE.MeshStandardMaterial({ color: '#d6a559', roughness: 0.79 }),
  ];

  createSet(root: THREE.Group, seed: number): RoadsideSet {
    const set = new RoadsideSet(root, this.geometries, this.materials);
    set.regenerate(seed);
    return set;
  }

  dispose(): void {
    this.geometries.forEach((geometry) => geometry.dispose());
    this.materials.forEach((material) => material.dispose());
  }
}
