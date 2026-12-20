import * as THREE from 'three';

export class CoinFactory {
  private readonly bodyGeometry = new THREE.CylinderGeometry(0.48, 0.48, 0.12, 32);
  private readonly outerRingGeometry = new THREE.TorusGeometry(0.61, 0.025, 8, 36);
  private readonly innerRingGeometry = new THREE.TorusGeometry(0.31, 0.018, 6, 28);
  private readonly bodyMaterial = new THREE.MeshStandardMaterial({
    color: '#ffc94a',
    metalness: 0.88,
    roughness: 0.22,
    emissive: '#86510a',
    emissiveIntensity: 0.16,
  });
  private readonly detailMaterial = new THREE.MeshStandardMaterial({
    color: '#fff0a6',
    metalness: 0.76,
    roughness: 0.28,
    emissive: '#aa741b',
    emissiveIntensity: 0.22,
  });
  private readonly haloMaterial = new THREE.MeshBasicMaterial({
    color: '#ffd967',
    transparent: true,
    opacity: 0.3,
    side: THREE.DoubleSide,
    depthWrite: false,
  });

  createVisual(): THREE.Group {
    const spinGroup = new THREE.Group();

    const body = new THREE.Mesh(this.bodyGeometry, this.bodyMaterial);
    body.rotation.x = Math.PI / 2;
    spinGroup.add(body);

    const outerRing = new THREE.Mesh(this.outerRingGeometry, this.detailMaterial);
    outerRing.position.z = 0.067;
    spinGroup.add(outerRing);

    const innerRing = new THREE.Mesh(this.innerRingGeometry, this.detailMaterial);
    innerRing.position.z = 0.068;
    spinGroup.add(innerRing);

    const halo = new THREE.Mesh(this.outerRingGeometry, this.haloMaterial);
    halo.scale.setScalar(1.12);
    halo.position.z = -0.035;
    spinGroup.add(halo);

    return spinGroup;
  }

  dispose(): void {
    this.bodyGeometry.dispose();
    this.outerRingGeometry.dispose();
    this.innerRingGeometry.dispose();
    this.bodyMaterial.dispose();
    this.detailMaterial.dispose();
    this.haloMaterial.dispose();
  }
}
