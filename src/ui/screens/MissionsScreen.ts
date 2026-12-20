import type {
  MissionRecord,
  MissionSnapshot,
} from '../../game/missions/Mission';
import { icon } from '../icons';

export type MissionTab = 'daily' | 'weekly' | 'achievements';

const numberFormat = new Intl.NumberFormat();

export class MissionsScreen {
  render(snapshot: MissionSnapshot, activeTab: MissionTab): string {
    const missions = snapshot[activeTab];
    const isAchievementTab = activeTab === 'achievements';
    const resetText = isAchievementTab
      ? 'PERMANENT PROGRESS'
      : `RESETS IN ${this.formatCountdown(
          activeTab === 'daily'
            ? snapshot.dailyResetSeconds
            : snapshot.weeklyResetSeconds,
        )}`;
    const completeCount = missions.filter((mission) => mission.completed).length;
    const title =
      activeTab === 'daily'
        ? "Today's missions"
        : activeTab === 'weekly'
          ? 'Weekly missions'
          : 'Achievements';
    const intro =
      activeTab === 'daily'
        ? 'A fresh set of goals, ready when you are.'
        : activeTab === 'weekly'
          ? 'Build momentum across the whole week.'
          : 'Milestones that stay yours, run after run.';

    return `
      <section class="screen-view feature-view missions-view" aria-labelledby="screen-title">
        <div class="screen-kicker">${icon('missions')} RUNVERSE OBJECTIVES</div>
        <h1 class="screen-title" id="screen-title" tabindex="-1">${title}</h1>
        <p class="screen-intro">${intro}</p>

        <div class="mission-summary-strip">
          <span>${icon('check')} ${completeCount} / ${missions.length} COMPLETE</span>
          <span>${resetText}</span>
        </div>
        <div class="mission-tabs" role="tablist" aria-label="Mission categories">
          ${this.renderTab('daily', activeTab, 'DAILY')}
          ${this.renderTab('weekly', activeTab, 'WEEKLY')}
          ${this.renderTab('achievements', activeTab, 'ACHIEVEMENTS')}
        </div>
        <div class="mission-list">
          ${missions.map((mission) => this.renderMissionCard(mission)).join('')}
        </div>
        <button class="quiet-button back-button" type="button" data-action="home">${icon('back')} BACK TO HOME</button>
      </section>`;
  }

  renderHomeSummary(snapshot: MissionSnapshot): string {
    const mission =
      snapshot.daily.find((entry) => !entry.claimed) ?? snapshot.daily[0];
    if (!mission) return '';

    const progress = this.progressPercent(mission);
    const missionStatus = mission.claimed
      ? 'Daily reward claimed'
      : mission.completed
        ? 'Objective complete'
        : 'Your next city challenge';
    return `
      <section class="home-mission-preview" aria-label="Daily mission preview">
        <div class="home-mission-heading">
          <span><strong>DAILY MISSION</strong><small>${missionStatus}</small></span>
          <button type="button" data-action="missions" aria-label="View missions">VIEW MISSIONS ${icon('arrow')}</button>
        </div>
        <div class="home-mission-detail">
          <span class="home-mission-icon">${icon(mission.icon)}</span>
          <div class="home-mission-copy">
            <strong>${mission.title}</strong>
            <small>${this.formatProgress(mission)}</small>
            <div class="home-mission-progress" role="progressbar"
              aria-label="${mission.title} progress" aria-valuemin="0"
              aria-valuemax="${mission.target}" aria-valuenow="${Math.floor(mission.progress)}">
              <span style="width:${progress}%"></span>
            </div>
          </div>
          <span class="home-mission-reward">${icon('coin')} ${numberFormat.format(mission.reward)}</span>
        </div>
      </section>`;
  }

  private renderTab(tab: MissionTab, activeTab: MissionTab, label: string): string {
    const selected = tab === activeTab;
    return `
      <button class="mission-tab${selected ? ' is-active' : ''}" type="button"
        role="tab" aria-selected="${selected}" data-mission-tab="${tab}">
        ${label}
      </button>`;
  }

  private renderMissionCard(mission: MissionRecord): string {
    const status = mission.claimed
      ? 'REWARD CLAIMED'
      : mission.completed
        ? 'REWARD READY'
        : `${this.progressPercent(mission)}% COMPLETE`;
    const rewardAction = mission.completed && !mission.claimed
      ? `<button class="mission-claim-button" type="button" data-claim-mission="${mission.id}">CLAIM ${icon('coin')} ${mission.reward}</button>`
      : `<span class="mission-card-status${mission.claimed ? ' is-claimed' : mission.completed ? ' is-ready' : ''}">${mission.claimed ? icon('check') : ''}${status}</span>`;
    return `
      <article class="mission-card glass-card${mission.completed ? ' is-complete' : ''}${mission.claimed ? ' is-claimed' : ''}">
        <span class="mission-card-icon">${icon(mission.icon)}</span>
        <div class="mission-card-copy">
          <span class="feature-overline">${mission.category.toUpperCase()} OBJECTIVE</span>
          <h2>${mission.title}</h2>
          <p>${mission.description}</p>
          <div class="mission-progress-track" role="progressbar"
            aria-label="${mission.title} progress" aria-valuemin="0"
            aria-valuemax="${mission.target}" aria-valuenow="${Math.floor(mission.progress)}">
            <span style="width:${this.progressPercent(mission)}%"></span>
          </div>
          <div class="mission-card-meta"><span>${this.formatProgress(mission)}</span><span>${status}</span></div>
        </div>
        <div class="mission-card-reward">${rewardAction}</div>
      </article>`;
  }

  private progressPercent(mission: MissionRecord): number {
    return Math.min(100, Math.floor((mission.progress / mission.target) * 100));
  }

  private formatProgress(mission: MissionRecord): string {
    const unit =
      mission.objective === 'distance-travelled' ||
      mission.objective === 'lifetime-distance'
        ? ' m'
        : mission.objective === 'single-run-score' ||
            mission.objective === 'best-score'
          ? ' pts'
          : '';
    return `${numberFormat.format(Math.floor(mission.progress))} / ${numberFormat.format(mission.target)}${unit}`;
  }

  private formatCountdown(seconds: number): string {
    const totalMinutes = Math.floor(seconds / 60);
    const days = Math.floor(totalMinutes / (60 * 24));
    const hours = Math.floor((totalMinutes % (60 * 24)) / 60);
    const minutes = totalMinutes % 60;
    if (days > 0) return `${days}D ${hours}H`;
    if (hours > 0) return `${hours}H ${minutes}M`;
    return `${minutes}M`;
  }
}
