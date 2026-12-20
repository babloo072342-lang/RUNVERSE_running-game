import { icon } from '../icons';
import type { RunSummary } from '../../game/systems/PlayerProgress';
import type { MissionRecord } from '../../game/missions/Mission';

export class GameOverOverlay {
  private readonly container = document.createElement('div');
  private readonly counters: HTMLElement[] = [];
  private readonly numberFormat = new Intl.NumberFormat();
  private counterAnimationId: number | undefined;

  constructor(parent: HTMLElement, private readonly onRestart: () => void) {
    this.container.className = 'game-over-overlay';
    this.container.hidden = true;
    this.container.setAttribute('role', 'dialog');
    this.container.setAttribute('aria-modal', 'true');
    this.container.setAttribute('aria-label', 'Run over');
    this.container.innerHTML = `
      <div class="game-over-card">
        <div class="pause-kicker">RUNVERSE</div>
        <h2>RUN OVER</h2>
        <p class="game-over-message">That obstacle ended your run. Ready for another try?</p>
        <div class="run-result-grid" aria-label="Run results">
          <div class="run-result-stat"><span>DISTANCE</span><strong data-counter data-suffix="m">0m</strong></div>
          <div class="run-result-stat"><span>COINS</span><strong data-counter>0</strong></div>
          <div class="run-result-stat run-result-score"><span>FINAL SCORE</span><strong data-counter>0</strong></div>
        </div>
        <div class="run-score-breakdown">
          <span>DISTANCE POINTS <strong data-counter>0</strong></span>
          <span>COIN BONUS <strong data-counter>0</strong></span>
        </div>
        <div class="run-records">
          <span>PREVIOUS BEST <strong data-previous-distance>0m</strong></span>
          <span>PREVIOUS SCORE <strong data-previous-score>0</strong></span>
        </div>
        <div class="new-record-badge" data-new-record hidden>${icon('level')} NEW PERSONAL RECORD</div>
        <section class="run-mission-progress" data-run-mission-progress hidden aria-label="Mission progress">
          <div class="run-mission-heading"><strong>MISSION PROGRESS</strong><span>THIS RUN</span></div>
          <div data-run-mission-list></div>
        </section>
        <button class="pause-resume-button" type="button" data-game-over-restart>
          ${icon('play')} RUN AGAIN
        </button>
        <button class="game-over-menu-button" type="button" data-action="home">
          RETURN TO MENU
        </button>
      </div>`;
    this.container.addEventListener('click', this.handleClick);
    parent.append(this.container);
    this.counters.push(...this.container.querySelectorAll<HTMLElement>('[data-counter]'));
  }

  setSummary(summary: RunSummary): void {
    if (this.counterAnimationId !== undefined) {
      cancelAnimationFrame(this.counterAnimationId);
      this.counterAnimationId = undefined;
    }

    const values = [
      summary.distanceMeters,
      summary.coinCount,
      summary.totalScore,
      summary.distanceScore,
      summary.coinBonus,
    ];
    this.counters.forEach((element, index) => {
      element.dataset.target = String(values[index]);
      element.textContent = `0${element.dataset.suffix ?? ''}`;
    });

    const previousDistance = this.container.querySelector<HTMLElement>(
      '[data-previous-distance]',
    );
    const previousScore = this.container.querySelector<HTMLElement>(
      '[data-previous-score]',
    );
    const recordBadge = this.container.querySelector<HTMLElement>('[data-new-record]');
    if (!previousDistance || !previousScore || !recordBadge) {
      throw new Error('RUNVERSE game-over results could not be updated.');
    }
    previousDistance.textContent = `${this.numberFormat.format(summary.previousBestDistance)}m`;
    previousScore.textContent = this.numberFormat.format(summary.previousBestScore);
    recordBadge.hidden =
      !summary.isNewDistanceRecord && !summary.isNewScoreRecord;
    this.animateCounters();
  }

  setVisible(visible: boolean): void {
    this.container.hidden = !visible;
  }

  setMissionProgress(missions: readonly MissionRecord[]): void {
    const section = this.container.querySelector<HTMLElement>(
      '[data-run-mission-progress]',
    );
    const list = this.container.querySelector<HTMLElement>('[data-run-mission-list]');
    if (!section || !list) {
      throw new Error('RUNVERSE game-over mission progress could not be updated.');
    }

    section.hidden = missions.length === 0;
    list.innerHTML = missions
      .map((mission) => {
        const progress = Math.min(
          100,
          Math.floor((mission.progress / mission.target) * 100),
        );
        const reward = mission.claimed
          ? `<span class="run-mission-claimed">${icon('check')} CLAIMED</span>`
          : mission.completed
            ? `<button type="button" data-claim-mission="${mission.id}">CLAIM ${icon('coin')} ${mission.reward}</button>`
            : `<span>${this.numberFormat.format(Math.floor(mission.progress))} / ${this.numberFormat.format(mission.target)}</span>`;
        return `
          <div class="run-mission-row${mission.completed ? ' is-complete' : ''}">
            <span class="run-mission-icon">${icon(mission.icon)}</span>
            <span class="run-mission-copy"><strong>${mission.title}</strong><span>${mission.description}</span>
              <span class="run-mission-track"><i style="width:${progress}%"></i></span>
            </span>
            ${reward}
          </div>`;
      })
      .join('');
  }

  dispose(): void {
    if (this.counterAnimationId !== undefined) {
      cancelAnimationFrame(this.counterAnimationId);
      this.counterAnimationId = undefined;
    }
    this.container.removeEventListener('click', this.handleClick);
    this.container.remove();
  }

  private readonly handleClick = (event: MouseEvent): void => {
    if (!(event.target instanceof Element)) return;
    if (event.target.closest('[data-game-over-restart]')) this.onRestart();
  };

  private animateCounters(): void {
    const startedAt = performance.now();
    const duration = 680;
    const update = (now: number): void => {
      const progress = Math.min(1, (now - startedAt) / duration);
      const eased = 1 - (1 - progress) ** 3;
      for (const element of this.counters) {
        const target = Number(element.dataset.target);
        const value = Math.floor(target * eased);
        element.textContent = `${this.numberFormat.format(value)}${element.dataset.suffix ?? ''}`;
      }
      if (progress < 1) {
        this.counterAnimationId = requestAnimationFrame(update);
      } else {
        this.counterAnimationId = undefined;
      }
    };
    this.counterAnimationId = requestAnimationFrame(update);
  }
}
