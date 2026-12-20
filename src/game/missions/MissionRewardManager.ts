import type { PlayerProgress } from '../systems/PlayerProgress';
import type { MissionRecord } from './Mission';

export class MissionRewardManager {
  constructor(private readonly playerProgress: PlayerProgress) {}

  claim(mission: MissionRecord): boolean {
    if (!mission.completed || mission.claimed) return false;
    const claimed = this.playerProgress.claimMissionReward(
      mission.id,
      mission.reward,
    );
    if (!claimed) return false;

    mission.claimed = true;
    mission.notified = true;
    return true;
  }
}
