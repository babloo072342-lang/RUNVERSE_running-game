import * as THREE from 'three';
import { GameState, GameStateManager } from './GameState';
import { GAME_CONFIG, type GraphicsQuality } from './GameConfig';
import { GameLoop } from './GameLoop';
import { AnimationState } from '../player/animation/AnimationState';
import { PlayerMovement } from '../player/PlayerMovement';
import { PlayerPhysics } from '../player/PlayerPhysics';
import type { LaneIndex } from '../player/LaneManager';
import { PLAYER_CONFIG } from '../player/PlayerConfig';
import type { DepthDirection, LaneDirection } from '../config/MovementConfig';
import { ENVIRONMENT_CONFIG } from '../environment/EnvironmentConfig';
import { CollisionManager } from '../systems/CollisionManager';
import { CollisionDebugView } from '../systems/CollisionDebugView';
import { InputManager } from '../systems/InputManager';
import { TouchInputManager } from '../systems/TouchInputManager';
import { ObstacleManager } from '../obstacles/ObstacleManager';
import { CoinManager } from '../coins/CoinManager';
import { PowerUpManager, type PowerUpAudioEvent } from '../powerups/PowerUpManager';
import type { PowerUpStatusCollection } from '../powerups/PowerUpConfig';
import { DistanceTracker } from '../systems/DistanceTracker';
import { ScoringSystem, type RunStatistics } from '../systems/ScoringSystem';
import { PlayerProgress, type RunSummary } from '../systems/PlayerProgress';
import { ProgressStorage } from '../systems/ProgressStorage';
import type { KeyValueStorage } from '../systems/CrazyGamesDataStorage';
import type { PlayerProfile } from '../player/PlayerProfile';
import { MissionEventBus } from '../missions/MissionEventBus';
import { MissionManager } from '../missions/MissionManager';
import { MissionStorage } from '../missions/MissionStorage';
import type { MissionRecord, MissionSnapshot } from '../missions/Mission';
import { CameraManager } from '../scene/CameraManager';
import { LightingManager } from '../scene/LightingManager';
import { SceneManager } from '../scene/SceneManager';

export interface GameUiCallbacks {
  readonly onRunStatsChange?: (stats: RunStatistics) => void;
  readonly onRunOver?: (
    summary: RunSummary,
    missionProgress: readonly MissionRecord[],
  ) => void;
  readonly onProfileChange?: (profile: PlayerProfile) => void;
  readonly onMissionUpdate?: (snapshot: MissionSnapshot) => void;
  readonly onPowerUpStateChange?: (status: PowerUpStatusCollection) => void;
  readonly onAudioEvent?: (event: 'coin-collected' | PowerUpAudioEvent) => void;
}

export class Game {
  private readonly renderer: THREE.WebGLRenderer;
  private readonly cameraManager: CameraManager;
  private readonly sceneManager: SceneManager;
  private readonly gameLoop: GameLoop;
  private readonly resizeObserver: ResizeObserver;
  private readonly stateManager: GameStateManager;
  private readonly missionEventBus = new MissionEventBus();
  private readonly playerMovement: PlayerMovement;
  private readonly playerPhysics: PlayerPhysics;
  private readonly collisionManager = new CollisionManager();
  private readonly obstacleManager: ObstacleManager;
  private readonly coinManager: CoinManager;
  private readonly powerUpManager: PowerUpManager;
  private readonly distanceTracker = new DistanceTracker();
  private readonly scoringSystem = new ScoringSystem();
  readonly playerProgress: PlayerProgress;
  readonly missionManager: MissionManager;
  private readonly collisionDebug: CollisionDebugView | undefined;
  private readonly inputManager: InputManager;
  private readonly touchInputManager: TouchInputManager;
  private readonly unsubscribeStateChange: () => void;
  private graphicsQuality: GraphicsQuality = 'balanced';
  private runningSpeed = 0;
  private disposed = false;
  private runFinalized = false;
  private lastPublishedDistance = -1;
  private lastPublishedScore = -1;
  private lastPublishedCoins = -1;
  private uncommittedMissionDistance = 0;

  constructor(
    private readonly canvas: HTMLCanvasElement,
    storage: KeyValueStorage,
    private readonly onGameStateChange: (state: GameState) => void = () => {},
    private readonly uiCallbacks: GameUiCallbacks = {},
  ) {
    this.playerProgress = new PlayerProgress(new ProgressStorage(storage));
    this.renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      alpha: false,
      powerPreference: 'high-performance',
    });
    this.renderer.setClearColor(GAME_CONFIG.renderer.clearColor);
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.15;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.shadowMap.autoUpdate = false;
    this.renderer.shadowMap.needsUpdate = true;

    this.cameraManager = new CameraManager();
    this.sceneManager = new SceneManager();
    new LightingManager(this.sceneManager.scene);
    this.stateManager = new GameStateManager();
    this.missionManager = new MissionManager(
      this.playerProgress,
      this.missionEventBus,
      new MissionStorage(storage),
      {
        onSnapshotChange: (snapshot) => this.uiCallbacks.onMissionUpdate?.(snapshot),
        onProfileChange: (profile) => this.uiCallbacks.onProfileChange?.(profile),
      },
    );
    this.playerMovement = new PlayerMovement(this.sceneManager.player);
    const inputSurface = canvas.closest<HTMLElement>('.app-shell') ?? canvas;
    this.obstacleManager = new ObstacleManager(
      this.sceneManager.scene,
      this.collisionManager,
      inputSurface,
      import.meta.env.DEV &&
        new URLSearchParams(window.location.search).get('debugObstacles') === '1',
    );
    this.coinManager = new CoinManager(this.sceneManager.scene, () => {
      this.scoringSystem.collectCoin();
      this.missionEventBus.emit({ type: 'coin-collected', amount: 1 });
      this.uiCallbacks.onAudioEvent?.('coin-collected');
      this.publishRunStats();
    });
    this.playerPhysics = new PlayerPhysics(
      this.sceneManager.player,
      (bounds, output) => this.collisionManager.collectIntersections(bounds, output),
    );
    this.powerUpManager = new PowerUpManager(
      this.sceneManager.scene,
      this.sceneManager.player.getModel(),
      this.collisionManager,
      this.coinManager,
      (event) => {
        if (event === 'power-up-collected') {
          this.missionEventBus.emit({ type: 'powerup-collected', amount: 1 });
        }
        this.uiCallbacks.onAudioEvent?.(event);
      },
      (status) => this.uiCallbacks.onPowerUpStateChange?.(status),
    );
    this.inputManager = new InputManager(
      window,
      this.stateManager,
      this.moveLane,
      this.jump,
      this.slide,
      this.setDepthInput,
    );
    this.touchInputManager = new TouchInputManager(
      inputSurface,
      this.stateManager,
      this.moveLane,
      this.jump,
      this.slide,
    );
    this.collisionDebug =
      import.meta.env.DEV &&
      new URLSearchParams(window.location.search).get('debugCollision') === '1'
        ? new CollisionDebugView(
            this.sceneManager.scene,
            inputSurface,
            this.playerPhysics,
            this.collisionManager,
          )
        : undefined;
    this.unsubscribeStateChange = this.stateManager.subscribe(this.handleGameStateChange);
    this.gameLoop = new GameLoop(
      {
        update: (deltaSeconds) => {
          if (this.stateManager.isPlaying) {
            this.playerMovement.update(deltaSeconds);
            this.obstacleManager.update(
              deltaSeconds,
              this.runningSpeed,
              this.sceneManager.player.getModel().position.z,
            );
            this.playerPhysics.update(deltaSeconds);
            const scoreMultiplier = this.powerUpManager.distanceScoreMultiplier;
            const previousDistance = this.distanceTracker.distanceMeters;
            const distanceMeters = this.distanceTracker.update(
              deltaSeconds,
              this.runningSpeed,
            );
            const gainedDistance = distanceMeters - previousDistance;
            if (gainedDistance > 0) {
              this.uncommittedMissionDistance += gainedDistance;
              if (this.uncommittedMissionDistance >= 5) {
                this.flushMissionDistance();
              }
            }
            const boostedDistance =
              deltaSeconds > 0
                ? gainedDistance *
                  (this.powerUpManager.scoreMultiplierActiveSeconds(deltaSeconds) /
                    deltaSeconds)
                : 0;
            this.scoringSystem.updateDistance(
              distanceMeters,
              scoreMultiplier,
              boostedDistance,
            );
            this.coinManager.update(
              deltaSeconds,
              this.runningSpeed,
              this.sceneManager.player.getModel().position.z,
              this.distanceTracker.distanceMeters,
              this.playerPhysics.hitbox.bounds,
              this.obstacleManager.activeObstacles,
            );
            this.powerUpManager.collectCollisions(this.playerPhysics.collisions);
            this.powerUpManager.update(
              deltaSeconds,
              this.runningSpeed,
              this.playerPhysics.hitbox.bounds,
              this.obstacleManager.activeObstacles,
            );
            this.publishRunStats();
            if (this.obstacleManager.hasCollision(this.playerPhysics.collisions)) {
              if (this.powerUpManager.blockObstacleCollision()) {
                this.obstacleManager.consumeCollisions(this.playerPhysics.collisions);
              } else {
                this.stateManager.setState(GameState.GAME_OVER);
              }
            }
          }
          this.collisionDebug?.update(deltaSeconds);
          if (
            this.sceneManager.update(
              deltaSeconds,
              this.stateManager.state !== GameState.PAUSED &&
                this.stateManager.state !== GameState.GAME_OVER,
            )
          ) {
            this.renderer.shadowMap.needsUpdate = true;
          }
          this.cameraManager.update(deltaSeconds);
        },
        render: () => this.renderer.render(this.sceneManager.scene, this.cameraManager.camera),
      },
      GAME_CONFIG.loop.maxDeltaSeconds,
    );

    this.resizeObserver = new ResizeObserver(this.resize);
    this.resizeObserver.observe(this.canvas.parentElement ?? this.canvas);
  }

  initialize(): void {
    this.resize();
    this.gameLoop.start();
  }

  setGraphicsQuality(quality: GraphicsQuality): void {
    this.graphicsQuality = quality;
    this.resize();
  }

  setPlayerName(name: string): void {
    const profile = this.playerProgress.setDisplayName(name);
    this.uiCallbacks.onProfileChange?.(profile);
  }

  setRunningSpeed(speed: number): void {
    if (!Number.isFinite(speed)) throw new RangeError('Game speed must be finite.');
    this.runningSpeed = THREE.MathUtils.clamp(
      speed,
      -ENVIRONMENT_CONFIG.maxSpeed,
      ENVIRONMENT_CONFIG.maxSpeed,
    );
    this.sceneManager.setRunningSpeed(this.runningSpeed);
  }

  setFollowTarget(target: THREE.Object3D | undefined): void {
    this.cameraManager.setFollowTarget(target);
  }

  setPlayerAnimation(state: AnimationState): void {
    this.sceneManager.setPlayerAnimation(state);
  }

  setPlayerForwardFacing(forward: boolean): void {
    this.sceneManager.setPlayerForwardFacing(forward);
  }

  setGameState(state: GameState): void {
    this.stateManager.setState(state);
  }

  moveLeft(): boolean {
    return this.moveLane('left');
  }

  moveRight(): boolean {
    return this.moveLane('right');
  }

  readonly jump = (): boolean => {
    return this.stateManager.isPlaying && this.playerPhysics.jump();
  };

  readonly slide = (): boolean => {
    return this.stateManager.isPlaying && this.playerPhysics.slide();
  };

  get currentLane(): LaneIndex {
    return this.playerMovement.currentLane;
  }

  get gameState(): GameState {
    return this.stateManager.state;
  }

  dispose(): void {
    if (this.disposed) return;
    this.disposed = true;
    this.gameLoop.stop();
    this.flushMissionDistance();
    this.resizeObserver.disconnect();
    this.inputManager.dispose();
    this.touchInputManager.dispose();
    this.collisionDebug?.dispose();
    this.powerUpManager.dispose();
    this.missionManager.dispose();
    this.coinManager.dispose();
    this.obstacleManager.dispose();
    this.collisionManager.dispose();
    this.unsubscribeStateChange();
    this.stateManager.dispose();
    this.sceneManager.dispose();
    this.renderer.dispose();
  }

  private readonly resize = (): void => {
    const width = this.canvas.clientWidth;
    const height = this.canvas.clientHeight;
    if (width === 0 || height === 0) return;

    const isMobile = window.matchMedia(
      `(max-width: ${GAME_CONFIG.renderer.mobileBreakpoint}px)`,
    ).matches;
    const devicePixelRatio = window.devicePixelRatio || 1;
    const deviceLimit = isMobile
      ? GAME_CONFIG.renderer.mobilePixelRatio
      : GAME_CONFIG.renderer.maxPixelRatio;
    const qualityLimit = GAME_CONFIG.renderer.qualityPixelRatios[this.graphicsQuality];
    const pixelRatio = Math.min(devicePixelRatio, deviceLimit, qualityLimit);

    this.renderer.setPixelRatio(pixelRatio);
    this.renderer.setSize(width, height, false);
    this.cameraManager.resize(width / height);
    this.renderer.render(this.sceneManager.scene, this.cameraManager.camera);
  };

  private readonly moveLane = (direction: LaneDirection): boolean => {
    if (!this.stateManager.isPlaying) return false;
    return this.playerMovement.move(direction);
  };

  private readonly setDepthInput = (direction: DepthDirection): void => {
    if (!this.stateManager.isPlaying) return;
    const speed =
      direction === 'forward'
        ? ENVIRONMENT_CONFIG.forwardSpeed
        : direction === 'backward'
          ? ENVIRONMENT_CONFIG.backwardSpeed
          : ENVIRONMENT_CONFIG.defaultSpeed;
    this.setRunningSpeed(speed);
  };

  private readonly handleGameStateChange = (state: GameState, previous: GameState): void => {
    if (
      (state === GameState.GAME_OVER ||
        state === GameState.READY ||
        state === GameState.MAIN_MENU) &&
      (previous === GameState.PLAYING || previous === GameState.PAUSED)
    ) {
      this.flushMissionDistance();
    }

    this.touchInputManager.setEnabled(state === GameState.PLAYING);

    if (state === GameState.PLAYING) {
      this.setRunningSpeed(ENVIRONMENT_CONFIG.defaultSpeed);
      if (previous !== GameState.PAUSED) {
        this.missionManager.beginRun();
        this.uncommittedMissionDistance = 0;
        this.playerMovement.reset();
        this.playerPhysics.reset();
        this.distanceTracker.reset();
        this.scoringSystem.reset();
        this.runFinalized = false;
        this.obstacleManager.start(this.sceneManager.player.getModel().position.z);
        this.powerUpManager.start();
        this.coinManager.start(
          this.sceneManager.player.getModel().position.z,
          this.obstacleManager.activeObstacles,
        );
        this.publishRunStats(true);
      } else {
        this.playerPhysics.resume();
      }
      this.sceneManager.setPlayerForwardFacing(true);
    } else if (state === GameState.PAUSED) {
      this.setRunningSpeed(0);
    } else if (state === GameState.GAME_OVER) {
      this.setRunningSpeed(0);
      this.obstacleManager.stop(false);
      this.powerUpManager.stop();
      this.coinManager.stop(false);
      this.finalizeRun();
    } else if (state === GameState.READY || state === GameState.MAIN_MENU) {
      this.setRunningSpeed(0);
      this.obstacleManager.stop(true);
      this.powerUpManager.stop();
      this.coinManager.stop(true);
      this.distanceTracker.reset();
      this.scoringSystem.reset();
      this.playerMovement.reset();
      this.sceneManager.player.setPosition(
        PLAYER_CONFIG.defaultLaneX +
          (state === GameState.MAIN_MENU ? PLAYER_CONFIG.menuPreviewXOffset : 0),
        PLAYER_CONFIG.groundY,
        PLAYER_CONFIG.menuPreviewZ,
      );
      this.playerPhysics.reset();
      this.sceneManager.setPlayerForwardFacing(false);
      this.sceneManager.setPlayerAnimation(AnimationState.IDLE);
    }

    this.onGameStateChange(state);
  };

  private publishRunStats(force = false): void {
    const distanceMeters = Math.floor(this.distanceTracker.distanceMeters);
    const scoring = this.scoringSystem.breakdown;
    if (
      !force &&
      distanceMeters === this.lastPublishedDistance &&
      scoring.totalScore === this.lastPublishedScore &&
      scoring.coinCount === this.lastPublishedCoins
    ) {
      return;
    }

    this.lastPublishedDistance = distanceMeters;
    this.lastPublishedScore = scoring.totalScore;
    this.lastPublishedCoins = scoring.coinCount;
    this.uiCallbacks.onRunStatsChange?.({
      distanceMeters,
      coinCount: scoring.coinCount,
      totalScore: scoring.totalScore,
    });
  }

  private finalizeRun(): void {
    if (this.runFinalized) return;
    this.runFinalized = true;
    const score = this.scoringSystem.breakdown;
    const result = this.playerProgress.recordRun({
      distanceMeters: this.distanceTracker.distanceMeters,
      coinCount: score.coinCount,
      distanceScore: score.distanceScore,
      coinBonus: score.coinBonus,
      totalScore: score.totalScore,
      powerUpCount: this.powerUpManager.collectedCount,
    });
    this.missionEventBus.emit({
      type: 'run-completed',
      score: result.summary.totalScore,
      profile: result.profile,
    });
    this.uiCallbacks.onProfileChange?.(result.profile);
    this.uiCallbacks.onRunOver?.(
      result.summary,
      this.missionManager.snapshot.runProgress,
    );
  }

  private flushMissionDistance(): void {
    if (this.uncommittedMissionDistance <= 0) return;
    this.missionEventBus.emit({
      type: 'distance-updated',
      meters: this.uncommittedMissionDistance,
    });
    this.uncommittedMissionDistance = 0;
  }
}
