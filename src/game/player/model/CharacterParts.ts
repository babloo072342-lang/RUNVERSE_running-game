import * as THREE from 'three';

export class CharacterParts {
  readonly torso = new THREE.CapsuleGeometry(0.39, 0.48, 5, 12);
  readonly upperArm = new THREE.CapsuleGeometry(0.145, 0.17, 4, 10);
  readonly lowerArm = new THREE.CapsuleGeometry(0.12, 0.2, 4, 10);
  readonly upperLeg = new THREE.CapsuleGeometry(0.145, 0.17, 4, 10);
  readonly lowerLeg = new THREE.CapsuleGeometry(0.125, 0.19, 4, 10);
  readonly neck = new THREE.CapsuleGeometry(0.13, 0.12, 3, 9);
  readonly head = new THREE.SphereGeometry(0.32, 18, 14);
  readonly ear = new THREE.SphereGeometry(0.085, 10, 8);
  readonly eye = new THREE.SphereGeometry(0.065, 10, 8);
  readonly pupil = new THREE.SphereGeometry(0.033, 8, 6);
  readonly nose = new THREE.SphereGeometry(0.062, 10, 8);
  readonly hand = new THREE.SphereGeometry(0.13, 10, 8);
  readonly hood = new THREE.SphereGeometry(0.34, 14, 11);
  readonly hairCap = new THREE.SphereGeometry(0.335, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.57);
  readonly hairBack = new THREE.SphereGeometry(0.31, 16, 12);
  readonly hairFringe = new THREE.SphereGeometry(0.23, 12, 9);
  readonly shoeToe = new THREE.SphereGeometry(0.18, 12, 9);
  readonly waist = new THREE.BoxGeometry(0.67, 0.29, 0.43);
  readonly hoodiePocket = new THREE.BoxGeometry(0.38, 0.23, 0.055);
  readonly pocketSeam = new THREE.BoxGeometry(0.3, 0.018, 0.012);
  readonly shoeSole = new THREE.BoxGeometry(0.39, 0.09, 0.61);
  readonly shoeUpper = new THREE.BoxGeometry(0.34, 0.15, 0.47);
  readonly shoeLace = new THREE.BoxGeometry(0.18, 0.018, 0.027);
  readonly hoodieCord = new THREE.CylinderGeometry(0.012, 0.012, 0.25, 6);
  readonly hoodieEyelet = new THREE.TorusGeometry(0.027, 0.009, 5, 10);
  readonly hoodOpening = new THREE.TorusGeometry(0.23, 0.036, 7, 18);
  readonly smile = this.createSmile();

  dispose(): void {
    for (const part of Object.values(this)) {
      if (part instanceof THREE.BufferGeometry) part.dispose();
    }
  }

  private createSmile(): THREE.TubeGeometry {
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.085, 0.055, 0.303),
      new THREE.Vector3(0, 0.026, 0.318),
      new THREE.Vector3(0.085, 0.055, 0.303),
    ]);
    return new THREE.TubeGeometry(curve, 8, 0.012, 5, false);
  }
}
