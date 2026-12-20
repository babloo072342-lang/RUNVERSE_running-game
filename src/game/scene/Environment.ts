import * as THREE from 'three';

export class Environment {
  private readonly scene: THREE.Scene;
  private readonly animatedAccents: THREE.Object3D[] = [];

  constructor(scene: THREE.Scene) {
    this.scene = scene;
    this.addGround();
    this.addTrack();
    this.addTrackDetails();
    this.addHorizonArchitecture();
  }

  update(deltaSeconds: number): void {
    for (const accent of this.animatedAccents) {
      accent.rotation.y += deltaSeconds * 0.08;
    }
  }

  dispose(): void {
    const resources = new Set<THREE.BufferGeometry | THREE.Material>();
    this.scene.traverse((object) => {
      if (!(object instanceof THREE.Mesh)) return;
      resources.add(object.geometry);
      const materials = Array.isArray(object.material) ? object.material : [object.material];
      materials.forEach((material) => resources.add(material));
    });
    resources.forEach((resource) => resource.dispose());
  }

  private addGround(): void {
    const groundMaterial = new THREE.MeshStandardMaterial({ color: '#91b8bd', roughness: 0.94 });
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(240, 240), groundMaterial);
    ground.rotation.x = -Math.PI / 2;
    ground.position.set(0, -0.08, -68);
    this.scene.add(ground);
  }

  private addTrack(): void {
    const trackMaterial = new THREE.MeshStandardMaterial({
      color: '#26384b',
      roughness: 0.76,
      metalness: 0.06,
    });
    const track = new THREE.Mesh(new THREE.PlaneGeometry(9, 180), trackMaterial);
    track.rotation.x = -Math.PI / 2;
    track.position.set(0, 0, -75);
    this.scene.add(track);

    const edgeMaterial = new THREE.MeshStandardMaterial({
      color: '#d9f5ed',
      emissive: '#50c7d7',
      emissiveIntensity: 0.28,
    });
    for (const x of [-4.35, 4.35]) {
      const edge = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.025, 180), edgeMaterial);
      edge.position.set(x, 0.025, -75);
      this.scene.add(edge);
    }
  }

  private addTrackDetails(): void {
    const laneMaterial = new THREE.MeshStandardMaterial({
      color: '#8bdde4',
      emissive: '#3cb7c9',
      emissiveIntensity: 0.35,
      roughness: 0.6,
    });

    for (const x of [-1.5, 1.5]) {
      for (let index = 0; index < 19; index += 1) {
        const dash = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.018, 2.1), laneMaterial);
        dash.position.set(x, 0.018, 7 - index * 8.5);
        this.scene.add(dash);
      }
    }

    const accentMaterial = new THREE.MeshStandardMaterial({
      color: '#f5cb5a',
      emissive: '#e6a52a',
      emissiveIntensity: 0.36,
      metalness: 0.18,
      roughness: 0.44,
    });
    for (const x of [-7, 7]) {
      for (let index = 0; index < 10; index += 1) {
        const marker = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.16, 0.12), accentMaterial);
        marker.position.set(x, 0.08, -index * 15 - 5);
        marker.rotation.y = Math.PI / 4;
        this.scene.add(marker);
        this.animatedAccents.push(marker);
      }
    }
  }

  private addHorizonArchitecture(): void {
    const structureMaterial = new THREE.MeshStandardMaterial({
      color: '#637e8a',
      roughness: 0.82,
      metalness: 0.12,
    });
    const highlightMaterial = new THREE.MeshStandardMaterial({
      color: '#9ac2c5',
      roughness: 0.68,
      metalness: 0.16,
    });

    for (let index = 0; index < 8; index += 1) {
      const z = -14 - index * 16;
      const width = 8.7 + index * 0.11;
      const height = 0.6;
      const archGroup = new THREE.Group();
      const left = new THREE.Mesh(new THREE.BoxGeometry(0.22, height, 0.24), structureMaterial);
      left.position.set(-width / 2, height / 2, 0);
      const right = left.clone();
      right.position.x = width / 2;
      const top = new THREE.Mesh(new THREE.BoxGeometry(width, 0.22, 0.24), highlightMaterial);
      top.position.set(0, height, 0);
      archGroup.add(left, right, top);
      archGroup.position.z = z;
      this.scene.add(archGroup);
    }

    const skylineMaterial = new THREE.MeshStandardMaterial({
      color: '#78959a',
      roughness: 0.9,
      metalness: 0.05,
    });
    for (let index = 0; index < 26; index += 1) {
      const side = index % 2 === 0 ? -1 : 1;
      const height = 3 + ((index * 7) % 9);
      const width = 2.5 + ((index * 3) % 4);
      const depth = 3 + ((index * 5) % 5);
      const building = new THREE.Mesh(
        new THREE.BoxGeometry(width, height, depth),
        skylineMaterial,
      );
      building.position.set(side * (10 + ((index * 11) % 16)), height / 2 - 0.06, -12 - index * 7.4);
      this.scene.add(building);
    }
  }
}
