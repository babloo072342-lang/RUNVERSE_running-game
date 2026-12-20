import * as THREE from 'three';

interface Building {
  position: THREE.Vector3;
  width: number;
  height: number;
  depth: number;
  color: THREE.Color;
}

interface Particle {
  x: number;
  y: number;
  z: number;
  phase: number;
  speed: number;
  scale: number;
}

export class MenuEnvironment {
  private readonly scene: THREE.Scene;
  private readonly root = new THREE.Group();
  private readonly runner?: THREE.Group;
  private readonly leftArm?: THREE.Group;
  private readonly rightArm?: THREE.Group;
  private readonly particles: THREE.InstancedMesh;
  private readonly particleData: Particle[] = [];
  private readonly matrix = new THREE.Matrix4();
  private readonly position = new THREE.Vector3();
  private readonly scale = new THREE.Vector3();
  private readonly rotation = new THREE.Quaternion();
  private readonly reducedMotionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
  private elapsed = 0;

  constructor(scene: THREE.Scene, private readonly renderLegacyBackdrop = false) {
    this.scene = scene;
    if (this.renderLegacyBackdrop) {
      this.addSkyAndGround();
      this.addRoad();
      this.addCity();
      this.addStreetFurniture();
      this.addSun();
    }

    if (this.renderLegacyBackdrop) {
      const character = this.createRunner();
      this.runner = character.root;
      this.leftArm = character.leftArm;
      this.rightArm = character.rightArm;
      this.runner.position.set(1.45, 0, 0.35);
      this.runner.scale.setScalar(1.08);
      this.root.add(this.runner);
    }

    this.particles = this.createParticles();
    this.root.add(this.particles);
    this.scene.add(this.root);
  }

  update(deltaSeconds: number): void {
    if (this.reducedMotionQuery.matches) return;

    this.elapsed += deltaSeconds;
    if (this.runner && this.leftArm && this.rightArm) {
      this.runner.position.y = Math.sin(this.elapsed * 2.1) * 0.025;
      this.runner.rotation.y = Math.sin(this.elapsed * 0.5) * 0.055;
      this.leftArm.rotation.x = Math.sin(this.elapsed * 1.7) * 0.08;
      this.rightArm.rotation.x = -Math.sin(this.elapsed * 1.7) * 0.08;
    }

    for (let index = 0; index < this.particleData.length; index += 1) {
      const particle = this.particleData[index];
      this.position.set(
        particle.x + Math.sin(this.elapsed * 0.22 + particle.phase) * 0.12,
        particle.y + Math.sin(this.elapsed * particle.speed + particle.phase) * 0.26,
        particle.z,
      );
      this.scale.setScalar(particle.scale);
      this.matrix.compose(this.position, this.rotation, this.scale);
      this.particles.setMatrixAt(index, this.matrix);
    }
    this.particles.instanceMatrix.needsUpdate = true;
  }

  dispose(): void {
    const resources = new Set<THREE.BufferGeometry | THREE.Material>();
    (this.renderLegacyBackdrop ? this.scene : this.root).traverse((object) => {
      if (!(object instanceof THREE.Mesh)) return;
      resources.add(object.geometry);
      const materials = Array.isArray(object.material) ? object.material : [object.material];
      materials.forEach((material) => resources.add(material));
    });
    resources.forEach((resource) => resource.dispose());
    this.root.removeFromParent();
  }

  private addSkyAndGround(): void {
    const groundMaterial = new THREE.MeshStandardMaterial({ color: '#91b5a6', roughness: 1 });
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(300, 300), groundMaterial);
    ground.rotation.x = -Math.PI / 2;
    ground.position.set(0, -0.16, -100);
    this.scene.add(ground);

    const sidewalkMaterial = new THREE.MeshStandardMaterial({ color: '#c4c5ae', roughness: 0.92 });
    const sidewalkGeometry = new THREE.BoxGeometry(1.65, 0.18, 210);
    for (const side of [-1, 1]) {
      const sidewalk = new THREE.Mesh(sidewalkGeometry, sidewalkMaterial);
      sidewalk.position.set(side * 5.3, -0.02, -101);
      this.scene.add(sidewalk);
    }
  }

  private addRoad(): void {
    const roadMaterial = new THREE.MeshStandardMaterial({
      color: '#32434c',
      roughness: 0.82,
      metalness: 0.04,
    });
    const road = new THREE.Mesh(new THREE.PlaneGeometry(9, 215), roadMaterial);
    road.rotation.x = -Math.PI / 2;
    road.position.set(0, -0.055, -99);
    this.scene.add(road);

    const edgeMaterial = new THREE.MeshStandardMaterial({
      color: '#f4d57c',
      emissive: '#e8a84b',
      emissiveIntensity: 0.18,
    });
    const roadEdgeGeometry = new THREE.BoxGeometry(0.08, 0.025, 210);
    for (const x of [-4.25, 4.25]) {
      const edge = new THREE.Mesh(roadEdgeGeometry, edgeMaterial);
      edge.position.set(x, -0.025, -100);
      this.scene.add(edge);
    }

    const laneMaterial = new THREE.MeshStandardMaterial({
      color: '#d8e5d7',
      emissive: '#8ce0dd',
      emissiveIntensity: 0.12,
      roughness: 0.68,
    });
    const laneDashGeometry = new THREE.BoxGeometry(0.045, 0.018, 2.2);
    const laneDashes = new THREE.InstancedMesh(laneDashGeometry, laneMaterial, 42);
    const transform = new THREE.Object3D();
    let dashIndex = 0;
    for (const x of [-1.5, 1.5]) {
      for (let row = 0; row < 21; row += 1) {
        transform.position.set(x, -0.033, 8 - row * 9.5);
        transform.updateMatrix();
        laneDashes.setMatrixAt(dashIndex, transform.matrix);
        dashIndex += 1;
      }
    }
    this.scene.add(laneDashes);
  }

  private addCity(): void {
    const buildingColors = ['#7eb2b1', '#d2ad8d', '#87a8c1', '#d2c58f', '#91b9a2'];
    const buildings: Building[] = [];

    for (let index = 0; index < 22; index += 1) {
      const side = index % 2 === 0 ? -1 : 1;
      const row = Math.floor(index / 2);
      const width = 3.2 + ((row * 7) % 5) * 0.42;
      const height = 6 + ((row * 5 + 2) % 8) * 1.35;
      const depth = 4 + ((row * 3) % 4) * 0.8;
      const distance = 9 + row * 8.4;
      const x = side * (7.2 + (row % 3) * 1.8);
      const z = -distance;
      const color = new THREE.Color(buildingColors[row % buildingColors.length]);
      buildings.push({
        position: new THREE.Vector3(x, height / 2 - 0.08, z),
        width,
        height,
        depth,
        color,
      });
    }

    const buildingGeometry = new THREE.BoxGeometry(1, 1, 1);
    const buildingMaterial = new THREE.MeshStandardMaterial({
      color: '#ffffff',
      roughness: 0.88,
      metalness: 0.04,
    });
    const buildingMesh = new THREE.InstancedMesh(buildingGeometry, buildingMaterial, buildings.length);
    const transform = new THREE.Object3D();
    buildings.forEach((building, index) => {
      transform.position.copy(building.position);
      transform.scale.set(building.width, building.height, building.depth);
      transform.updateMatrix();
      buildingMesh.setMatrixAt(index, transform.matrix);
      buildingMesh.setColorAt(index, building.color);
    });
    buildingMesh.instanceMatrix.needsUpdate = true;
    if (buildingMesh.instanceColor) buildingMesh.instanceColor.needsUpdate = true;
    this.scene.add(buildingMesh);

    this.addBuildingWindows(buildings);
    this.addRooftops(buildings);
  }

  private addBuildingWindows(buildings: Building[]): void {
    const windows: Array<{ position: THREE.Vector3; color: THREE.Color }> = [];
    for (const building of buildings) {
      const columns = Math.max(2, Math.floor(building.width / 1.15));
      const rows = Math.max(2, Math.floor(building.height / 1.45));
      for (let row = 0; row < rows; row += 1) {
        for (let column = 0; column < columns; column += 1) {
          const x =
            building.position.x -
            building.width * 0.5 +
            ((column + 0.5) / columns) * building.width;
          const y = 0.72 + row * 1.35;
          if (y > building.height - 0.45) continue;
          windows.push({
            position: new THREE.Vector3(x, y, building.position.z + building.depth * 0.5 + 0.025),
            color: (row + column) % 4 === 0 ? new THREE.Color('#ffe3a2') : new THREE.Color('#b5e0dc'),
          });
        }
      }
    }

    const geometry = new THREE.BoxGeometry(0.43, 0.36, 0.055);
    const material = new THREE.MeshStandardMaterial({
      color: '#ffffff',
      emissive: '#b5c8c0',
      emissiveIntensity: 0.45,
      roughness: 0.46,
    });
    const mesh = new THREE.InstancedMesh(geometry, material, windows.length);
    const transform = new THREE.Object3D();
    windows.forEach((windowLight, index) => {
      transform.position.copy(windowLight.position);
      transform.updateMatrix();
      mesh.setMatrixAt(index, transform.matrix);
      mesh.setColorAt(index, windowLight.color);
    });
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    this.scene.add(mesh);
  }

  private addRooftops(buildings: Building[]): void {
    const ledges: Array<{ position: THREE.Vector3; width: number }> = [];
    for (const building of buildings) {
      for (let floor = 1; floor < building.height / 3; floor += 1) {
        ledges.push({
          position: new THREE.Vector3(
            building.position.x,
            floor * 3,
            building.position.z + building.depth * 0.5 + 0.035,
          ),
          width: building.width,
        });
      }
    }
    if (ledges.length === 0) return;

    const geometry = new THREE.BoxGeometry(1, 0.08, 0.11);
    const material = new THREE.MeshStandardMaterial({ color: '#d6c49c', roughness: 0.68 });
    const mesh = new THREE.InstancedMesh(geometry, material, ledges.length);
    const transform = new THREE.Object3D();
    ledges.forEach((ledge, index) => {
      transform.position.copy(ledge.position);
      transform.scale.set(ledge.width, 1, 1);
      transform.updateMatrix();
      mesh.setMatrixAt(index, transform.matrix);
    });
    mesh.instanceMatrix.needsUpdate = true;
    this.scene.add(mesh);
  }

  private addStreetFurniture(): void {
    const lampCount = 14;
    const poleGeometry = new THREE.CylinderGeometry(0.055, 0.085, 4.3, 7);
    const poleMaterial = new THREE.MeshStandardMaterial({ color: '#476a70', roughness: 0.5, metalness: 0.3 });
    const poles = new THREE.InstancedMesh(poleGeometry, poleMaterial, lampCount);
    const armGeometry = new THREE.BoxGeometry(1.1, 0.09, 0.1);
    const armMaterial = new THREE.MeshStandardMaterial({ color: '#476a70', roughness: 0.5, metalness: 0.28 });
    const arms = new THREE.InstancedMesh(armGeometry, armMaterial, lampCount);
    const lampGeometry = new THREE.SphereGeometry(0.17, 8, 6);
    const lampMaterial = new THREE.MeshStandardMaterial({
      color: '#ffe9a8',
      emissive: '#ffcb67',
      emissiveIntensity: 1.2,
    });
    const bulbs = new THREE.InstancedMesh(lampGeometry, lampMaterial, lampCount);
    const transform = new THREE.Object3D();

    for (let index = 0; index < lampCount; index += 1) {
      const side = index % 2 === 0 ? -1 : 1;
      const row = Math.floor(index / 2);
      const x = side * (5.8 + (row % 2) * 0.45);
      const z = -8 - row * 19;

      transform.position.set(x, 2.05, z);
      transform.updateMatrix();
      poles.setMatrixAt(index, transform.matrix);

      transform.position.set(x - side * 0.44, 4.05, z);
      transform.scale.set(1, 1, 1);
      transform.updateMatrix();
      arms.setMatrixAt(index, transform.matrix);

      transform.position.set(x - side * 0.89, 3.88, z);
      transform.scale.setScalar(1);
      transform.updateMatrix();
      bulbs.setMatrixAt(index, transform.matrix);
    }
    poles.instanceMatrix.needsUpdate = true;
    arms.instanceMatrix.needsUpdate = true;
    bulbs.instanceMatrix.needsUpdate = true;
    this.scene.add(poles, arms, bulbs);

    const planterGeometry = new THREE.CylinderGeometry(0.48, 0.6, 0.45, 8);
    const planterMaterial = new THREE.MeshStandardMaterial({ color: '#bf9475', roughness: 0.8 });
    const planters = new THREE.InstancedMesh(planterGeometry, planterMaterial, 10);
    const shrubGeometry = new THREE.IcosahedronGeometry(0.72, 1);
    const shrubMaterial = new THREE.MeshStandardMaterial({ color: '#5d9c7e', roughness: 0.94 });
    const shrubs = new THREE.InstancedMesh(shrubGeometry, shrubMaterial, 10);

    for (let index = 0; index < 10; index += 1) {
      const side = index % 2 === 0 ? -1 : 1;
      const row = Math.floor(index / 2);
      const x = side * (6.6 + (row % 2) * 0.4);
      const z = -13 - row * 26;
      transform.position.set(x, 0.08, z);
      transform.scale.setScalar(1);
      transform.updateMatrix();
      planters.setMatrixAt(index, transform.matrix);
      transform.position.set(x, 0.7, z);
      transform.scale.set(1, 0.82 + (row % 2) * 0.16, 0.9);
      transform.updateMatrix();
      shrubs.setMatrixAt(index, transform.matrix);
    }
    planters.instanceMatrix.needsUpdate = true;
    shrubs.instanceMatrix.needsUpdate = true;
    this.scene.add(planters, shrubs);
  }

  private addSun(): void {
    const sun = new THREE.Mesh(
      new THREE.SphereGeometry(2.4, 16, 12),
      new THREE.MeshBasicMaterial({ color: '#ffe0a0' }),
    );
    sun.position.set(-20, 17, -83);
    this.scene.add(sun);
  }

  private createRunner(): { root: THREE.Group; leftArm: THREE.Group; rightArm: THREE.Group } {
    const root = new THREE.Group();
    const red = new THREE.MeshStandardMaterial({ color: '#d9444a', roughness: 0.62 });
    const redLight = new THREE.MeshStandardMaterial({ color: '#f05b5d', roughness: 0.55 });
    const pants = new THREE.MeshStandardMaterial({ color: '#253342', roughness: 0.76 });
    const shoeMaterial = new THREE.MeshStandardMaterial({ color: '#f5eee0', roughness: 0.54 });
    const soleMaterial = new THREE.MeshStandardMaterial({ color: '#f1bf54', roughness: 0.66 });
    const skin = new THREE.MeshStandardMaterial({ color: '#f0b58a', roughness: 0.72 });
    const hair = new THREE.MeshStandardMaterial({ color: '#40313a', roughness: 0.82 });
    const eye = new THREE.MeshStandardMaterial({ color: '#202b32', roughness: 0.45 });
    const trim = new THREE.MeshStandardMaterial({ color: '#f5dec0', roughness: 0.5 });

    const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.43, 0.62, 4, 9), red);
    torso.position.y = 1.57;
    torso.scale.set(1, 1, 0.92);
    root.add(torso);

    const hood = new THREE.Mesh(new THREE.SphereGeometry(0.39, 12, 9), redLight);
    hood.position.set(0, 2.08, -0.22);
    hood.scale.set(1, 1, 0.7);
    root.add(hood);

    const waist = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.32, 0.48), pants);
    waist.position.y = 0.99;
    root.add(waist);

    for (const side of [-1, 1]) {
      const leg = new THREE.Mesh(new THREE.CapsuleGeometry(0.19, 0.57, 3, 7), pants);
      leg.position.set(side * 0.2, 0.64, 0);
      root.add(leg);

      const sole = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.105, 0.66), soleMaterial);
      sole.position.set(side * 0.21, 0.13, 0.12);
      root.add(sole);
      const shoe = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.2, 0.61), shoeMaterial);
      shoe.position.set(side * 0.21, 0.25, 0.12);
      root.add(shoe);
      const toe = new THREE.Mesh(new THREE.SphereGeometry(0.19, 8, 6), shoeMaterial);
      toe.scale.set(1, 0.62, 1.35);
      toe.position.set(side * 0.21, 0.28, 0.32);
      root.add(toe);
    }

    const leftArm = this.createArm(-1, red, skin);
    const rightArm = this.createArm(1, red, skin);
    root.add(leftArm, rightArm);

    const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.15, 0.24, 8), skin);
    neck.position.set(0, 2.16, 0.02);
    root.add(neck);
    const face = new THREE.Mesh(new THREE.SphereGeometry(0.36, 14, 12), skin);
    face.position.set(0, 2.48, 0.045);
    face.scale.set(0.9, 1.05, 0.9);
    root.add(face);

    const hairCap = new THREE.Mesh(
      new THREE.SphereGeometry(0.365, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.57),
      hair,
    );
    hairCap.position.set(0, 2.56, 0.025);
    hairCap.scale.set(1, 0.92, 0.92);
    root.add(hairCap);

    for (const side of [-1, 1]) {
      const eyeWhite = new THREE.Mesh(
        new THREE.SphereGeometry(0.066, 8, 6),
        new THREE.MeshStandardMaterial({ color: '#fff8ed', roughness: 0.45 }),
      );
      eyeWhite.position.set(side * 0.115, 2.47, 0.355);
      eyeWhite.scale.set(0.82, 1.06, 0.6);
      root.add(eyeWhite);

      const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.032, 7, 5), eye);
      pupil.position.set(side * 0.11 + 0.015, 2.47, 0.392);
      root.add(pupil);

      const ear = new THREE.Mesh(new THREE.SphereGeometry(0.085, 7, 5), skin);
      ear.position.set(side * 0.32, 2.43, 0.03);
      root.add(ear);
    }

    const smileCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.1, 2.34, 0.365),
      new THREE.Vector3(0, 2.31, 0.39),
      new THREE.Vector3(0.1, 2.34, 0.365),
    ]);
    root.add(new THREE.Mesh(new THREE.TubeGeometry(smileCurve, 8, 0.018, 5, false), eye));

    const hoodiePocket = new THREE.Mesh(new THREE.BoxGeometry(0.37, 0.19, 0.025), redLight);
    hoodiePocket.position.set(0, 1.41, 0.395);
    root.add(hoodiePocket);
    for (const side of [-1, 1]) {
      const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.28, 5), trim);
      cord.position.set(side * 0.095, 1.86, 0.39);
      root.add(cord);
    }

    return { root, leftArm, rightArm };
  }

  private createArm(
    side: -1 | 1,
    sleeveMaterial: THREE.Material,
    skinMaterial: THREE.Material,
  ): THREE.Group {
    const arm = new THREE.Group();
    arm.position.set(side * 0.43, 1.91, 0.005);
    arm.rotation.z = side * 0.13;

    const sleeve = new THREE.Mesh(new THREE.CapsuleGeometry(0.16, 0.48, 3, 7), sleeveMaterial);
    sleeve.position.set(side * 0.05, -0.35, 0);
    sleeve.rotation.z = -side * 0.11;
    arm.add(sleeve);

    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.145, 8, 6), skinMaterial);
    hand.position.set(side * 0.08, -0.69, 0.035);
    arm.add(hand);
    return arm;
  }

  private createParticles(): THREE.InstancedMesh {
    const particleCount = 34;
    const mesh = new THREE.InstancedMesh(
      new THREE.SphereGeometry(0.055, 6, 5),
      new THREE.MeshBasicMaterial({ color: '#fff2ca' }),
      particleCount,
    );
    const initialMatrix = new THREE.Object3D();
    for (let index = 0; index < particleCount; index += 1) {
      const column = index % 9;
      const row = Math.floor(index / 9);
      const particle: Particle = {
        x: ((column * 17) % 13) - 6,
        y: 0.8 + ((index * 7) % 9) * 0.62,
        z: -5 - row * 12 - (column % 4) * 4,
        phase: index * 1.7,
        speed: 0.35 + (index % 5) * 0.09,
        scale: 0.45 + (index % 4) * 0.14,
      };
      this.particleData.push(particle);
      initialMatrix.position.set(particle.x, particle.y, particle.z);
      initialMatrix.scale.setScalar(particle.scale);
      initialMatrix.updateMatrix();
      mesh.setMatrixAt(index, initialMatrix.matrix);
    }
    mesh.instanceMatrix.needsUpdate = true;
    return mesh;
  }
}
