import { icon } from '../icons';

export class GameIntroScreen {
  render(): string {
    return `
      <section class="screen-view intro-view controls-intro-view" aria-labelledby="screen-title">
        <div class="screen-kicker">${icon('play')} QUICK CONTROLS</div>
        <h1 class="screen-title" id="screen-title" tabindex="-1">Ready to run?</h1>
        <p class="screen-intro">Learn the moves, then jump straight into the city.</p>

        <div class="controls-intro-grid controls-intro-desktop" aria-label="Keyboard controls">
          <div class="controls-intro-card">
            <small>MOVE BETWEEN LANES</small>
            <div><kbd>←</kbd><kbd>→</kbd><span>or</span><kbd>A</kbd><kbd>D</kbd></div>
          </div>
          <div class="controls-intro-card">
            <small>JUMP</small>
            <div><kbd>SPACE</kbd><span>or</span><kbd>↑</kbd></div>
          </div>
          <div class="controls-intro-card">
            <small>SLIDE</small>
            <div><kbd>↓</kbd><span>or</span><kbd>SHIFT</kbd></div>
          </div>
        </div>

        <div class="controls-intro-grid controls-intro-mobile" aria-label="Touch controls">
          <div class="controls-intro-card">
            <small>MOVE BETWEEN LANES</small>
            <strong>SWIPE LEFT / RIGHT</strong>
          </div>
          <div class="controls-intro-card">
            <small>JUMP</small>
            <strong>SWIPE UP</strong>
          </div>
          <div class="controls-intro-card">
            <small>SLIDE</small>
            <strong>SWIPE DOWN</strong>
          </div>
        </div>

        <div class="controls-intro-actions">
          <button class="play-button start-button" type="button" data-action="start-run">
            <span class="play-button-icon">${icon('play')}</span>
            <span class="play-button-copy"><strong>GOT IT — START RUN</strong><small>YOU CAN PAUSE ANYTIME</small></span>
            ${icon('arrow', 'play-button-arrow')}
          </button>
          <button class="quiet-button back-button" type="button" data-action="home">${icon('back')} BACK TO MENU</button>
        </div>
      </section>`;
  }
}
