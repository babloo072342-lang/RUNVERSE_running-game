import * as THREE from 'three';

const BUILDING_COLORS = ['#d6ad8d', '#87aeb7', '#dfc58d', '#a4baa1', '#c99d91', '#9eabc4', '#c8b7a5'];
const SIGN_COLORS = ['#df805e', '#e3b74e', '#539d94', '#668cbb', '#c66f77'];

interface BuildingSpec {
  x: number;
  z: number;
  width: number;
  height: number;
  depth: number;
  color: THREE.Color;
  signColor: THREE.Color;
  storefront: boolean;
}

export class BuildingSet {
  private readonly buildings: THREE.InstancedMesh;
  private readonly rooftops: THREE.InstancedMesh;
  private readonly windows: THREE.InstancedMesh;
  private readonly signs: THREE.InstancedMesh;
  private readonly transform = new THREE.Object3D();
  private readonly specs: BuildingSpec[] = [];

  constructor(
    root: THREE.Group,
    bodyGeometry: THREE.BufferGeometry,
    roofGeometry: THREE.BufferGeometry,
    windowGeometry: THREE.BufferGeometry,
    signGeometry: THREE.BufferGeometry,
    bodyMaterial: THREE.Material,
    roofMaterial: THREE.Material,
    windowMaterial: THREE.Material,
    signMaterial: THREE.Material,
  ) {
    this.buildings = new THREE.InstancedMesh(bodyGeometry, bodyMaterial, 8);
    this.rooftops = new THREE.InstancedMesh(roofGeometry, roofMaterial, 8);
    this.windows = new THREE.InstancedMesh(windowGeometry, windowMaterial, 360);
    this.signs = new THREE.InstancedMesh(signGeometry, signMaterial, 8);
    this.buildings.castShadow = true;
    this.rooftops.castShadow = true;
    this.windows.castShadow = false;
    this.signs.castShadow = false;
    root.add(this.buildings, this.rooftops, this.windows, this.signs);
  }

  regenerate(seed: number): void {
    let state = seed >>> 0;
    const random = (): number => {
      state = (state * 1664525 + 1013904223) >>> 0;
      return state / 4294967296;
    };
    const palette = BUILDING_COLORS.map((color) => new THREE.Color(color));
    const signPalette = SIGN_COLORS.map((color) => new THREE.Color(color));
    const windowColors = [new THREE.Color('#f8dfaa'), new THREE.Color('#b6dce0'), new THREE.Color('#c7d4ee')];
    this.specs.length = 0;

    let signCount = 0;

    for (const side of [-1, 1]) {
      for (let index = 0; index < 4; index += 1) {
        const width = 3.4 + random() * 2.2;
        const height = 7 + random() * 11;
        const depth = 5.5 + random() * 4.5;
        this.specs.push({
          x: side * (6.4 + width / 2 + 0.7 + random() * 1.5),
          z: -22.5 + index * 15 + (random() - 0.5) * 2.2,
          width,
          height,
          depth,
          color: palette[Math.floor(random() * palette.length)],
          signColor: signPalette[Math.floor(random() * signPalette.length)],
          storefront: index === 0 || random() > 0.72,
        });
      }
    }

    let windowCount = 0;
    this.specs.forEach((building, index) => {
      this.transform.position.set(building.x, building.height / 2 + 0.025, building.z);
      this.transform.scale.set(building.width, building.height, building.depth);
      this.transform.updateMatrix();
      this.buildings.setMatrixAt(index, this.transform.matrix);
      this.buildings.setColorAt(index, building.color);

      const roofHeight = 0.34 + random() * 0.5;
      this.transform.position.set(building.x, building.height + roofHeight / 2 + 0.025, building.z);
      this.transform.scale.set(building.width * (0.82 + random() * 0.12), roofHeight, building.depth * 0.88);
      this.transform.updateMatrix();
      this.rooftops.setMatrixAt(index, this.transform.matrix);
      this.rooftops.setColorAt(index, building.color.clone().multiplyScalar(0.82));

      const columns = Math.max(2, Math.floor(building.width / 1.05));
      const rows = Math.max(2, Math.min(7, Math.floor((building.height - 1.4) / 1.55)));
      for (let row = 0; row < rows; row += 1) {
        for (let column = 0; column < columns; column += 1) {
          if (windowCount >= this.windows.instanceMatrix.count) break;
          const x =
            building.x - building.width / 2 + ((column + 0.5) / columns) * building.width;
          const y = 0.88 + row * 1.5;
          this.transform.position.set(x, y, building.z + building.depth / 2 + 0.035);
          this.transform.scale.set(1, 1, 0.85);
          this.transform.updateMatrix();
          this.windows.setMatrixAt(windowCount, this.transform.matrix);
          this.windows.setColorAt(
            windowCount,
            windowColors[Math.floor(random() * windowColors.length)],
          );
          windowCount += 1;
        }
      }

      if (building.storefront) {
        this.transform.position.set(
          building.x,
          2.85,
          building.z + building.depth / 2 + 0.08,
        );
        this.transform.scale.set(Math.min(building.width * 0.78, 3.1), 0.5, 1);
        this.transform.updateMatrix();
        this.signs.setMatrixAt(signCount, this.transform.matrix);
        this.signs.setColorAt(signCount, building.signColor);
        signCount += 1;
      }
    });

    this.buildings.count = this.specs.length;
    this.rooftops.count = this.specs.length;
    this.windows.count = windowCount;
    this.signs.count = signCount;
    this.buildings.instanceMatrix.needsUpdate = true;
    this.rooftops.instanceMatrix.needsUpdate = true;
    this.windows.instanceMatrix.needsUpdate = true;
    this.signs.instanceMatrix.needsUpdate = true;
    if (this.buildings.instanceColor) this.buildings.instanceColor.needsUpdate = true;
    if (this.rooftops.instanceColor) this.rooftops.instanceColor.needsUpdate = true;
    if (this.windows.instanceColor) this.windows.instanceColor.needsUpdate = true;
    if (this.signs.instanceColor) this.signs.instanceColor.needsUpdate = true;
    this.buildings.computeBoundingSphere();
    this.rooftops.computeBoundingSphere();
    this.windows.computeBoundingSphere();
    this.signs.computeBoundingSphere();
  }
}

export class BuildingFactory {
  readonly bodyGeometry = new THREE.BoxGeometry(1, 1, 1);
  readonly roofGeometry = new THREE.BoxGeometry(1, 1, 1);
  readonly windowGeometry = new THREE.BoxGeometry(0.42, 0.45, 0.055);
  readonly signGeometry = new THREE.BoxGeometry(1, 1, 0.13);
  private readonly bodyMaterial = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.88 });
  private readonly roofMaterial = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.84 });
  private readonly windowMaterial = new THREE.MeshStandardMaterial({
    color: '#ffffff',
    emissive: '#7c928d',
    emissiveIntensity: 0.3,
    roughness: 0.42,
  });
  private readonly signMaterial = new THREE.MeshStandardMaterial({
    color: '#ffffff',
    roughness: 0.74,
    metalness: 0.04,
  });

  createSet(root: THREE.Group, seed: number): BuildingSet {
    const set = new BuildingSet(
      root,
      this.bodyGeometry,
      this.roofGeometry,
      this.windowGeometry,
      this.signGeometry,
      this.bodyMaterial,
      this.roofMaterial,
      this.windowMaterial,
      this.signMaterial,
    );
    set.regenerate(seed);
    return set;
  }

  dispose(): void {
    this.bodyGeometry.dispose();
    this.roofGeometry.dispose();
    this.windowGeometry.dispose();
    this.signGeometry.dispose();
    this.bodyMaterial.dispose();
    this.roofMaterial.dispose();
    this.windowMaterial.dispose();
    this.signMaterial.dispose();
  }
}
