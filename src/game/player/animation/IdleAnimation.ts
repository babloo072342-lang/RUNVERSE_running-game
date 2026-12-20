import type { CharacterRig } from '../model/CharacterModel';

export class IdleAnimation {
  static apply(rig: CharacterRig, elapsed: number, weight: number): void {
    const breath = Math.sin(elapsed * 1.65);
    rig.root.position.y = 0;
    rig.spine.position.y = 0.04 + (0.008 + breath * 0.009) * weight;
    rig.spine.scale.y = 1;
    rig.spine.rotation.x = 0.012 * weight;
    rig.head.rotation.x = Math.sin(elapsed * 1.1) * 0.018 * weight;
    rig.head.rotation.y = Math.sin(elapsed * 0.62) * 0.045 * weight;
    rig.leftArm.rotation.x = Math.sin(elapsed * 0.9) * 0.018 * weight;
    rig.rightArm.rotation.x = -Math.sin(elapsed * 0.9) * 0.018 * weight;
    rig.leftElbow.rotation.x = 0;
    rig.rightElbow.rotation.x = 0;
    rig.leftLeg.rotation.x = 0;
    rig.rightLeg.rotation.x = 0;
    rig.leftKnee.rotation.x = 0;
    rig.rightKnee.rotation.x = 0;
    rig.leftFoot.rotation.x = 0;
    rig.rightFoot.rotation.x = 0;
  }
}
