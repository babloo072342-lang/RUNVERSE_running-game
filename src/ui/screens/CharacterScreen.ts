import { icon } from '../icons';

export class CharacterScreen {
  render(): string {
    return `
      <section class="screen-view feature-view character-view" aria-labelledby="screen-title">
        <div class="screen-kicker">${icon('character')} RUNNER ROSTER</div>
        <h1 class="screen-title" id="screen-title" tabindex="-1">Meet your <span>crew.</span></h1>
        <p class="screen-intro">Every runner has a story. Yours starts with Nova.</p>

        <article class="runner-feature glass-card">
          <div class="runner-avatar" aria-hidden="true">N</div>
          <div class="runner-feature-copy">
            <span class="feature-overline">YOUR FIRST RUNNER</span>
            <h2>Nova <span>·</span> Street spark</h2>
            <p>Fast feet, big energy, and a city waiting to be explored.</p>
          </div>
          <span class="runner-badge">READY</span>
        </article>

        <div class="coming-note">${icon('lock')} MORE RUNNERS ARE ON THE WAY</div>
        <button class="quiet-button back-button" type="button" data-action="home">${icon('back')} BACK TO HOME</button>
      </section>`;
  }
}
