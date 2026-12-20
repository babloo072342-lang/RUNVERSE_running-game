import * as THREE from 'three';
import type { CharacterRig } from '../model/CharacterModel';
import { AnimationState } from './AnimationState';

export class JumpAnimation {
  static apply(rig: CharacterRig, state: AnimationState, weight: number): void {
    if (weight <= 0) return;

    const landing = state === AnimationState.LANDING;
    const falling = state === AnimationState.FALLING;
    const rootY = landing ? -0.12 : falling ? -0.015 : 0.06;
    const spineX = landing ? 0.16 : falling ? -0.02 : -0.1;
    const armX = landing ? -0.3 : falling ? -0.48 : -0.82;
    const legX = landing ? 0.2 : falling ? 0.25 : -0.18;
    const kneeX = landing ? 0.52 : falling ? 0.5 : 0.38;

    rig.root.position.y = THREE.MathUtils.lerp(rig.root.position.y, rootY, weight);
    rig.spine.rotation.x = THREE.MathUtils.lerp(rig.spine.rotation.x, spineX, weight);
    rig.spine.scale.y = THREE.MathUtils.lerp(rig.spine.scale.y, landing ? 0.9 : 1, weight);
    rig.head.rotation.x = THREE.MathUtils.lerp(rig.head.rotation.x, falling ? 0.04 : -0.03, weight);
    rig.leftArm.rotation.x = THREE.MathUtils.lerp(rig.leftArm.rotation.x, armX, weight);
    rig.rightArm.rotation.x = THREE.MathUtils.lerp(rig.rightArm.rotation.x, armX, weight);
    rig.leftElbow.rotation.x = THREE.MathUtils.lerp(rig.leftElbow.rotation.x, -0.34, weight);
    rig.rightElbow.rotation.x = THREE.MathUtils.lerp(rig.rightElbow.rotation.x, -0.34, weight);
    rig.leftLeg.rotation.x = THREE.MathUtils.lerp(rig.leftLeg.rotation.x, legX, weight);
    rig.rightLeg.rotation.x = THREE.MathUtils.lerp(rig.rightLeg.rotation.x, legX, weight);
    rig.leftKnee.rotation.x = THREE.MathUtils.lerp(rig.leftKnee.rotation.x, kneeX, weight);
    rig.rightKnee.rotation.x = THREE.MathUtils.lerp(rig.rightKnee.rotation.x, kneeX, weight);
    rig.leftFoot.rotation.x = THREE.MathUtils.lerp(rig.leftFoot.rotation.x, -0.16, weight);
    rig.rightFoot.rotation.x = THREE.MathUtils.lerp(rig.rightFoot.rotation.x, -0.16, weight);
  }
}
