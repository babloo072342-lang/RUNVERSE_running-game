import * as THREE from 'three';
import type { PowerUpType } from './PowerUpConfig';

export class PowerUpFactory {
  private readonly magnetArcGeometry = new THREE.TorusGeometry(
    0.42,
    0.105,
    10,
    28,
    Math.PI,
  );
  private readonly magnetPoleGeometry = new THREE.CylinderGeometry(
    0.13,
    0.13,
    0.26,
    12,
  );
  private readonly crestGeometry = this.createCrestGeometry();
  private readonly lightningGeometry = this.createLightningGeometry();
  private readonly haloGeometry = new THREE.TorusGeometry(0.64, 0.022, 7, 40);
  private readonly shieldHaloGeometry = new THREE.TorusGeometry(0.55, 0.028, 8, 40);
  private readonly magnetMaterial = new THREE.MeshStandardMaterial({
    color: '#dce6ef',
    metalness: 0.88,
    roughness: 0.2,
    emissive: '#35495a',
    emissiveIntensity: 0.2,
  });
  private readonly magnetRedMaterial = new THREE.MeshStandardMaterial({
    color: '#ff4f5e',
    metalness: 0.58,
    roughness: 0.24,
    emissive: '#a31224',
    emissiveIntensity: 0.55,
  });
  private readonly magnetBlueMaterial = new THREE.MeshStandardMaterial({
    color: '#54c8ff',
    metalness: 0.62,
    roughness: 0.22,
    emissive: '#075ba0',
    emissiveIntensity: 0.62,
  });
  private readonly shieldMaterial = new THREE.MeshStandardMaterial({
    color: '#55d8ff',
    metalness: 0.5,
    roughness: 0.2,
    emissive: '#0879c4',
    emissiveIntensity: 0.62,
    transparent: true,
    opacity: 0.82,
  });
  private readonly shieldEdgeMaterial = new THREE.MeshBasicMaterial({
    color: '#a7f1ff',
    transparent: true,
    opacity: 0.8,
  });
  private readonly multiplierMaterial = new THREE.MeshStandardMaterial({
    color: '#ffdb69',
    metalness: 0.82,
    roughness: 0.18,
    emissive: '#b76a04',
    emissiveIntensity: 0.72,
  });
  private readonly magnetHaloMaterial = new THREE.MeshBasicMaterial({
    color: '#9feaff',
    transparent: true,
    opacity: 0.42,
  });
  private readonly multiplierHaloMaterial = new THREE.MeshBasicMaterial({
    color: '#ffe080',
    transparent: true,
    opacity: 0.5,
  });

  createVisual(type: PowerUpType): THREE.Group {
    const visual = new THREE.Group();
    visual.name = `PowerUpVisual:${type}`;

    if (type === 'coin-magnet') {
      const arc = new THREE.Mesh(this.magnetArcGeometry, this.magnetMaterial);
      arc.rotation.z = Math.PI;
      visual.add(arc);

      const redPole = new THREE.Mesh(this.magnetPoleGeometry, this.magnetRedMaterial);
      redPole.position.set(-0.42, -0.1, 0);
      visual.add(redPole);

      const bluePole = new THREE.Mesh(this.magnetPoleGeometry, this.magnetBlueMaterial);
      bluePole.position.set(0.42, -0.1, 0);
      visual.add(bluePole);

      const halo = new THREE.Mesh(this.haloGeometry, this.magnetHaloMaterial);
      halo.scale.setScalar(1.05);
      visual.add(halo);
      return visual;
    }

    if (type === 'shield') {
      const crest = new THREE.Mesh(this.crestGeometry, this.shieldMaterial);
      crest.position.z = 0.04;
      visual.add(crest);

      const edge = new THREE.Mesh(this.crestGeometry, this.shieldEdgeMaterial);
      edge.scale.setScalar(1.09);
      edge.position.z = -0.025;
      visual.add(edge);

      const ring = new THREE.Mesh(this.shieldHaloGeometry, this.magnetHaloMaterial);
      ring.rotation.x = Math.PI / 2;
      ring.scale.set(1, 0.78, 1);
      visual.add(ring);
      return visual;
    }

    const lightning = new THREE.Mesh(this.lightningGeometry, this.multiplierMaterial);
    lightning.position.z = 0.06;
    visual.add(lightning);

    const halo = new THREE.Mesh(this.haloGeometry, this.multiplierHaloMaterial);
    halo.scale.setScalar(1.04);
    visual.add(halo);
    return visual;
  }

  dispose(): void {
    this.magnetArcGeometry.dispose();
    this.magnetPoleGeometry.dispose();
    this.crestGeometry.dispose();
    this.lightningGeometry.dispose();
    this.haloGeometry.dispose();
    this.shieldHaloGeometry.dispose();
    this.magnetMaterial.dispose();
    this.magnetRedMaterial.dispose();
    this.magnetBlueMaterial.dispose();
    this.shieldMaterial.dispose();
    this.shieldEdgeMaterial.dispose();
    this.multiplierMaterial.dispose();
    this.magnetHaloMaterial.dispose();
    this.multiplierHaloMaterial.dispose();
  }

  private createCrestGeometry(): THREE.ExtrudeGeometry {
    const shape = new THREE.Shape();
    shape.moveTo(0, 0.64);
    shape.lineTo(0.5, 0.4);
    shape.lineTo(0.43, -0.22);
    shape.lineTo(0, -0.66);
    shape.lineTo(-0.43, -0.22);
    shape.lineTo(-0.5, 0.4);
    shape.closePath();
    const geometry = new THREE.ExtrudeGeometry(shape, {
      depth: 0.14,
      bevelEnabled: true,
      bevelSegments: 2,
      steps: 1,
      bevelSize: 0.035,
      bevelThickness: 0.035,
    });
    geometry.center();
    return geometry;
  }

  private createLightningGeometry(): THREE.ExtrudeGeometry {
    const shape = new THREE.Shape();
    shape.moveTo(0.08, 0.68);
    shape.lineTo(-0.4, -0.02);
    shape.lineTo(-0.06, -0.02);
    shape.lineTo(-0.22, -0.68);
    shape.lineTo(0.42, 0.12);
    shape.lineTo(0.08, 0.12);
    shape.closePath();
    const geometry = new THREE.ExtrudeGeometry(shape, {
      depth: 0.16,
      bevelEnabled: true,
      bevelSegments: 2,
      steps: 1,
      bevelSize: 0.03,
      bevelThickness: 0.03,
    });
    geometry.center();
    return geometry;
  }
}
