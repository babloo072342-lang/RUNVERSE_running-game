import { Game } from './game/core/Game';
import { CrazyGamesDataStorage } from './game/systems/CrazyGamesDataStorage';
import { LegacyDataMigration } from './game/systems/LegacyDataMigration';
import type { MobileControlAction } from './ui/components/MobileControls';
import { LoadingScreen } from './ui/screens/LoadingScreen';
import { MainMenu } from './ui/screens/MainMenu';
import './styles/global.css';
import './styles/menu.css';
import './styles/components.css';

const canvas = document.querySelector<HTMLCanvasElement>('#game-canvas');
const uiRoot = document.querySelector<HTMLElement>('#ui-root');
const loadingScreen = new LoadingScreen(
  document.querySelector<HTMLElement>('#loading-screen'),
  document.querySelector<HTMLElement>('#world-status-label'),
);
const errorScreen = document.querySelector<HTMLElement>('#error-screen');
const errorMessage = document.querySelector<HTMLElement>('#error-message');

if (!canvas || !uiRoot || !errorScreen || !errorMessage) {
  throw new Error('RUNVERSE could not find a required application element.');
}
const gameCanvas = canvas;
const applicationRoot = uiRoot;
const startupErrorScreen = errorScreen;
const startupErrorMessage = errorMessage;

let game: Game | undefined;
let menu: MainMenu | undefined;
let bootstrapCancelled = false;
const dataStorage = new CrazyGamesDataStorage();

window.addEventListener(
  'pagehide',
  () => {
    bootstrapCancelled = true;
    menu?.dispose();
    game?.dispose();
  },
  { once: true },
);

async function bootstrap(): Promise<void> {
  try {
    loadingScreen.update(10, 'CONNECTING YOUR SAVE');
    const storageMode = await dataStorage.initialize();
    if (bootstrapCancelled) return;

    if (storageMode === 'crazygames') {
      loadingScreen.update(22, 'SYNCING RUNNER PROGRESS');
      if (!new LegacyDataMigration().migrate(dataStorage)) {
        console.warn('RUNVERSE could not finish save migration; startup will continue.');
      }
    } else {
      loadingScreen.update(
        22,
        storageMode === 'local'
          ? 'PREPARING YOUR LOCAL SAVE'
          : 'SAVES UNAVAILABLE - CONTINUING',
      );
    }

    loadingScreen.update(34, 'BUILDING YOUR CITY');
    game = new Game(
      gameCanvas,
      dataStorage,
      (state) => menu?.setGameplayState(state),
      {
        onRunStatsChange: (stats) => menu?.updateRunStats(stats),
        onPowerUpStateChange: (status) => menu?.updatePowerUps(status),
        onRunOver: (summary, missionProgress) =>
          menu?.setRunSummary(summary, missionProgress),
        onProfileChange: (profile) => menu?.setPlayerProfile(profile),
        onMissionUpdate: (snapshot) => menu?.updateMissions(snapshot),
      },
    );
    loadingScreen.update(68, 'MEETING YOUR RUNNER');
    game.initialize();
    menu = new MainMenu(
      applicationRoot,
      (quality) => game?.setGraphicsQuality(quality),
      (state) => game?.setGameState(state),
      (action: MobileControlAction) => {
        if (action === 'left') game?.moveLeft();
        else if (action === 'right') game?.moveRight();
        else if (action === 'jump') game?.jump();
        else game?.slide();
      },
      game.playerProgress.profile,
      game.missionManager,
      (name) => game?.setPlayerName(name),
      dataStorage,
    );
    loadingScreen.update(100, 'YOUR WORLD IS READY');
    loadingScreen.complete();
  } catch (error: unknown) {
    const message =
      error instanceof Error ? error.message : 'An unexpected startup error occurred.';
    startupErrorMessage.textContent = message;
    startupErrorScreen.hidden = false;
    loadingScreen.fail();
    console.error('RUNVERSE failed to initialize:', error);
  }
}

void bootstrap();
