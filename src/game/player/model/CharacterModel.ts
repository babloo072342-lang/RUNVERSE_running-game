import * as THREE from 'three';
import { CharacterMaterials } from './CharacterMaterials';
import { CharacterParts } from './CharacterParts';

export interface CharacterRig {
  root: THREE.Group;
  spine: THREE.Group;
  head: THREE.Group;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  leftElbow: THREE.Group;
  rightElbow: THREE.Group;
  leftLeg: THREE.Group;
  rightLeg: THREE.Group;
  leftKnee: THREE.Group;
  rightKnee: THREE.Group;
  leftFoot: THREE.Group;
  rightFoot: THREE.Group;
}

function addMesh(
  parent: THREE.Object3D,
  geometry: THREE.BufferGeometry,
  material: THREE.Material,
  name: string,
): THREE.Mesh {
  const mesh = new THREE.Mesh(geometry, material);
  mesh.name = name;
  mesh.castShadow = false;
  mesh.receiveShadow = false;
  parent.add(mesh);
  return mesh;
}

export class CharacterModel {
  constructor(
    private readonly parts: CharacterParts,
    private readonly materials: CharacterMaterials,
  ) {}

  create(): CharacterRig {
    const root = new THREE.Group();
    root.name = 'CharacterModel';

    const hips = new THREE.Group();
    hips.name = 'Hips';
    hips.position.y = 1;
    root.add(hips);

    const waist = addMesh(hips, this.parts.waist, this.materials.trousers, 'TrouserWaist');
    waist.position.set(0, -0.035, 0);

    const spine = new THREE.Group();
    spine.name = 'Spine';
    spine.position.y = 0.04;
    hips.add(spine);

    const torso = addMesh(spine, this.parts.torso, this.materials.hoodie, 'HoodieTorso');
    torso.position.set(0, 0.36, 0);
    torso.scale.z = 0.86;

    const hood = addMesh(spine, this.parts.hood, this.materials.hoodieShadow, 'Hood');
    hood.position.set(0, 0.97, -0.16);
    hood.scale.set(0.91, 1, 0.72);
    const hoodOpening = addMesh(spine, this.parts.hoodOpening, this.materials.hoodieTrim, 'HoodOpening');
    hoodOpening.position.set(0, 0.99, -0.145);

    const pocket = addMesh(spine, this.parts.hoodiePocket, this.materials.hoodieTrim, 'KangarooPocket');
    pocket.position.set(0, 0.18, 0.345);
    const pocketSeam = addMesh(spine, this.parts.pocketSeam, this.materials.hoodie, 'PocketSeam');
    pocketSeam.position.set(0, 0.27, 0.376);

    for (const side of [-1, 1]) {
      const eyelet = addMesh(spine, this.parts.hoodieEyelet, this.materials.hoodieShadow, 'HoodEyelet');
      eyelet.position.set(side * 0.105, 0.56, 0.335);
      const cord = addMesh(spine, this.parts.hoodieCord, this.materials.hoodieTrim, 'HoodDrawstring');
      cord.position.set(side * 0.105, 0.43, 0.344);
      cord.rotation.z = side * -0.055;
    }

    const head = new THREE.Group();
    head.name = 'Head';
    head.position.set(0, 1.02, 0);
    spine.add(head);

    const neck = addMesh(head, this.parts.neck, this.materials.skin, 'Neck');
    neck.position.set(0, -0.1, 0);
    const face = addMesh(head, this.parts.head, this.materials.skin, 'Face');
    face.position.set(0, 0.29, 0.015);
    face.scale.set(0.91, 1.06, 0.83);

    const hairCap = addMesh(head, this.parts.hairCap, this.materials.hair, 'HairCap');
    hairCap.position.set(0, 0.4, -0.075);
    hairCap.scale.set(1, 0.96, 0.94);
    const hairBack = addMesh(head, this.parts.hairBack, this.materials.hair, 'HairBack');
    hairBack.position.set(0, 0.23, -0.115);
    hairBack.scale.set(0.94, 0.84, 0.72);
    const fringe = addMesh(head, this.parts.hairFringe, this.materials.hairHighlight, 'SweptFringe');
    fringe.position.set(0.055, 0.51, 0.12);
    fringe.scale.set(0.82, 0.48, 0.76);

    for (const side of [-1, 1]) {
      const ear = addMesh(head, this.parts.ear, this.materials.skinLight, 'Ear');
      ear.position.set(side * 0.285, 0.2, 0.005);
      ear.scale.set(0.7, 1, 0.72);

      const eyeWhite = addMesh(head, this.parts.eye, this.materials.eyeWhite, 'EyeWhite');
      eyeWhite.position.set(side * 0.108, 0.29, 0.266);
      eyeWhite.scale.set(0.82, 1.12, 0.54);

      const pupil = addMesh(head, this.parts.pupil, this.materials.eye, 'Pupil');
      pupil.position.set(side * 0.102 + 0.01, 0.287, 0.318);

      const brow = addMesh(head, this.parts.shoeLace, this.materials.hair, 'Eyebrow');
      brow.position.set(side * 0.11, 0.395, 0.26);
      brow.scale.set(0.82, 0.8, 1);
      brow.rotation.z = side * 0.08;
    }

    const nose = addMesh(head, this.parts.nose, this.materials.skinLight, 'Nose');
    nose.position.set(0, 0.195, 0.293);
    nose.scale.set(0.72, 0.9, 0.78);
    addMesh(head, this.parts.smile, this.materials.mouth, 'Smile');

    const leftArm = this.createArm(spine, -1, 'LeftArm');
    const rightArm = this.createArm(spine, 1, 'RightArm');
    const leftLeg = this.createLeg(hips, -1, 'LeftLeg');
    const rightLeg = this.createLeg(hips, 1, 'RightLeg');

    return {
      root,
      spine,
      head,
      leftArm: leftArm.shoulder,
      rightArm: rightArm.shoulder,
      leftElbow: leftArm.elbow,
      rightElbow: rightArm.elbow,
      leftLeg: leftLeg.hip,
      rightLeg: rightLeg.hip,
      leftKnee: leftLeg.knee,
      rightKnee: rightLeg.knee,
      leftFoot: leftLeg.foot,
      rightFoot: rightLeg.foot,
    };
  }

  private createArm(
    spine: THREE.Group,
    side: -1 | 1,
    name: string,
  ): { shoulder: THREE.Group; elbow: THREE.Group } {
    const shoulder = new THREE.Group();
    shoulder.name = name;
    shoulder.position.set(side * 0.4, 0.72, 0);
    shoulder.rotation.z = side * -0.07;
    spine.add(shoulder);

    const upperArm = addMesh(shoulder, this.parts.upperArm, this.materials.hoodie, `${name}Sleeve`);
    upperArm.position.y = -0.22;

    const elbow = new THREE.Group();
    elbow.name = `${name}Elbow`;
    elbow.position.y = -0.42;
    shoulder.add(elbow);

    const forearm = addMesh(elbow, this.parts.lowerArm, this.materials.hoodieTrim, `${name}Cuff`);
    forearm.position.y = -0.19;
    const hand = addMesh(elbow, this.parts.hand, this.materials.skinLight, `${name}Hand`);
    hand.position.set(side * 0.018, -0.39, 0.02);
    hand.scale.set(0.88, 1.08, 0.9);
    return { shoulder, elbow };
  }

  private createLeg(
    hips: THREE.Group,
    side: -1 | 1,
    name: string,
  ): { hip: THREE.Group; knee: THREE.Group; foot: THREE.Group } {
    const hip = new THREE.Group();
    hip.name = name;
    hip.position.set(side * 0.19, -0.03, 0);
    hips.add(hip);

    const upperLeg = addMesh(hip, this.parts.upperLeg, this.materials.trousers, `${name}Upper`);
    upperLeg.position.y = -0.23;

    const knee = new THREE.Group();
    knee.name = `${name}Knee`;
    knee.position.y = -0.46;
    hip.add(knee);

    const lowerLeg = addMesh(knee, this.parts.lowerLeg, this.materials.trousers, `${name}Lower`);
    lowerLeg.position.y = -0.22;
    const trouserAccent = addMesh(knee, this.parts.lowerLeg, this.materials.trouserHighlight, `${name}Seam`);
    trouserAccent.position.set(side * -0.075, -0.22, 0.012);
    trouserAccent.scale.set(0.14, 0.72, 0.9);

    const foot = new THREE.Group();
    foot.name = `${name}Foot`;
    foot.position.y = -0.44;
    knee.add(foot);

    const sole = addMesh(foot, this.parts.shoeSole, this.materials.shoeAccent, `${name}Sole`);
    sole.position.set(0, -0.03, 0.1);
    const shoe = addMesh(foot, this.parts.shoeUpper, this.materials.shoe, `${name}Shoe`);
    shoe.position.set(0, 0.04, 0.09);
    const toe = addMesh(foot, this.parts.shoeToe, this.materials.shoe, `${name}Toe`);
    toe.position.set(0, 0.04, 0.27);
    toe.scale.set(1, 0.62, 1.12);

    for (let index = 0; index < 3; index += 1) {
      const lace = addMesh(foot, this.parts.shoeLace, this.materials.shoeDetail, `${name}Lace`);
      lace.position.set(0, 0.123, 0.01 + index * 0.075);
    }
    return { hip, knee, foot };
  }
}
