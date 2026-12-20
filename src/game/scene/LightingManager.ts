import * as THREE from 'three';

export class LightingManager {
  constructor(scene: THREE.Scene) {
    const hemisphereLight = new THREE.HemisphereLight(0xc8eaff, 0x79866d, 1.65);
    scene.add(hemisphereLight);

    const keyLight = new THREE.DirectionalLight(0xffedcf, 2.4);
    keyLight.position.set(-12, 22, 10);
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.camera.left = -26;
    keyLight.shadow.camera.right = 26;
    keyLight.shadow.camera.top = 34;
    keyLight.shadow.camera.bottom = -8;
    keyLight.shadow.camera.near = 1;
    keyLight.shadow.camera.far = 90;
    keyLight.shadow.bias = -0.00025;
    keyLight.shadow.normalBias = 0.035;
    keyLight.shadow.radius = 3;
    scene.add(keyLight);

    const horizonLight = new THREE.DirectionalLight(0x9bd9eb, 0.75);
    horizonLight.position.set(9, 5, -12);
    scene.add(horizonLight);
  }
}
