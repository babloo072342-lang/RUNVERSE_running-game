import * as THREE from 'three';
import { type ObstacleType } from './ObstacleConfig';

type MaterialName = 'orange' | 'yellow' | 'cream' | 'charcoal' | 'concrete' | 'blue' | 'green';

export class ObstacleFactory {
  private readonly boxGeometry = new THREE.BoxGeometry(1, 1, 1);
  private readonly cylinderGeometry = new THREE.CylinderGeometry(0.5, 0.5, 1, 12);
  private readonly coneGeometry = new THREE.ConeGeometry(0.5, 1, 12);
  private readonly materials: Record<MaterialName, THREE.MeshStandardMaterial> = {
    orange: new THREE.MeshStandardMaterial({ color: '#ef7833', roughness: 0.78 }),
    yellow: new THREE.MeshStandardMaterial({ color: '#f2c64f', roughness: 0.72 }),
    cream: new THREE.MeshStandardMaterial({ color: '#f4eee0', roughness: 0.84 }),
    charcoal: new THREE.MeshStandardMaterial({ color: '#34434a', roughness: 0.9 }),
    concrete: new THREE.MeshStandardMaterial({ color: '#97a5a4', roughness: 0.96 }),
    blue: new THREE.MeshStandardMaterial({ color: '#43899b', roughness: 0.8 }),
    green: new THREE.MeshStandardMaterial({ color: '#5d9d79', roughness: 0.82 }),
  };

  createVisual(type: ObstacleType): THREE.Group {
    const root = new THREE.Group();
    root.name = `${type}-visual`;
    switch (type) {
      case 'road-barrier':
        this.createRoadBarrier(root);
        break;
      case 'low-construction-barrier':
        this.createLowBarrier(root);
        break;
      case 'small-road-block':
        this.createSmallBlock(root);
        break;
      case 'overhead-road-sign':
        this.createOverheadSign(root);
        break;
      case 'low-hanging-barrier':
        this.createHangingBarrier(root);
        break;
      case 'construction-overhead-frame':
        this.createConstructionFrame(root);
        break;
      case 'large-road-block':
        this.createLargeBlock(root);
        break;
      case 'traffic-barrier':
        this.createTrafficBarrier(root);
        break;
      case 'construction-equipment':
        this.createEquipment(root);
        break;
      case 'traffic-cone':
        this.createCone(root);
        break;
      case 'roadside-object':
        this.createRoadsideObject(root);
        break;
      case 'construction-decoration':
        this.createConstructionDecoration(root);
        break;
    }
    return root;
  }

  dispose(): void {
    this.boxGeometry.dispose();
    this.cylinderGeometry.dispose();
    this.coneGeometry.dispose();
    for (const material of Object.values(this.materials)) material.dispose();
  }

  private createRoadBarrier(root: THREE.Group): void {
    this.add(root, 'box', 'orange', 0, 0.42, 0, 2.2, 0.55, 0.34);
    for (const x of [-0.76, -0.38, 0, 0.38, 0.76]) {
      this.add(root, 'box', 'cream', x, 0.42, 0.18, 0.16, 0.43, 0.025);
    }
    this.add(root, 'cylinder', 'charcoal', -0.78, 0.11, 0, 0.36, 0.16, 0.36);
    this.add(root, 'cylinder', 'charcoal', 0.78, 0.11, 0, 0.36, 0.16, 0.36);
  }

  private createLowBarrier(root: THREE.Group): void {
    this.add(root, 'box', 'charcoal', 0, 0.38, 0, 2.05, 0.58, 0.5);
    this.add(root, 'box', 'yellow', 0, 0.69, 0, 2.08, 0.12, 0.54);
    for (const x of [-0.72, -0.24, 0.24, 0.72]) {
      this.add(root, 'box', 'orange', x, 0.38, 0.26, 0.2, 0.46, 0.025);
    }
    this.add(root, 'box', 'concrete', 0, 0.08, 0, 1.65, 0.16, 0.7);
  }

  private createSmallBlock(root: THREE.Group): void {
    this.add(root, 'box', 'concrete', 0, 0.4, 0, 1.25, 0.78, 0.86);
    this.add(root, 'box', 'yellow', 0, 0.82, 0, 1.05, 0.1, 0.72);
    this.add(root, 'box', 'orange', -0.38, 0.55, 0.44, 0.16, 0.38, 0.03);
    this.add(root, 'box', 'orange', 0.38, 0.55, 0.44, 0.16, 0.38, 0.03);
  }

  private createOverheadSign(root: THREE.Group): void {
    this.add(root, 'cylinder', 'charcoal', -1.02, 1.28, 0, 0.18, 2.56, 0.18);
    this.add(root, 'cylinder', 'charcoal', 1.02, 1.28, 0, 0.18, 2.56, 0.18);
    this.add(root, 'box', 'blue', 0, 2.5, 0, 2.2, 0.58, 0.18);
    this.add(root, 'box', 'cream', 0, 2.5, 0.11, 1.82, 0.34, 0.035);
    this.add(root, 'box', 'yellow', 0, 2.13, 0, 2.3, 0.13, 0.3);
  }

  private createHangingBarrier(root: THREE.Group): void {
    this.add(root, 'cylinder', 'charcoal', -0.98, 1.27, 0, 0.14, 2.54, 0.14);
    this.add(root, 'cylinder', 'charcoal', 0.98, 1.27, 0, 0.14, 2.54, 0.14);
    this.add(root, 'box', 'yellow', 0, 2.42, 0, 2.16, 0.48, 0.42);
    for (const x of [-0.72, -0.24, 0.24, 0.72]) {
      this.add(root, 'box', 'charcoal', x, 2.42, 0.22, 0.18, 0.42, 0.035);
    }
  }

  private createConstructionFrame(root: THREE.Group): void {
    this.add(root, 'box', 'orange', -1.05, 1.25, 0, 0.2, 2.5, 0.2);
    this.add(root, 'box', 'orange', 1.05, 1.25, 0, 0.2, 2.5, 0.2);
    this.add(root, 'box', 'yellow', 0, 2.47, 0, 2.4, 0.24, 0.42);
    this.add(root, 'box', 'charcoal', 0, 2.24, 0.2, 2.2, 0.16, 0.04);
    for (const x of [-0.72, 0, 0.72]) {
      this.add(root, 'box', 'cream', x, 2.47, 0.23, 0.22, 0.18, 0.035);
    }
  }

  private createLargeBlock(root: THREE.Group): void {
    this.add(root, 'box', 'concrete', 0, 1.35, 0, 2.12, 2.55, 1.25);
    this.add(root, 'box', 'blue', 0, 2.67, 0, 1.78, 0.22, 1.05);
    this.add(root, 'box', 'yellow', 0, 1.95, 0.64, 1.5, 0.22, 0.045);
  }

  private createTrafficBarrier(root: THREE.Group): void {
    this.add(root, 'box', 'orange', 0, 0.68, 0, 2.32, 1.15, 0.75);
    this.add(root, 'box', 'cream', 0, 1.24, 0, 2.38, 0.14, 0.82);
    this.add(root, 'box', 'yellow', 0, 1.86, 0, 2.2, 1.05, 0.72);
    this.add(root, 'box', 'charcoal', 0, 2.4, 0, 2.32, 0.12, 0.78);
    for (const x of [-0.84, -0.28, 0.28, 0.84]) {
      this.add(root, 'box', 'charcoal', x, 0.67, 0.39, 0.2, 0.92, 0.035);
    }
    this.add(root, 'box', 'orange', -0.52, 1.85, 0.37, 0.22, 0.82, 0.04);
    this.add(root, 'box', 'orange', 0.52, 1.85, 0.37, 0.22, 0.82, 0.04);
    this.add(root, 'box', 'charcoal', 0, 0.1, 0, 2.1, 0.2, 0.95);
  }

  private createEquipment(root: THREE.Group): void {
    this.add(root, 'box', 'yellow', 0, 1.15, 0, 1.72, 1.9, 1.25);
    this.add(root, 'box', 'charcoal', 0, 2.16, 0, 1.9, 0.2, 1.38);
    this.add(root, 'box', 'blue', 0, 1.28, 0.65, 0.72, 0.56, 0.06);
    this.add(root, 'cylinder', 'charcoal', -0.62, 0.18, 0.68, 0.38, 0.36, 0.24);
    this.add(root, 'cylinder', 'charcoal', 0.62, 0.18, 0.68, 0.38, 0.36, 0.24);
  }

  private createCone(root: THREE.Group): void {
    this.add(root, 'box', 'charcoal', 0, 0.06, 0, 0.56, 0.12, 0.56);
    this.add(root, 'cone', 'orange', 0, 0.5, 0, 0.42, 0.84, 0.42);
    this.add(root, 'cylinder', 'cream', 0, 0.46, 0, 0.29, 0.09, 0.29);
  }

  private createRoadsideObject(root: THREE.Group): void {
    this.add(root, 'box', 'green', 0, 0.25, 0, 0.72, 0.5, 0.64);
    this.add(root, 'cylinder', 'charcoal', 0, 0.86, 0, 0.12, 0.78, 0.12);
    this.add(root, 'box', 'yellow', 0, 1.25, 0, 0.86, 0.18, 0.5);
    this.add(root, 'box', 'cream', 0, 1.13, 0.19, 0.46, 0.08, 0.035);
  }

  private createConstructionDecoration(root: THREE.Group): void {
    this.add(root, 'box', 'charcoal', 0, 0.1, 0, 1.1, 0.2, 0.55);
    this.add(root, 'box', 'yellow', 0, 0.69, 0, 0.96, 1.05, 0.22);
    this.add(root, 'box', 'orange', 0, 0.69, 0.13, 0.26, 0.82, 0.035);
    this.add(root, 'box', 'cream', 0, 1.24, 0, 0.44, 0.12, 0.3);
  }

  private add(
    parent: THREE.Group,
    shape: 'box' | 'cylinder' | 'cone',
    material: MaterialName,
    x: number,
    y: number,
    z: number,
    scaleX: number,
    scaleY: number,
    scaleZ: number,
  ): void {
    const geometry =
      shape === 'box'
        ? this.boxGeometry
        : shape === 'cylinder'
          ? this.cylinderGeometry
          : this.coneGeometry;
    const mesh = new THREE.Mesh(geometry, this.materials[material]);
    mesh.position.set(x, y, z);
    mesh.scale.set(scaleX, scaleY, scaleZ);
    mesh.castShadow = false;
    mesh.receiveShadow = true;
    parent.add(mesh);
  }
}
