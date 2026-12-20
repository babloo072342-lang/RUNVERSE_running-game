import type { GraphicsQuality } from '../../game/core/GameConfig';
import { icon } from '../icons';

export interface SettingsState {
  musicEnabled: boolean;
  soundEffectsEnabled: boolean;
  graphicsQuality: GraphicsQuality;
}

export class SettingsScreen {
  render(settings: SettingsState): string {
    const qualities: Array<{ value: GraphicsQuality; label: string }> = [
      { value: 'low', label: 'SAVER' },
      { value: 'balanced', label: 'BALANCED' },
      { value: 'high', label: 'ULTRA' },
    ];

    return `
      <section class="screen-view settings-view" aria-labelledby="screen-title">
        <div class="screen-kicker">${icon('settings')} RUNNER PREFERENCES</div>
        <h1 class="screen-title" id="screen-title" tabindex="-1">Make it <span>yours.</span></h1>
        <p class="screen-intro">Fine-tune your RUNVERSE experience.</p>

        <div class="settings-card glass-card">
          <div class="settings-group">
            <p class="group-label">AUDIO PREFERENCES</p>
            ${this.renderToggle('music', 'Music', settings.musicEnabled, 'Play the soundtrack during your runs.')}
            ${this.renderToggle('sound-effects', 'Sound effects', settings.soundEffectsEnabled, 'Gameplay sound effects are not available yet.')}
            <p class="settings-note">Music plays only during gameplay and starts after your first interaction to respect browser audio permissions.</p>
          </div>
          <div class="settings-separator"></div>
          <div class="settings-group">
            <p class="group-label">GRAPHICS QUALITY</p>
            <div class="quality-selector" role="group" aria-label="Graphics quality">
              ${qualities
                .map(
                  ({ value, label }) => `
                    <button class="quality-option${settings.graphicsQuality === value ? ' is-selected' : ''}"
                      type="button" data-action="quality" data-quality="${value}"
                      aria-pressed="${settings.graphicsQuality === value}">
                      ${label}
                    </button>`,
                )
                .join('')}
            </div>
            <p class="settings-note">Higher quality uses more rendering resolution. Saver mode is easier on mobile devices.</p>
          </div>
        </div>

        <div class="control-guide">
          <p class="group-label">RUN CONTROLS</p>
          <div class="control-keys">
            <span><kbd>←</kbd><kbd>→</kbd><kbd>A</kbd><kbd>D</kbd> LANES</span>
            <span><kbd>SPACE</kbd><kbd>↑</kbd> JUMP</span>
            <span><kbd>↓</kbd><kbd>SHIFT</kbd> SLIDE</span>
          </div>
          <p class="settings-note">W/S adjust run speed. Escape or P pauses the run.</p>
        </div>

        <button class="quiet-button back-button" type="button" data-action="home">${icon('back')} BACK TO HOME</button>
      </section>`;
  }

  private renderToggle(
    setting: 'music' | 'sound-effects',
    label: string,
    enabled: boolean,
    description: string,
  ): string {
    return `
      <div class="setting-row">
        <div class="setting-copy">
          <span class="setting-icon">${icon(setting === 'music' ? 'music' : 'sound')}</span>
          <span><strong>${label}</strong><small>${description}</small></span>
        </div>
        <button class="toggle-switch${enabled ? ' is-on' : ''}" type="button"
          data-action="toggle-setting" data-setting="${setting}"
          role="switch" aria-checked="${enabled}" aria-label="${label}">
          <span></span><b>${enabled ? 'ON' : 'OFF'}</b>
        </button>
      </div>`;
  }
}
