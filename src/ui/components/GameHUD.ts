import { GameState } from '../../game/core/GameState';
import type { RunStatistics } from '../../game/systems/ScoringSystem';
import type { PowerUpStatus, PowerUpStatusCollection } from '../../game/powerups/PowerUpConfig';
import { icon } from '../icons';

interface PowerUpIndicatorElements {
  readonly root: HTMLElement;
  readonly time: HTMLElement;
  readonly detail: HTMLElement;
  readonly ring: HTMLElement;
  lastTime: number;
  lastProgress: number;
  lastDetail: string;
}

export class GameHUD {
  private readonly container = document.createElement('section');
  private readonly distanceValue: HTMLElement;
  private readonly scoreValue: HTMLElement;
  private readonly coinValue: HTMLElement;
  private readonly multiplierBadge: HTMLElement;
  private readonly pauseButton: HTMLButtonElement;
  private readonly powerUpIndicators: Record<
    keyof PowerUpStatusCollection,
    PowerUpIndicatorElements
  >;
  private readonly numberFormat = new Intl.NumberFormat();
  private lastDistance = -1;
  private lastScore = -1;
  private lastCoins = -1;

  constructor(parent: HTMLElement, private readonly onPause: () => void) {
    this.container.className = 'game-hud';
    this.container.hidden = true;
    this.container.setAttribute('aria-label', 'Current run statistics');
    this.container.innerHTML = `
      <div class="game-hud-stat">
        <span class="game-hud-label">DISTANCE</span>
        <strong data-hud-distance>0<span>m</span></strong>
      </div>
      <div class="game-hud-score">
        <span class="game-hud-label">RUN SCORE <b class="game-hud-multiplier" data-score-multiplier hidden>2×</b></span>
        <strong data-hud-score>0</strong>
      </div>
      <div class="game-hud-right">
        <div class="game-hud-stat game-hud-coins">
          <span class="game-hud-label">COINS</span>
          <strong>${icon('coin')}<span data-hud-coins>0</span></strong>
        </div>
        <button class="game-hud-pause" type="button" data-hud-pause aria-label="Pause game" title="Pause game" hidden>
          ${icon('pause')}
        </button>
      </div>
      <div class="powerup-indicators" aria-label="Active power-ups">
        <div class="powerup-indicator powerup-magnet" data-powerup-indicator="magnet" aria-hidden="true">
          <span class="powerup-indicator-icon">${icon('magnet')}</span>
          <span class="powerup-indicator-copy"><small>COIN MAGNET</small><strong data-powerup-time></strong></span>
          <span class="powerup-countdown-ring" data-powerup-ring></span>
        </div>
        <div class="powerup-indicator powerup-shield" data-powerup-indicator="shield" aria-hidden="true">
          <span class="powerup-indicator-icon">${icon('shield')}</span>
          <span class="powerup-indicator-copy"><small>SHIELD</small><strong data-powerup-time></strong><em data-powerup-detail></em></span>
          <span class="powerup-countdown-ring" data-powerup-ring></span>
        </div>
        <div class="powerup-indicator powerup-multiplier" data-powerup-indicator="scoreMultiplier" aria-hidden="true">
          <span class="powerup-indicator-icon">${icon('bolt')}</span>
          <span class="powerup-indicator-copy"><small>SCORE BOOST</small><strong data-powerup-time></strong></span>
          <span class="powerup-countdown-ring" data-powerup-ring></span>
        </div>
      </div>`;
    this.distanceValue = this.requireValue('[data-hud-distance]');
    this.scoreValue = this.requireValue('[data-hud-score]');
    this.coinValue = this.requireValue('[data-hud-coins]');
    this.multiplierBadge = this.requireValue('[data-score-multiplier]');
    const pauseButton = this.container.querySelector<HTMLButtonElement>('[data-hud-pause]');
    if (!pauseButton) throw new Error('RUNVERSE HUD is missing the pause button.');
    this.pauseButton = pauseButton;
    this.powerUpIndicators = {
      magnet: this.indicatorElements('magnet'),
      shield: this.indicatorElements('shield'),
      scoreMultiplier: this.indicatorElements('scoreMultiplier'),
    };
    this.container.addEventListener('click', this.handleClick);
    parent.append(this.container);
  }

  update(stats: RunStatistics): void {
    if (stats.distanceMeters !== this.lastDistance) {
      this.lastDistance = stats.distanceMeters;
      this.distanceValue.textContent = `${this.numberFormat.format(stats.distanceMeters)}m`;
    }
    if (stats.totalScore !== this.lastScore) {
      this.lastScore = stats.totalScore;
      this.scoreValue.textContent = this.numberFormat.format(stats.totalScore);
    }
    if (stats.coinCount !== this.lastCoins) {
      this.lastCoins = stats.coinCount;
      this.coinValue.textContent = this.numberFormat.format(stats.coinCount);
    }
  }

  updatePowerUps(status: PowerUpStatusCollection): void {
    this.updateIndicator(this.powerUpIndicators.magnet, status.magnet);
    this.updateIndicator(this.powerUpIndicators.shield, status.shield);
    this.updateIndicator(
      this.powerUpIndicators.scoreMultiplier,
      status.scoreMultiplier,
    );
    this.multiplierBadge.hidden = !status.scoreMultiplier.active;
  }

  setGameplayState(state: GameState): void {
    this.container.hidden =
      state !== GameState.PLAYING && state !== GameState.PAUSED;
    this.pauseButton.hidden = state !== GameState.PLAYING;
  }

  dispose(): void {
    this.container.removeEventListener('click', this.handleClick);
    this.container.remove();
  }

  private readonly handleClick = (event: MouseEvent): void => {
    if (!(event.target instanceof Element)) return;
    if (event.target.closest('[data-hud-pause]')) this.onPause();
  };

  private requireValue(selector: string): HTMLElement {
    const element = this.container.querySelector<HTMLElement>(selector);
    if (!element) throw new Error(`RUNVERSE HUD is missing ${selector}.`);
    return element;
  }

  private indicatorElements(
    name: keyof PowerUpStatusCollection,
  ): PowerUpIndicatorElements {
    const root = this.requireValue(`[data-powerup-indicator="${name}"]`);
    const time = root.querySelector<HTMLElement>('[data-powerup-time]');
    const detail = root.querySelector<HTMLElement>('[data-powerup-detail]');
    const ring = root.querySelector<HTMLElement>('[data-powerup-ring]');
    if (!time || !detail && name === 'shield' || !ring) {
      throw new Error(`RUNVERSE HUD is missing the ${name} power-up indicator elements.`);
    }
    return {
      root,
      time,
      detail: detail ?? root,
      ring,
      lastTime: -1,
      lastProgress: -1,
      lastDetail: '',
    };
  }

  private updateIndicator(
    indicator: PowerUpIndicatorElements,
    status: PowerUpStatus,
  ): void {
    indicator.root.classList.toggle('is-active', status.active);
    indicator.root.setAttribute('aria-hidden', String(!status.active));

    const seconds = Math.ceil(status.remainingSeconds);
    if (seconds !== indicator.lastTime) {
      indicator.lastTime = seconds;
      indicator.time.textContent = `${seconds}s`;
    }

    const progress = Math.round(
      Math.max(0, Math.min(1, status.remainingSeconds / status.durationSeconds)) *
        100,
    );
    if (progress !== indicator.lastProgress) {
      indicator.lastProgress = progress;
      indicator.ring.style.setProperty('--power-progress', `${progress}%`);
    }

    if (indicator.detail !== indicator.root) {
      const detail = status.usesRemaining > 0 ? 'READY' : 'BLOCKED';
      if (detail !== indicator.lastDetail) {
        indicator.lastDetail = detail;
        indicator.detail.textContent = detail;
      }
    }
  }
}
