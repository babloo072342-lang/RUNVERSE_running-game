import type { CharacterRig } from '../model/CharacterModel';

export class RunAnimation {
  static apply(rig: CharacterRig, phase: number, weight: number): void {
    const stride = Math.sin(phase);
    const oppositeStride = -stride;
    const leftKneeFlex = Math.max(0, Math.sin(phase + Math.PI * 0.55));
    const rightKneeFlex = Math.max(0, Math.sin(phase - Math.PI * 0.45));

    rig.root.position.y += Math.max(0, Math.sin(phase * 2)) * 0.045 * weight;
    rig.spine.position.y += Math.max(0, Math.sin(phase * 2)) * 0.006 * weight;
    rig.spine.rotation.x += 0.055 * weight;
    rig.head.rotation.x -= 0.025 * weight;

    rig.leftLeg.rotation.x = stride * 0.66 * weight;
    rig.rightLeg.rotation.x = oppositeStride * 0.66 * weight;
    rig.leftKnee.rotation.x = leftKneeFlex * 0.82 * weight;
    rig.rightKnee.rotation.x = rightKneeFlex * 0.82 * weight;
    rig.leftFoot.rotation.x = -leftKneeFlex * 0.24 * weight;
    rig.rightFoot.rotation.x = -rightKneeFlex * 0.24 * weight;

    rig.leftArm.rotation.x -= stride * 0.52 * weight;
    rig.rightArm.rotation.x += stride * 0.52 * weight;
    rig.leftElbow.rotation.x = (-0.2 + Math.max(0, stride) * 0.28) * weight;
    rig.rightElbow.rotation.x = (-0.2 + Math.max(0, -stride) * 0.28) * weight;
  }
}
