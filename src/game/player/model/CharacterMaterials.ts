import * as THREE from 'three';

export class CharacterMaterials {
  readonly hoodie = new THREE.MeshStandardMaterial({
    color: '#cf3846',
    roughness: 0.86,
  });
  readonly hoodieTrim = new THREE.MeshStandardMaterial({
    color: '#ef6264',
    roughness: 0.78,
  });
  readonly hoodieShadow = new THREE.MeshStandardMaterial({
    color: '#a82e3c',
    roughness: 0.92,
  });
  readonly trousers = new THREE.MeshStandardMaterial({
    color: '#26384b',
    roughness: 0.9,
  });
  readonly trouserHighlight = new THREE.MeshStandardMaterial({
    color: '#344c60',
    roughness: 0.88,
  });
  readonly skin = new THREE.MeshStandardMaterial({
    color: '#e8a77f',
    roughness: 0.83,
  });
  readonly skinLight = new THREE.MeshStandardMaterial({
    color: '#f1b58c',
    roughness: 0.79,
  });
  readonly hair = new THREE.MeshStandardMaterial({
    color: '#382b32',
    roughness: 0.94,
  });
  readonly hairHighlight = new THREE.MeshStandardMaterial({
    color: '#59404a',
    roughness: 0.9,
  });
  readonly eyeWhite = new THREE.MeshStandardMaterial({
    color: '#fff7eb',
    roughness: 0.42,
  });
  readonly eye = new THREE.MeshStandardMaterial({
    color: '#273642',
    roughness: 0.38,
  });
  readonly mouth = new THREE.MeshStandardMaterial({
    color: '#78434a',
    roughness: 0.72,
  });
  readonly shoe = new THREE.MeshStandardMaterial({
    color: '#f3eee2',
    roughness: 0.66,
  });
  readonly shoeAccent = new THREE.MeshStandardMaterial({
    color: '#e8b94f',
    roughness: 0.7,
  });
  readonly shoeDetail = new THREE.MeshStandardMaterial({
    color: '#6e9a9a',
    roughness: 0.76,
  });

  dispose(): void {
    for (const material of Object.values(this)) material.dispose();
  }
}
