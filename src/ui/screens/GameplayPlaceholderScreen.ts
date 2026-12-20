import { icon } from '../icons';

export class GameplayPlaceholderScreen {
  render(): string {
    return `
      <section class="screen-view gameplay-placeholder" aria-labelledby="screen-title">
        <div class="placeholder-emblem">${icon('character')}</div>
        <div class="screen-kicker">THE STARTING LINE</div>
        <h1 class="screen-title" id="screen-title" tabindex="-1">Your run<br /><span>is in motion.</span></h1>
        <p class="screen-intro">← / → or A / D: lanes · Space / ↑: jump · ↓ / Shift: slide. Press Escape or P to pause.</p>
        <div class="phase-badge"><span></span> RUN · REVERSE · JUMP · SLIDE</div>
        <button class="quiet-button back-button" type="button" data-action="home">${icon('back')} RETURN TO MENU</button>
      </section>`;
  }
}
