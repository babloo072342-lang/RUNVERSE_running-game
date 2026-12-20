import { icon } from '../icons';

export class ShopScreen {
  render(): string {
    return `
      <section class="screen-view feature-view shop-view" aria-labelledby="screen-title">
        <div class="screen-kicker">${icon('shop')} THE RUNVERSE STORE</div>
        <h1 class="screen-title" id="screen-title" tabindex="-1">A little more <span>you.</span></h1>
        <p class="screen-intro">Fresh looks and bright finds are on their way.</p>

        <div class="shop-showcase glass-card">
          <div class="shop-orbit orbit-one"></div>
          <div class="shop-orbit orbit-two"></div>
          <span class="shop-token">${icon('coin')}</span>
          <div class="shop-copy">
            <span class="feature-overline">GOOD THINGS TAKE FLIGHT</span>
            <h2>Your next favorite<br />is being made.</h2>
            <p>Collectibles and runner looks will land in a future update.</p>
            <span class="coming-pill">${icon('lock')} SHOP COMING SOON</span>
          </div>
        </div>
        <button class="quiet-button back-button" type="button" data-action="home">${icon('back')} BACK TO HOME</button>
      </section>`;
  }
}
