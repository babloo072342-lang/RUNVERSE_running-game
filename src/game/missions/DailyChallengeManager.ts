import {
  ACHIEVEMENT_DEFINITIONS,
  DAILY_MISSION_TEMPLATES,
  WEEKLY_MISSION_TEMPLATES,
} from './MissionConfig';
import type { MissionDefinition } from './Mission';

const DAILY_MISSION_COUNT = 3;

export class DailyChallengeManager {
  dailyCycleId(date: Date): string {
    return this.localDateId(date);
  }

  weeklyCycleId(date: Date): string {
    const weekdayOffset = (date.getDay() + 6) % 7;
    const monday = new Date(
      date.getFullYear(),
      date.getMonth(),
      date.getDate() - weekdayOffset,
    );
    return this.localDateId(monday);
  }

  createDailyMissions(cycleId: string): readonly MissionDefinition[] {
    const shuffled = this.shuffle(DAILY_MISSION_TEMPLATES, this.hash(cycleId));
    return shuffled.slice(0, DAILY_MISSION_COUNT).map((definition) => ({
      ...definition,
      id: `daily:${cycleId}:${definition.id}`,
    }));
  }

  createWeeklyMissions(cycleId: string): readonly MissionDefinition[] {
    return WEEKLY_MISSION_TEMPLATES.map((definition) => ({
      ...definition,
      id: `weekly:${cycleId}:${definition.id}`,
    }));
  }

  createAchievements(): readonly MissionDefinition[] {
    return ACHIEVEMENT_DEFINITIONS.map((definition) => ({
      ...definition,
      id: `achievement:${definition.id}`,
    }));
  }

  secondsUntilDailyReset(date: Date): number {
    const nextDay = new Date(
      date.getFullYear(),
      date.getMonth(),
      date.getDate() + 1,
    );
    return Math.max(0, Math.ceil((nextDay.getTime() - date.getTime()) / 1000));
  }

  secondsUntilWeeklyReset(date: Date): number {
    const weekdayOffset = (date.getDay() + 6) % 7;
    const daysUntilMonday = 7 - weekdayOffset;
    const nextMonday = new Date(
      date.getFullYear(),
      date.getMonth(),
      date.getDate() + daysUntilMonday,
    );
    return Math.max(0, Math.ceil((nextMonday.getTime() - date.getTime()) / 1000));
  }

  private localDateId(date: Date): string {
    const year = String(date.getFullYear()).padStart(4, '0');
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  }

  private hash(value: string): number {
    let result = 2166136261;
    for (let index = 0; index < value.length; index += 1) {
      result = Math.imul(result ^ value.charCodeAt(index), 16777619);
    }
    return result >>> 0;
  }

  private shuffle<T>(values: readonly T[], seed: number): T[] {
    const result = [...values];
    let state = seed || 1;
    for (let index = result.length - 1; index > 0; index -= 1) {
      state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
      const swapIndex = state % (index + 1);
      [result[index], result[swapIndex]] = [result[swapIndex], result[index]];
    }
    return result;
  }
}
