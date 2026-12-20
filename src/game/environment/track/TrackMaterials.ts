import * as THREE from 'three';
import { TRACK_CONFIG } from './TrackConfig';

function createAsphaltTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const context = canvas.getContext('2d');
  if (!context) throw new Error('RUNVERSE could not create the road surface texture.');

  const image = context.createImageData(canvas.width, canvas.height);
  for (let index = 0; index < image.data.length; index += 4) {
    const value = 66 + Math.floor(Math.random() * 28);
    image.data[index] = value;
    image.data[index + 1] = value + 3;
    image.data[index + 2] = value + 7;
    image.data[index + 3] = 255;
  }
  context.putImageData(image, 0, 0);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(2, 12);
  texture.anisotropy = 4;
  return texture;
}

export class TrackMaterials {
  readonly roadGeometry = new THREE.PlaneGeometry(TRACK_CONFIG.trackWidth, TRACK_CONFIG.segmentLength);
  readonly groundGeometry = new THREE.PlaneGeometry(240, TRACK_CONFIG.segmentLength);
  readonly sidewalkGeometry = new THREE.BoxGeometry(
    TRACK_CONFIG.sidewalkWidth,
    0.3,
    TRACK_CONFIG.segmentLength,
  );
  readonly curbGeometry = new THREE.BoxGeometry(0.18, 0.26, TRACK_CONFIG.segmentLength);
  readonly dashGeometry = new THREE.BoxGeometry(0.055, 0.025, 2.15);
  readonly seamGeometry = new THREE.BoxGeometry(1.72, 0.012, 0.035);
  readonly edgeGeometry = new THREE.BoxGeometry(0.09, 0.025, TRACK_CONFIG.segmentLength);

  readonly road = new THREE.MeshStandardMaterial({
    color: '#b8c5c7',
    map: createAsphaltTexture(),
    roughness: 0.94,
    metalness: 0.015,
  });
  readonly ground = new THREE.MeshStandardMaterial({ color: '#91bca5', roughness: 1 });
  readonly sidewalk = new THREE.MeshStandardMaterial({ color: '#c4c6b8', roughness: 0.94 });
  readonly curb = new THREE.MeshStandardMaterial({ color: '#e5d7b8', roughness: 0.82 });
  readonly laneMarking = new THREE.MeshStandardMaterial({
    color: '#f5e8c9',
    roughness: 0.78,
    emissive: '#d8c99e',
    emissiveIntensity: 0.08,
  });
  readonly sidewalkSeam = new THREE.MeshStandardMaterial({ color: '#9eaa9f', roughness: 1 });
  readonly roadEdge = new THREE.MeshStandardMaterial({
    color: '#e7aa55',
    roughness: 0.72,
    metalness: 0.12,
  });

  dispose(): void {
    this.roadGeometry.dispose();
    this.groundGeometry.dispose();
    this.sidewalkGeometry.dispose();
    this.curbGeometry.dispose();
    this.dashGeometry.dispose();
    this.seamGeometry.dispose();
    this.edgeGeometry.dispose();
    this.road.map?.dispose();
    this.road.dispose();
    this.ground.dispose();
    this.sidewalk.dispose();
    this.curb.dispose();
    this.laneMarking.dispose();
    this.sidewalkSeam.dispose();
    this.roadEdge.dispose();
  }
}
