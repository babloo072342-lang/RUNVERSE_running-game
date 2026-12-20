import type { PlayerProfile } from '../player/PlayerProfile';
import type {
  MissionEvent,
  MissionRecord,
} from './Mission';

export interface MissionUpdate {
  readonly changedIds: readonly string[];
  readonly completedIds: readonly string[];
  readonly displayChanged: boolean;
}

export class MissionTracker {
  update(
    event: MissionEvent,
    missions: readonly MissionRecord[],
    profile: PlayerProfile,
  ): MissionUpdate {
    if (
      (event.type === 'distance-updated' &&
        (!Number.isFinite(event.meters) || event.meters < 0)) ||
      ((event.type === 'coin-collected' || event.type === 'powerup-collected') &&
        (!Number.isSafeInteger(event.amount) || event.amount <= 0)) ||
      (event.type === 'run-completed' &&
        (!Number.isSafeInteger(event.score) || event.score < 0))
    ) {
      throw new RangeError('Mission events must contain valid non-negative progress.');
    }

    const changedIds = new Set<string>();
    const completedIds: string[] = [];
    let displayChanged = false;

    const updateProgress = (
      mission: MissionRecord,
      nextProgress: number,
    ): void => {
      const previousProgress = mission.progress;
      const progress = Math.min(mission.target, Math.max(0, nextProgress));
      if (progress <= previousProgress) return;

      const wasComplete = mission.completed;
      mission.progress = progress;
      mission.completed = progress >= mission.target;
      changedIds.add(mission.id);
      displayChanged ||= Math.floor(progress) !== Math.floor(previousProgress);

      if (!wasComplete && mission.completed) {
        mission.notified = false;
        mission.completedThisRun = true;
        completedIds.push(mission.id);
        displayChanged = true;
      }
    };

    for (const mission of missions) {
      if (mission.completed) continue;

      if (event.type === 'distance-updated' && mission.objective === 'distance-travelled') {
        updateProgress(mission, mission.progress + event.meters);
      } else if (event.type === 'coin-collected' && mission.objective === 'coins-collected') {
        updateProgress(mission, mission.progress + event.amount);
      } else if (
        event.type === 'powerup-collected' &&
        mission.objective === 'powerups-collected'
      ) {
        updateProgress(mission, mission.progress + event.amount);
      } else if (
        event.type === 'run-completed' &&
        mission.objective === 'runs-completed'
      ) {
        updateProgress(mission, mission.progress + 1);
      } else if (
        event.type === 'run-completed' &&
        mission.objective === 'single-run-score'
      ) {
        updateProgress(mission, Math.max(mission.progress, event.score));
      } else if (event.type === 'run-completed' && mission.category === 'achievement') {
        const achievementProgress = this.getAchievementProgress(
          mission.objective,
          profile,
        );
        if (achievementProgress !== undefined) {
          updateProgress(mission, achievementProgress);
        }
      }
    }

    return {
      changedIds: [...changedIds],
      completedIds,
      displayChanged,
    };
  }

  private getAchievementProgress(
    objective: MissionRecord['objective'],
    profile: PlayerProfile,
  ): number | undefined {
    switch (objective) {
      case 'lifetime-coins':
        return profile.totalCoins;
      case 'lifetime-distance':
        return profile.lifetimeDistanceMeters;
      case 'lifetime-powerups':
        return profile.lifetimePowerUps;
      case 'lifetime-runs':
        return profile.totalRuns;
      case 'best-score':
        return profile.bestScore;
      default:
        return undefined;
    }
  }

}
