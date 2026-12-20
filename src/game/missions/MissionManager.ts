import type { PlayerProfile } from '../player/PlayerProfile';
import type { PlayerProgress } from '../systems/PlayerProgress';
import type {
  MissionEvent,
  MissionDefinition,
  MissionProgressState,
  MissionRecord,
  MissionSnapshot,
} from './Mission';
import { DailyChallengeManager } from './DailyChallengeManager';
import { MissionEventBus } from './MissionEventBus';
import { MissionRewardManager } from './MissionRewardManager';
import { MissionStorage, type MissionSaveData } from './MissionStorage';
import { MissionTracker } from './MissionTracker';

export interface MissionManagerCallbacks {
  readonly onSnapshotChange?: (snapshot: MissionSnapshot) => void;
  readonly onProfileChange?: (profile: PlayerProfile) => void;
}

const DISTANCE_SAVE_INTERVAL_METERS = 25;
const COIN_SAVE_INTERVAL = 5;

export class MissionManager {
  private readonly challengeManager = new DailyChallengeManager();
  private readonly tracker = new MissionTracker();
  private readonly rewardManager: MissionRewardManager;
  private readonly unsubscribe: () => void;
  private dailyCycleId: string;
  private weeklyCycleId: string;
  private dailyMissions: MissionRecord[];
  private weeklyMissions: MissionRecord[];
  private achievements: MissionRecord[];
  private readonly changedThisRun = new Set<string>();
  private runActive = false;
  private distanceSinceSave = 0;
  private coinsSinceSave = 0;

  constructor(
    private readonly playerProgress: PlayerProgress,
    private readonly eventBus: MissionEventBus,
    private readonly storage: MissionStorage,
    private readonly callbacks: MissionManagerCallbacks = {},
    private readonly now: () => Date = () => new Date(),
  ) {
    this.rewardManager = new MissionRewardManager(playerProgress);
    const saved = storage.load();
    const date = this.now();
    this.dailyCycleId = this.challengeManager.dailyCycleId(date);
    this.weeklyCycleId = this.challengeManager.weeklyCycleId(date);
    this.dailyMissions = this.createRecords(
      this.challengeManager.createDailyMissions(this.dailyCycleId),
      saved?.daily.cycleId === this.dailyCycleId ? saved.daily.entries : [],
    );
    this.weeklyMissions = this.createRecords(
      this.challengeManager.createWeeklyMissions(this.weeklyCycleId),
      saved?.weekly.cycleId === this.weeklyCycleId ? saved.weekly.entries : [],
    );
    this.achievements = this.createRecords(
      this.challengeManager.createAchievements(),
      saved?.achievements ?? [],
    );

    this.tracker.update(
      {
        type: 'run-completed',
        score: 0,
        profile: this.playerProgress.profile,
      },
      this.achievements,
      this.playerProgress.profile,
    );
    for (const achievement of this.achievements) {
      achievement.completedThisRun = false;
      if (this.playerProgress.profile.claimedMissionRewards.includes(achievement.id)) {
        achievement.claimed = true;
      }
    }

    this.unsubscribe = this.eventBus.subscribe(this.handleEvent);
    this.persist();
  }

  get snapshot(): MissionSnapshot {
    this.refreshCycles();
    const now = this.now();
    const allMissions = this.allMissions();
    const byId = new Map(allMissions.map((mission) => [mission.id, mission]));
    const runProgress = [...this.changedThisRun]
      .map((id) => byId.get(id))
      .filter((mission): mission is MissionRecord => mission !== undefined)
      .sort((left, right) => {
        if (left.completed !== right.completed) return left.completed ? -1 : 1;
        const categoryOrder = { daily: 0, weekly: 1, achievement: 2 } as const;
        return categoryOrder[left.category] - categoryOrder[right.category];
      })
      .slice(0, 8)
      .map((mission) => ({ ...mission }));

    return {
      dailyCycleId: this.dailyCycleId,
      weeklyCycleId: this.weeklyCycleId,
      daily: this.dailyMissions.map((mission) => ({ ...mission })),
      weekly: this.weeklyMissions.map((mission) => ({ ...mission })),
      achievements: this.achievements.map((mission) => ({ ...mission })),
      notifications: allMissions
        .filter((mission) => mission.completed && !mission.claimed && !mission.notified)
        .map((mission) => ({ ...mission })),
      runProgress,
      dailyResetSeconds: this.challengeManager.secondsUntilDailyReset(now),
      weeklyResetSeconds: this.challengeManager.secondsUntilWeeklyReset(now),
    };
  }

  beginRun(): void {
    this.refreshCycles();
    this.changedThisRun.clear();
    this.runActive = true;
    for (const mission of this.allMissions()) mission.completedThisRun = false;
  }

  claimReward(missionId: string): boolean {
    this.refreshCycles();
    const mission = this.allMissions().find((entry) => entry.id === missionId);
    if (!mission || !this.rewardManager.claim(mission)) return false;

    this.callbacks.onProfileChange?.(this.playerProgress.profile);
    this.persist();
    this.publishSnapshot();
    return true;
  }

  markNotificationsSeen(missionIds: readonly string[]): void {
    const ids = new Set(missionIds);
    let changed = false;
    for (const mission of this.allMissions()) {
      if (
        ids.has(mission.id) &&
        mission.completed &&
        !mission.claimed &&
        !mission.notified
      ) {
        mission.notified = true;
        changed = true;
      }
    }
    if (!changed) return;
    this.persist();
    this.publishSnapshot();
  }

  flush(): void {
    this.persist();
  }

  dispose(): void {
    this.unsubscribe();
    this.persist();
  }

  private readonly handleEvent = (event: MissionEvent): void => {
    this.refreshCycles();
    const update = this.tracker.update(
      event,
      this.allMissions(),
      this.playerProgress.profile,
    );
    if (this.runActive) {
      for (const missionId of update.changedIds) this.changedThisRun.add(missionId);
    }

    if (event.type === 'distance-updated') {
      this.distanceSinceSave += event.meters;
    } else if (event.type === 'coin-collected') {
      this.coinsSinceSave += event.amount;
    }

    const shouldPersist =
      update.completedIds.length > 0 ||
      event.type === 'run-completed' ||
      event.type === 'powerup-collected' ||
      this.distanceSinceSave >= DISTANCE_SAVE_INTERVAL_METERS ||
      this.coinsSinceSave >= COIN_SAVE_INTERVAL;
    if (shouldPersist) {
      this.persist();
      this.distanceSinceSave = 0;
      this.coinsSinceSave = 0;
    }

    if (event.type === 'run-completed') this.runActive = false;
    if (
      update.completedIds.length > 0 ||
      (event.type !== 'distance-updated' && update.displayChanged)
    ) {
      this.publishSnapshot();
    }
  };

  private refreshCycles(): void {
    const date = this.now();
    const nextDailyCycleId = this.challengeManager.dailyCycleId(date);
    const nextWeeklyCycleId = this.challengeManager.weeklyCycleId(date);
    if (
      nextDailyCycleId === this.dailyCycleId &&
      nextWeeklyCycleId === this.weeklyCycleId
    ) {
      return;
    }

    const dailyChanged = nextDailyCycleId !== this.dailyCycleId;
    const weeklyChanged = nextWeeklyCycleId !== this.weeklyCycleId;
    if (dailyChanged) {
      this.dailyCycleId = nextDailyCycleId;
      this.dailyMissions = this.createRecords(
        this.challengeManager.createDailyMissions(this.dailyCycleId),
        [],
      );
    }
    if (weeklyChanged) {
      this.weeklyCycleId = nextWeeklyCycleId;
      this.weeklyMissions = this.createRecords(
        this.challengeManager.createWeeklyMissions(this.weeklyCycleId),
        [],
      );
    }

    this.changedThisRun.clear();
    this.persist();
  }

  private createRecords(
    definitions: readonly MissionDefinition[],
    savedEntries: readonly MissionProgressState[],
  ): MissionRecord[] {
    const savedById = new Map(savedEntries.map((entry) => [entry.id, entry]));
    const claimedRewards = new Set(
      this.playerProgress.profile.claimedMissionRewards,
    );
    return definitions.map((definition) => {
      const saved = savedById.get(definition.id);
      const claimed =
        saved?.claimed === true || claimedRewards.has(definition.id);
      const progress = Math.min(
        definition.target,
        Math.max(saved?.progress ?? 0, claimed ? definition.target : 0),
      );
      return {
        ...definition,
        progress,
        completed: progress >= definition.target,
        claimed,
        notified: saved?.notified ?? false,
        completedThisRun: false,
      };
    });
  }

  private allMissions(): MissionRecord[] {
    return [
      ...this.dailyMissions,
      ...this.weeklyMissions,
      ...this.achievements,
    ];
  }

  private persist(): void {
    const data: MissionSaveData = {
      version: 1,
      daily: {
        cycleId: this.dailyCycleId,
        entries: this.dailyMissions.map((mission) => this.toProgressState(mission)),
      },
      weekly: {
        cycleId: this.weeklyCycleId,
        entries: this.weeklyMissions.map((mission) => this.toProgressState(mission)),
      },
      achievements: this.achievements.map((mission) => this.toProgressState(mission)),
    };
    this.storage.save(data);
  }

  private toProgressState(mission: MissionRecord): MissionProgressState {
    return {
      id: mission.id,
      progress: mission.progress,
      completed: mission.completed,
      claimed: mission.claimed,
      notified: mission.notified,
    };
  }

  private publishSnapshot(): void {
    this.callbacks.onSnapshotChange?.(this.snapshot);
  }
}
