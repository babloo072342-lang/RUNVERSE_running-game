import type { GraphicsQuality } from '../../game/core/GameConfig';
import { GameState } from '../../game/core/GameState';
import { BackgroundMusic } from '../../game/audio/BackgroundMusic';
import {
  INITIAL_PLAYER_PROFILE,
  PLAYER_NAME_MAX_LENGTH,
  type PlayerProfile,
} from '../../game/player/PlayerProfile';
import { icon } from '../icons';
import { MobileControls, type MobileControlAction } from '../components/MobileControls';
import { PauseOverlay } from '../components/PauseOverlay';
import { GameOverOverlay } from '../components/GameOverOverlay';
import type { RunSummary } from '../../game/systems/PlayerProgress';
import type { RunStatistics } from '../../game/systems/ScoringSystem';
import type { PowerUpStatusCollection } from '../../game/powerups/PowerUpConfig';
import type { MissionRecord, MissionSnapshot } from '../../game/missions/Mission';
import type { MissionManager } from '../../game/missions/MissionManager';
import type { KeyValueStorage } from '../../game/systems/CrazyGamesDataStorage';
import { RUNVERSE_STORAGE_KEYS } from '../../game/systems/StorageKeys';
import { GameHUD } from '../components/GameHUD';
import { MissionRewardPopup } from '../components/MissionRewardPopup';
import { CharacterScreen } from './CharacterScreen';
import { GameIntroScreen } from './GameIntroScreen';
import { MissionsScreen } from './MissionsScreen';
import type { MissionTab } from './MissionsScreen';
import { ProfileScreen } from './ProfileScreen';
import { SettingsScreen, type SettingsState } from './SettingsScreen';
import { ShopScreen } from './ShopScreen';

type MenuView =
  | 'home'
  | 'characters'
  | 'missions'
  | 'shop'
  | 'settings'
  | 'intro'
  | 'gameplay'
  | 'profile';

const INITIAL_SETTINGS: SettingsState = {
  musicEnabled: true,
  soundEffectsEnabled: false,
  graphicsQuality: 'balanced',
};

const numberFormat = new Intl.NumberFormat();

export class MainMenu {
  private readonly panel: HTMLElement;
  private readonly settingsScreen = new SettingsScreen();
  private readonly backgroundMusic = new BackgroundMusic();
  private readonly characterScreen = new CharacterScreen();
  private readonly missionsScreen = new MissionsScreen();
  private readonly shopScreen = new ShopScreen();
  private readonly introScreen = new GameIntroScreen();
  private readonly profileScreen = new ProfileScreen();
  private readonly settings: SettingsState;
  private currentView: MenuView = 'home';
  private readonly mobileControls: MobileControls;
  private readonly pauseOverlay: PauseOverlay;
  private readonly gameOverOverlay: GameOverOverlay;
  private readonly rewardPopup: MissionRewardPopup;
  private readonly hud: GameHUD;
  private readonly missionRefreshTimer: number;
  private playerProfile: PlayerProfile;
  private missionSnapshot: MissionSnapshot;
  private missionTab: MissionTab = 'daily';
  private gameplayState = GameState.MAIN_MENU;
  private controlsIntroSeen: boolean;

  constructor(
    private readonly root: HTMLElement,
    private readonly onGraphicsQualityChange: (quality: GraphicsQuality) => void,
    private readonly onGameStateChange: (state: GameState) => void = () => {},
    onGameplayInput: (action: MobileControlAction) => void = () => {},
    initialProfile: PlayerProfile = INITIAL_PLAYER_PROFILE,
    private readonly missionManager: MissionManager,
    private readonly onProfileNameChange: (name: string) => void,
    private readonly dataStorage: KeyValueStorage,
  ) {
    this.playerProfile = initialProfile;
    this.settings = this.loadSettings();
    this.onGraphicsQualityChange(this.settings.graphicsQuality);
    this.backgroundMusic.setEnabled(this.settings.musicEnabled);
    const controlsIntroSeen = this.loadControlsIntroSeen();
    this.controlsIntroSeen = controlsIntroSeen || initialProfile.totalRuns > 0;
    if (this.controlsIntroSeen && !controlsIntroSeen) {
      this.rememberControlsIntroSeen();
    }
    this.missionSnapshot = missionManager.snapshot;
    this.root.innerHTML = `
      <div class="menu-ui">
        <header class="menu-topbar">
          <button class="brand-lockup" type="button" data-action="home" aria-label="RUNVERSE home">
            <span class="brand-mark" aria-hidden="true"><i></i><i></i><i></i></span>
            <span>RUN<span>VERSE</span></span>
          </button>
          <div class="player-status-strip" aria-label="Player level and wallet">
            <div class="top-stat"><span class="top-stat-icon level-stat">${icon('level')}</span><span><small>LEVEL</small><strong>${this.playerProfile.level}</strong></span></div>
            <div class="top-stat"><span class="top-stat-icon coin-stat">${icon('coin')}</span><span><small>WALLET</small><strong>${numberFormat.format(this.playerProfile.availableCoins)}</strong></span></div>
          </div>
          <button class="icon-button settings-shortcut" type="button" data-action="settings" aria-label="Settings">${icon('settings')}</button>
        </header>

        <section id="menu-panel" class="menu-panel" aria-live="polite" aria-relevant="additions text"></section>

        <nav class="bottom-navigation" aria-label="Main navigation">
          <button class="bottom-nav-item is-active" type="button" data-action="home" aria-current="page">
            ${icon('home')}<span>HOME</span>
          </button>
          <button class="bottom-nav-item" type="button" data-action="missions">
            ${icon('missions')}<span>MISSIONS</span>
          </button>
          <button class="bottom-nav-item" type="button" data-action="shop">
            ${icon('shop')}<span>SHOP</span>
          </button>
          <button class="bottom-nav-item" type="button" data-action="profile">
            ${icon('profile')}<span>PROFILE</span>
          </button>
        </nav>
      </div>`;

    const panel = this.root.querySelector<HTMLElement>('#menu-panel');
    if (!panel) throw new Error('RUNVERSE menu panel could not be created.');
    this.panel = panel;
    this.hud = new GameHUD(this.root, () => {
      if (this.gameplayState === GameState.PLAYING) {
        this.onGameStateChange(GameState.PAUSED);
      }
    });
    this.mobileControls = new MobileControls(this.root, onGameplayInput);
    this.pauseOverlay = new PauseOverlay(this.root, () =>
      this.onGameStateChange(GameState.PLAYING),
    );
    this.gameOverOverlay = new GameOverOverlay(this.root, () =>
      this.onGameStateChange(GameState.PLAYING),
    );
    this.rewardPopup = new MissionRewardPopup(
      this.root,
      (missionId) => this.claimMission(missionId),
      (missionIds) => this.dismissMissionNotifications(missionIds),
    );
    this.root.addEventListener('click', this.handleClick);
    this.root.addEventListener('keydown', this.handleKeyDown);
    this.root.addEventListener('submit', this.handleSubmit);
    this.renderPanel();
    this.gameOverOverlay.setMissionProgress(this.missionSnapshot.runProgress);
    this.showPendingRewardNotifications();
    this.missionRefreshTimer = window.setInterval(() => {
      this.updateMissions(this.missionManager.snapshot);
    }, 60_000);
  }

  dispose(): void {
    this.root.removeEventListener('click', this.handleClick);
    this.root.removeEventListener('keydown', this.handleKeyDown);
    this.root.removeEventListener('submit', this.handleSubmit);
    window.clearInterval(this.missionRefreshTimer);
    this.mobileControls.dispose();
    this.pauseOverlay.dispose();
    this.gameOverOverlay.dispose();
    this.rewardPopup.dispose();
    this.hud.dispose();
    this.backgroundMusic.dispose();
    this.root.replaceChildren();
  }

  setGameplayState(state: GameState): void {
    const wasPaused = this.gameplayState === GameState.PAUSED;
    this.gameplayState = state;
    this.backgroundMusic.setGameState(state);
    this.mobileControls.setVisible(state === GameState.PLAYING);
    this.hud.setGameplayState(state);
    this.pauseOverlay.setVisible(state === GameState.PAUSED);
    this.gameOverOverlay.setVisible(state === GameState.GAME_OVER);
    if (wasPaused && state === GameState.PLAYING) {
      this.root.querySelector<HTMLButtonElement>('[data-hud-pause]')?.focus({
        preventScroll: true,
      });
    }
    if (state === GameState.GAME_OVER) {
      this.gameOverOverlay.setMissionProgress(this.missionSnapshot.runProgress);
    }
    const isGameplayState =
      state === GameState.PLAYING ||
      state === GameState.PAUSED ||
      state === GameState.GAME_OVER;
    this.root.querySelector('.menu-ui')?.classList.toggle('is-gameplay', isGameplayState);
    this.root.closest('.app-shell')?.classList.toggle('is-gameplay', isGameplayState);
    if (state === GameState.MAIN_MENU && this.currentView === 'home') {
      this.showPendingRewardNotifications();
    } else {
      this.rewardPopup.setNotifications([]);
    }
  }

  updateRunStats(stats: RunStatistics): void {
    this.hud.update(stats);
  }

  updatePowerUps(status: PowerUpStatusCollection): void {
    this.hud.updatePowerUps(status);
  }

  setRunSummary(
    summary: RunSummary,
    missionProgress: readonly MissionRecord[],
  ): void {
    this.gameOverOverlay.setSummary(summary);
    this.gameOverOverlay.setMissionProgress(missionProgress);
  }

  updateMissions(snapshot: MissionSnapshot): void {
    this.missionSnapshot = snapshot;
    if (this.gameplayState === GameState.GAME_OVER) {
      this.gameOverOverlay.setMissionProgress(snapshot.runProgress);
    }
    if (this.currentView === 'missions') this.renderPanel();
    if (this.currentView === 'home') this.updateHomeMissionPreview();
    if (this.gameplayState === GameState.MAIN_MENU && this.currentView === 'home') {
      this.showPendingRewardNotifications();
    }
  }

  setPlayerProfile(profile: PlayerProfile): void {
    this.playerProfile = profile;
    const levelValue = this.root.querySelector<HTMLElement>('.level-stat strong');
    const coinValue = this.root.querySelector<HTMLElement>('.coin-stat strong');
    if (levelValue) levelValue.textContent = String(profile.level);
    if (coinValue) coinValue.textContent = numberFormat.format(profile.availableCoins);
    if (this.currentView === 'home' || this.currentView === 'profile') {
      this.renderPanel();
    }
  }

  private readonly handleClick = (event: MouseEvent): void => {
    this.backgroundMusic.unlock();
    if (!(event.target instanceof Element)) return;
    const claimButton = event.target.closest<HTMLButtonElement>('[data-claim-mission]');
    if (claimButton?.dataset.claimMission) {
      this.claimMission(claimButton.dataset.claimMission);
      return;
    }

    const missionTab = event.target.closest<HTMLButtonElement>('[data-mission-tab]');
    const selectedTab = missionTab?.dataset.missionTab;
    if (
      selectedTab === 'daily' ||
      selectedTab === 'weekly' ||
      selectedTab === 'achievements'
    ) {
      this.missionTab = selectedTab;
      this.renderPanel();
      return;
    }

    const button = event.target.closest<HTMLButtonElement>('[data-action]');
    if (!button) return;

    const action = button.dataset.action;
    if (!action) return;

    if (action === 'play' && this.currentView !== 'home') return;
    if (action === 'start-run') {
      if (this.currentView !== 'intro') return;
      this.rememberControlsIntroSeen();
    }

    if (action === 'toggle-setting') {
      this.toggleSetting(button.dataset.setting);
      return;
    }

    if (action === 'quality') {
      this.changeQuality(button.dataset.quality);
      return;
    }

    const nextView = this.getDestination(action);
    if (nextView) this.navigate(nextView);
  };

  private readonly handleKeyDown = (event: KeyboardEvent): void => {
    this.backgroundMusic.unlock();
    if (
      event.key === 'Escape' &&
      (this.currentView !== 'home' || this.gameplayState === GameState.GAME_OVER)
    ) {
      this.navigate('home');
    }
  };

  private readonly handleSubmit = (event: SubmitEvent): void => {
    if (!(event.target instanceof HTMLFormElement)) return;
    if (!event.target.matches('[data-profile-name-form]')) return;
    event.preventDefault();

    const input = event.target.elements.namedItem('displayName');
    if (!(input instanceof HTMLInputElement)) {
      throw new Error('RUNVERSE profile name field could not be found.');
    }

    const displayName = input.value.trim().replace(/\s+/g, ' ');
    if (
      displayName.length === 0 ||
      displayName.length > PLAYER_NAME_MAX_LENGTH
    ) {
      input.setCustomValidity(
        `Enter a name between 1 and ${PLAYER_NAME_MAX_LENGTH} characters.`,
      );
      input.reportValidity();
      return;
    }

    input.setCustomValidity('');
    this.onProfileNameChange(displayName);
    const status = this.panel.querySelector<HTMLElement>(
      '[data-profile-name-status]',
    );
    if (status) status.textContent = 'Runner name saved.';
    this.panel
      .querySelector<HTMLInputElement>('#profile-display-name')
      ?.focus({ preventScroll: true });
  };

  private getDestination(action: string): MenuView | undefined {
    switch (action) {
      case 'home':
        return 'home';
      case 'play':
        return this.controlsIntroSeen ? 'gameplay' : 'intro';
      case 'start-run':
        return 'gameplay';
      case 'characters':
        return 'characters';
      case 'missions':
        return 'missions';
      case 'shop':
        return 'shop';
      case 'settings':
        return 'settings';
      case 'profile':
        return 'profile';
      default:
        return undefined;
    }
  }

  private navigate(view: MenuView): void {
    if (view === 'gameplay' && this.gameplayState === GameState.PLAYING) return;

    this.currentView = view;
    const gameState =
      view === 'intro'
        ? GameState.READY
        : view === 'gameplay'
          ? GameState.PLAYING
          : GameState.MAIN_MENU;
    this.onGameStateChange(gameState);
    if (this.gameplayState !== gameState) this.setGameplayState(gameState);
    if (view === 'gameplay') {
      this.panel.classList.remove('is-entering');
      this.panel.replaceChildren();
    } else {
      this.renderPanel(true);
    }
    this.updateActiveNavigation();
  }

  private loadControlsIntroSeen(): boolean {
    try {
      return this.dataStorage.getItem(RUNVERSE_STORAGE_KEYS.controlsIntro) === 'seen';
    } catch (error: unknown) {
      console.warn('RUNVERSE could not read the controls introduction status.', error);
      return false;
    }
  }

  private rememberControlsIntroSeen(): void {
    this.controlsIntroSeen = true;
    try {
      this.dataStorage.setItem(RUNVERSE_STORAGE_KEYS.controlsIntro, 'seen');
    } catch (error: unknown) {
      console.warn('RUNVERSE could not save the controls introduction status.', error);
    }
  }

  private loadSettings(): SettingsState {
    let serialized: string | null;
    try {
      serialized = this.dataStorage.getItem(RUNVERSE_STORAGE_KEYS.settings);
    } catch (error: unknown) {
      console.warn('RUNVERSE could not read saved settings.', error);
      return { ...INITIAL_SETTINGS };
    }
    if (serialized === null) return { ...INITIAL_SETTINGS };

    try {
      const value: unknown = JSON.parse(serialized);
      if (
        typeof value === 'object' &&
        value !== null &&
        'musicEnabled' in value &&
        typeof value.musicEnabled === 'boolean' &&
        'soundEffectsEnabled' in value &&
        typeof value.soundEffectsEnabled === 'boolean' &&
        'graphicsQuality' in value &&
        (value.graphicsQuality === 'low' ||
          value.graphicsQuality === 'balanced' ||
          value.graphicsQuality === 'high')
      ) {
        return {
          musicEnabled: value.musicEnabled,
          soundEffectsEnabled: value.soundEffectsEnabled,
          graphicsQuality: value.graphicsQuality,
        };
      }
    } catch (error: unknown) {
      console.warn('RUNVERSE saved settings are invalid.', error);
      return { ...INITIAL_SETTINGS };
    }

    console.warn('RUNVERSE saved settings are invalid; using defaults.');
    return { ...INITIAL_SETTINGS };
  }

  private saveSettings(): void {
    try {
      this.dataStorage.setItem(
        RUNVERSE_STORAGE_KEYS.settings,
        JSON.stringify(this.settings),
      );
    } catch (error: unknown) {
      console.warn('RUNVERSE could not save settings.', error);
    }
  }

  private renderPanel(shouldFocus = false): void {
    this.panel.classList.remove('is-entering');
    this.panel.innerHTML = this.getViewMarkup();
    void this.panel.offsetWidth;
    this.panel.classList.add('is-entering');

    if (shouldFocus) {
      this.panel.querySelector<HTMLElement>('#screen-title')?.focus({ preventScroll: true });
    }
  }

  private getViewMarkup(): string {
    switch (this.currentView) {
      case 'home':
        return this.renderHome();
      case 'characters':
        return this.characterScreen.render();
      case 'missions':
        return this.missionsScreen.render(this.missionSnapshot, this.missionTab);
      case 'shop':
        return this.shopScreen.render();
      case 'settings':
        return this.settingsScreen.render(this.settings);
      case 'intro':
        return this.introScreen.render();
      case 'gameplay':
        return '';
      case 'profile':
        return this.profileScreen.render(this.playerProfile);
    }
  }

  private renderHome(): string {
    const stats = [
      {
        label: 'BEST DISTANCE',
        icon: icon('distance'),
        value: `${numberFormat.format(this.playerProfile.bestDistanceMeters)} m`,
      },
      {
        label: 'BEST SCORE',
        icon: icon('level'),
        value: numberFormat.format(this.playerProfile.bestScore),
      },
      {
        label: 'TOTAL COINS',
        icon: icon('coin'),
        value: numberFormat.format(this.playerProfile.totalCoins),
      },
      {
        label: 'PLAYER LEVEL',
        icon: icon('profile'),
        value: numberFormat.format(this.playerProfile.level),
      },
    ];
    const runnerName = escapeHtml(this.playerProfile.displayName);

    return `
      <section class="screen-view runverse-home" aria-labelledby="screen-title">
        <div class="home-content">
          <div class="screen-kicker"><span class="kicker-spark"></span> THE CITY IS YOURS</div>
          <div class="home-wordmark" aria-hidden="true">
            <span>RUN</span><span>VERSE</span><i aria-hidden="true"></i>
          </div>
          <h1 class="home-tagline" id="screen-title" tabindex="-1">RUN YOUR WORLD</h1>
          <p class="home-intro-copy">Find your flow. Chase the horizon.<br />Make every run your own.</p>

          <button class="play-button" type="button" data-action="play">
            <span class="play-button-icon">${icon('play')}</span>
            <span class="play-button-copy"><strong>PLAY NOW</strong><small>YOUR ADVENTURE STARTS HERE</small></span>
            ${icon('arrow', 'play-button-arrow')}
          </button>

          <div class="home-statistics" aria-label="Your running records">
            ${stats
              .map(
                (stat) => `
                  <div class="home-stat-card">
                    <span class="home-stat-heading">${stat.icon}<small>${stat.label}</small></span>
                    <strong>${stat.value}</strong>
                  </div>`,
              )
              .join('')}
          </div>

          <div class="secondary-actions" aria-label="Explore RUNVERSE">
            <button class="secondary-action" type="button" data-action="missions">
              <span class="secondary-icon mission-icon">${icon('missions')}</span>
              <span><strong>MISSIONS</strong><small>DAILY OBJECTIVES</small></span>
              ${icon('arrow', 'secondary-arrow')}
            </button>
            <button class="secondary-action" type="button" data-action="shop">
              <span class="secondary-icon shop-icon">${icon('shop')}</span>
              <span><strong>SHOP</strong><small>MAKE IT YOURS</small></span>
              ${icon('arrow', 'secondary-arrow')}
            </button>
            <button class="secondary-action" type="button" data-action="characters">
              <span class="secondary-icon character-icon">${icon('character')}</span>
              <span><strong>CHARACTERS</strong><small>MEET YOUR CREW</small></span>
              ${icon('arrow', 'secondary-arrow')}
            </button>
          </div>
          <div data-home-mission-preview>${this.missionsScreen.renderHomeSummary(this.missionSnapshot)}</div>
        </div>

        <div class="home-runner-badge" role="group" aria-label="Runner showcase: ${runnerName}">
          <span class="runner-nameplate-dot"></span>
          <span><small>YOUR RUNNER</small><strong>${runnerName}</strong></span>
        </div>
      </section>`;
  }

  private updateHomeMissionPreview(): void {
    const preview = this.root.querySelector<HTMLElement>('[data-home-mission-preview]');
    if (preview) preview.innerHTML = this.missionsScreen.renderHomeSummary(this.missionSnapshot);
    const missionStatus = this.root.querySelector<HTMLElement>(
      '.secondary-action[data-action="missions"] small',
    );
    if (missionStatus) {
      const completed = this.missionSnapshot.daily.filter((mission) => mission.completed).length;
      const claimable = this.missionSnapshot.daily.filter(
        (mission) => mission.completed && !mission.claimed,
      ).length;
      missionStatus.textContent = `${completed}/${this.missionSnapshot.daily.length} TODAY · ${claimable} REWARDS`;
    }
  }

  private claimMission(missionId: string): void {
    if (!this.missionManager.claimReward(missionId)) return;
    this.updateMissions(this.missionManager.snapshot);
  }

  private dismissMissionNotifications(missionIds: readonly string[]): void {
    this.missionManager.markNotificationsSeen(missionIds);
    this.updateMissions(this.missionManager.snapshot);
  }

  private showPendingRewardNotifications(): void {
    this.rewardPopup.setNotifications(this.missionSnapshot.notifications);
  }

  private toggleSetting(setting: string | undefined): void {
    if (setting === 'music') {
      this.settings.musicEnabled = !this.settings.musicEnabled;
      this.backgroundMusic.setEnabled(this.settings.musicEnabled);
    } else if (setting === 'sound-effects') {
      this.settings.soundEffectsEnabled = !this.settings.soundEffectsEnabled;
    } else {
      return;
    }

    this.saveSettings();
    this.renderPanel();
    this.panel
      .querySelector<HTMLButtonElement>(`[data-setting="${setting}"]`)
      ?.focus({ preventScroll: true });
  }

  private changeQuality(value: string | undefined): void {
    if (value !== 'low' && value !== 'balanced' && value !== 'high') return;

    this.settings.graphicsQuality = value;
    this.onGraphicsQualityChange(value);
    this.saveSettings();
    this.renderPanel();
    this.panel
      .querySelector<HTMLButtonElement>(`[data-quality="${value}"]`)
      ?.focus({ preventScroll: true });
  }

  private updateActiveNavigation(): void {
    const activeDestination =
      this.currentView === 'intro' || this.currentView === 'gameplay' ? 'home' : this.currentView;
    for (const item of this.root.querySelectorAll<HTMLButtonElement>('.bottom-nav-item')) {
      const isActive = item.dataset.action === activeDestination;
      item.classList.toggle('is-active', isActive);
      if (isActive) item.setAttribute('aria-current', 'page');
      else item.removeAttribute('aria-current');
    }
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
