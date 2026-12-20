import * as THREE from 'three';
import type { CharacterRig } from '../model/CharacterModel';

export class SlideAnimation {
  static apply(rig: CharacterRig, weight: number): void {
    if (weight <= 0) return;

    rig.root.position.y = THREE.MathUtils.lerp(rig.root.position.y, -0.22, weight);
    rig.spine.position.y = THREE.MathUtils.lerp(rig.spine.position.y, -0.45, weight);
    rig.spine.rotation.x = THREE.MathUtils.lerp(rig.spine.rotation.x, 0.22, weight);
    rig.spine.scale.y = THREE.MathUtils.lerp(rig.spine.scale.y, 0.9, weight);
    rig.head.rotation.x = THREE.MathUtils.lerp(rig.head.rotation.x, -0.08, weight);
    rig.leftArm.rotation.x = THREE.MathUtils.lerp(rig.leftArm.rotation.x, 0.52, weight);
    rig.rightArm.rotation.x = THREE.MathUtils.lerp(rig.rightArm.rotation.x, 0.52, weight);
    rig.leftElbow.rotation.x = THREE.MathUtils.lerp(rig.leftElbow.rotation.x, -0.15, weight);
    rig.rightElbow.rotation.x = THREE.MathUtils.lerp(rig.rightElbow.rotation.x, -0.15, weight);
    rig.leftLeg.rotation.x = THREE.MathUtils.lerp(rig.leftLeg.rotation.x, -0.22, weight);
    rig.rightLeg.rotation.x = THREE.MathUtils.lerp(rig.rightLeg.rotation.x, -0.22, weight);
    rig.leftKnee.rotation.x = THREE.MathUtils.lerp(rig.leftKnee.rotation.x, 1.08, weight);
    rig.rightKnee.rotation.x = THREE.MathUtils.lerp(rig.rightKnee.rotation.x, 1.08, weight);
    rig.leftFoot.rotation.x = THREE.MathUtils.lerp(rig.leftFoot.rotation.x, -0.38, weight);
    rig.rightFoot.rotation.x = THREE.MathUtils.lerp(rig.rightFoot.rotation.x, -0.38, weight);
  }
}
