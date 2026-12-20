import * as THREE from 'three';
import type { EnvironmentType } from './EnvironmentConfig';
import { CityEnvironment } from './city/CityEnvironment';

export class EnvironmentFactory {
  static create(scene: THREE.Scene, type: EnvironmentType): CityEnvironment {
    switch (type) {
      case 'modern-city':
        return new CityEnvironment(scene);
      default: {
        const unsupported: never = type;
        throw new Error(`RUNVERSE does not support the "${unsupported}" environment yet.`);
      }
    }
  }
}
