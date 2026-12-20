import {
  PLAYER_NAME_MAX_LENGTH,
  type PlayerProfile,
} from '../../game/player/PlayerProfile';
import { icon } from '../icons';

export class ProfileScreen {
  render(profile: PlayerProfile): string {
    const displayName = escapeHtml(profile.displayName);
    return `
      <section class="screen-view feature-view profile-view" aria-labelledby="screen-title">
        <div class="screen-kicker">${icon('profile')} RUNNER PROFILE</div>
        <h1 class="screen-title" id="screen-title" tabindex="-1">Your story <span>starts here.</span></h1>
        <p class="screen-intro">Every great run begins with a first step.</p>

        <div class="profile-card glass-card">
          <div class="profile-emblem">${icon('character')}</div>
          <div class="profile-name">
            <span class="feature-overline">RUNNER TAG</span>
            <h2>${displayName}</h2>
            <form class="profile-name-form" data-profile-name-form>
              <label class="rv-sr-only" for="profile-display-name">Runner name</label>
              <input
                class="profile-name-input"
                id="profile-display-name"
                name="displayName"
                type="text"
                value="${displayName}"
                maxlength="${PLAYER_NAME_MAX_LENGTH}"
                autocomplete="nickname"
                aria-describedby="profile-name-status"
                required
              />
              <button class="profile-name-save" type="submit">SAVE</button>
              <span class="profile-name-status" id="profile-name-status" data-profile-name-status role="status" aria-live="polite"></span>
            </form>
          </div>
          <span class="profile-level">LVL ${String(profile.level).padStart(2, '0')}</span>
          <div class="profile-divider"></div>
          <div class="profile-stat"><span>${icon('coin')} COINS COLLECTED</span><strong>${profile.totalCoins}</strong></div>
          <div class="profile-stat"><span>${icon('coin')} AVAILABLE BALANCE</span><strong>${profile.availableCoins}</strong></div>
          <div class="profile-stat"><span>${icon('distance')} BEST DISTANCE</span><strong>${profile.bestDistanceMeters} m</strong></div>
          <div class="profile-stat"><span>${icon('level')} BEST SCORE</span><strong>${profile.bestScore}</strong></div>
        </div>
        <button class="quiet-button back-button" type="button" data-action="home">${icon('back')} BACK TO HOME</button>
      </section>`;
  }
}

function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, (character) => {
    switch (character) {
      case '&':
        return '&amp;';
      case '<':
        return '&lt;';
      case '>':
        return '&gt;';
      case '"':
        return '&quot;';
      default:
        return '&#39;';
    }
  });
}
