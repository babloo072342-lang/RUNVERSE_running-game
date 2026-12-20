import * as THREE from 'three';

export const GAME_CAMERA_CONFIG = {
  fieldOfView: 46,
  minimumHorizontalFieldOfView: 44,
  maximumVerticalFieldOfView: 82,
  nearPlane: 0.1,
  farPlane: 420,
  position: new THREE.Vector3(0, 5.4, 13),
  lookAt: new THREE.Vector3(0, 1.65, -12),
} as const;

export class GameCamera {
  readonly camera: THREE.PerspectiveCamera;
  private followTarget: THREE.Object3D | undefined;
  private readonly followTargetPosition = new THREE.Vector3();
  private readonly desiredPosition = new THREE.Vector3();
  private readonly desiredLookAt = new THREE.Vector3();

  constructor() {
    this.camera = new THREE.PerspectiveCamera(
      GAME_CAMERA_CONFIG.fieldOfView,
      1,
      GAME_CAMERA_CONFIG.nearPlane,
      GAME_CAMERA_CONFIG.farPlane,
    );
    this.camera.position.copy(GAME_CAMERA_CONFIG.position);
    this.camera.lookAt(GAME_CAMERA_CONFIG.lookAt);
  }

  resize(aspectRatio: number): void {
    this.camera.aspect = aspectRatio;
    const portraitFov =
      THREE.MathUtils.radToDeg(
        2 *
          Math.atan(
            Math.tan(THREE.MathUtils.degToRad(GAME_CAMERA_CONFIG.minimumHorizontalFieldOfView / 2)) /
              aspectRatio,
          ),
      );
    this.camera.fov = THREE.MathUtils.clamp(
      aspectRatio < 1 ? portraitFov : GAME_CAMERA_CONFIG.fieldOfView,
      GAME_CAMERA_CONFIG.fieldOfView,
      GAME_CAMERA_CONFIG.maximumVerticalFieldOfView,
    );
    this.camera.updateProjectionMatrix();
  }

  setFollowTarget(target: THREE.Object3D | undefined): void {
    this.followTarget = target;
  }

  update(deltaSeconds: number): void {
    if (!this.followTarget || deltaSeconds <= 0) return;

    this.followTarget.getWorldPosition(this.followTargetPosition);
    this.desiredPosition.copy(this.followTargetPosition).add(GAME_CAMERA_CONFIG.position);
    this.desiredLookAt.copy(this.followTargetPosition).add(GAME_CAMERA_CONFIG.lookAt);
    this.camera.position.lerp(this.desiredPosition, 1 - Math.exp(-7 * deltaSeconds));
    this.camera.lookAt(this.desiredLookAt);
  }
}
