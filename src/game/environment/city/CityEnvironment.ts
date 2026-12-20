import * as THREE from 'three';
import { BuildingFactory, type BuildingSet } from './BuildingFactory';
import { RoadsideFactory } from './RoadsideFactory';

interface CloudPuff {
  x: number;
  y: number;
  z: number;
  sx: number;
  sy: number;
  sz: number;
  phase: number;
}

export class CityEnvironment {
  private readonly root = new THREE.Group();
  private readonly buildingFactory = new BuildingFactory();
  private readonly roadsideFactory = new RoadsideFactory();
  private readonly clouds: THREE.InstancedMesh;
  private readonly cloudPuffs: CloudPuff[] = [];
  private readonly cloudMatrix = new THREE.Matrix4();
  private readonly cloudPosition = new THREE.Vector3();
  private readonly cloudScale = new THREE.Vector3();
  private readonly cloudRotation = new THREE.Quaternion();
  private skyTexture: THREE.CanvasTexture | undefined;
  private elapsed = 0;

  constructor(private readonly scene: THREE.Scene) {
    this.addSky();
    this.addSkyline();
    this.clouds = this.createClouds();
    this.root.add(this.clouds);
    this.scene.add(this.root);
  }

  addSegmentDetails(root: THREE.Group, seed: number): () => void {
    const buildings: BuildingSet = this.buildingFactory.createSet(root, seed);
    const roadside = this.roadsideFactory.createSet(root, seed ^ 0x9e3779b9);
    let currentSeed = seed;
    return () => {
      currentSeed += 7919;
      buildings.regenerate(currentSeed);
      roadside.regenerate(currentSeed ^ 0x9e3779b9);
    };
  }

  update(deltaSeconds: number): void {
    this.elapsed += deltaSeconds;
    for (let index = 0; index < this.cloudPuffs.length; index += 1) {
      const puff = this.cloudPuffs[index];
      const speed = 0.12 + puff.phase * 0.003;
      const x = ((puff.x + this.elapsed * speed) % 120 + 120) % 120 - 60;
      this.cloudPosition.set(x, puff.y, puff.z);
      this.cloudScale.set(puff.sx, puff.sy, puff.sz);
      this.cloudMatrix.compose(this.cloudPosition, this.cloudRotation, this.cloudScale);
      this.clouds.setMatrixAt(index, this.cloudMatrix);
    }
    this.clouds.instanceMatrix.needsUpdate = true;
  }

  dispose(): void {
    this.root.removeFromParent();
    const resources = new Set<THREE.BufferGeometry | THREE.Material>();
    this.root.traverse((object) => {
      if (!(object instanceof THREE.Mesh)) return;
      resources.add(object.geometry);
      const materials = Array.isArray(object.material) ? object.material : [object.material];
      materials.forEach((material) => resources.add(material));
    });
    resources.forEach((resource) => resource.dispose());
    this.skyTexture?.dispose();
    this.buildingFactory.dispose();
    this.roadsideFactory.dispose();
  }

  private addSky(): void {
    const canvas = document.createElement('canvas');
    canvas.width = 4;
    canvas.height = 128;
    const context = canvas.getContext('2d');
    if (!context) throw new Error('RUNVERSE could not create the city sky gradient.');
    const gradient = context.createLinearGradient(0, 0, 0, canvas.height);
    gradient.addColorStop(0, '#67a8e8');
    gradient.addColorStop(0.52, '#a7d6ea');
    gradient.addColorStop(1, '#e8e7d2');
    context.fillStyle = gradient;
    context.fillRect(0, 0, canvas.width, canvas.height);

    this.skyTexture = new THREE.CanvasTexture(canvas);
    this.skyTexture.colorSpace = THREE.SRGBColorSpace;
    const sky = new THREE.Mesh(
      new THREE.SphereGeometry(380, 32, 20),
      new THREE.MeshBasicMaterial({
        map: this.skyTexture,
        side: THREE.BackSide,
        depthWrite: false,
        fog: false,
      }),
    );
    sky.frustumCulled = false;
    sky.renderOrder = -10;
    this.root.add(sky);
  }

  private addSkyline(): void {
    const geometry = new THREE.BoxGeometry(1, 1, 1);
    const material = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.94 });
    const skyline = new THREE.InstancedMesh(geometry, material, 34);
    skyline.castShadow = false;
    skyline.receiveShadow = true;
    const transform = new THREE.Object3D();
    let state = 0x51f15e;
    const random = (): number => {
      state = (state * 1664525 + 1013904223) >>> 0;
      return state / 4294967296;
    };
    const colors = ['#849fa7', '#91aeb2', '#a7b9b2', '#8097a4'].map(
      (color) => new THREE.Color(color),
    );
    for (let index = 0; index < skyline.count; index += 1) {
      const side = index % 2 === 0 ? -1 : 1;
      const width = 4 + random() * 8;
      const height = 9 + random() * 30;
      const depth = 6 + random() * 12;
      transform.position.set(side * (21 + random() * 46), height / 2 - 0.5, -82 - random() * 190);
      transform.scale.set(width, height, depth);
      transform.updateMatrix();
      skyline.setMatrixAt(index, transform.matrix);
      skyline.setColorAt(index, colors[Math.floor(random() * colors.length)]);
    }
    skyline.instanceMatrix.needsUpdate = true;
    if (skyline.instanceColor) skyline.instanceColor.needsUpdate = true;
    this.root.add(skyline);
  }

  private createClouds(): THREE.InstancedMesh {
    const count = 40;
    const mesh = new THREE.InstancedMesh(
      new THREE.SphereGeometry(1, 9, 7),
      new THREE.MeshStandardMaterial({ color: '#fffaf0', roughness: 1 }),
      count,
    );
    let state = 0x7a11c10d;
    const random = (): number => {
      state = (state * 1664525 + 1013904223) >>> 0;
      return state / 4294967296;
    };
    for (let index = 0; index < count; index += 1) {
      const puff: CloudPuff = {
        x: -55 + random() * 110,
        y: 23 + random() * 25,
        z: -45 - random() * 200,
        sx: 3 + random() * 4,
        sy: 1.2 + random() * 1.8,
        sz: 2 + random() * 3,
        phase: random() * 20,
      };
      this.cloudPuffs.push(puff);
      this.cloudPosition.set(puff.x, puff.y, puff.z);
      this.cloudScale.set(puff.sx, puff.sy, puff.sz);
      this.cloudMatrix.compose(this.cloudPosition, this.cloudRotation, this.cloudScale);
      mesh.setMatrixAt(index, this.cloudMatrix);
    }
    mesh.instanceMatrix.needsUpdate = true;
    mesh.frustumCulled = false;
    return mesh;
  }
}
