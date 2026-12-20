import { GameState, GameStateManager } from '../core/GameState';
import type { DepthDirection, LaneDirection } from '../config/MovementConfig';

export class InputManager {
  private readonly forwardKeys = new Set<string>();
  private readonly backwardKeys = new Set<string>();

  constructor(
    private readonly target: Window,
    private readonly gameState: GameStateManager,
    private readonly onLaneInput: (direction: LaneDirection) => void,
    private readonly onJump: () => void,
    private readonly onSlide: () => void,
    private readonly onDepthInput: (direction: DepthDirection) => void,
  ) {
    this.target.addEventListener('keydown', this.handleKeyDown, true);
    this.target.addEventListener('keyup', this.handleKeyUp, true);
    this.target.addEventListener('blur', this.handleBlur);
  }

  dispose(): void {
    this.target.removeEventListener('keydown', this.handleKeyDown, true);
    this.target.removeEventListener('keyup', this.handleKeyUp, true);
    this.target.removeEventListener('blur', this.handleBlur);
    this.resetDepthInput();
  }

  private readonly handleKeyDown = (event: KeyboardEvent): void => {
    const key = event.key.toLowerCase();
    const pauseKey = key === 'escape' || key === 'p';
    const state = this.gameState.state;

    if (pauseKey && (state === GameState.PLAYING || state === GameState.PAUSED)) {
      event.preventDefault();
      event.stopPropagation();
      if (!event.repeat) this.gameState.togglePause();
      return;
    }

    if (state !== GameState.PLAYING) return;

    let direction: LaneDirection | undefined;
    if (key === 'arrowleft' || key === 'a') direction = 'left';
    else if (key === 'arrowright' || key === 'd') direction = 'right';

    const depthDirection =
      key === 'w' ? 'forward' : key === 's' ? 'backward' : undefined;
    const jump =
      key === ' ' || key === 'space' || event.code === 'Space' || key === 'arrowup';
    const slide = key === 'shift' || key === 'arrowdown';
    if (!direction && !depthDirection && !jump && !slide) return;

    event.preventDefault();
    event.stopPropagation();
    if (event.repeat) return;
    if (direction) this.onLaneInput(direction);
    else if (depthDirection) {
      (depthDirection === 'forward' ? this.forwardKeys : this.backwardKeys).add(key);
      this.updateDepthInput();
    }
    else if (jump) this.onJump();
    else this.onSlide();
  };

  private readonly handleKeyUp = (event: KeyboardEvent): void => {
    const key = event.key.toLowerCase();
    const isForwardKey = key === 'w';
    const isBackwardKey = key === 's';
    if (!isForwardKey && !isBackwardKey) return;

    event.preventDefault();
    event.stopPropagation();
    (isForwardKey ? this.forwardKeys : this.backwardKeys).delete(key);
    this.updateDepthInput();
  };

  private readonly handleBlur = (): void => {
    this.resetDepthInput();
  };

  private updateDepthInput(): void {
    const direction =
      this.forwardKeys.size > 0 && this.backwardKeys.size === 0
        ? 'forward'
        : this.backwardKeys.size > 0 && this.forwardKeys.size === 0
          ? 'backward'
          : 'neutral';
    this.onDepthInput(direction);
  }

  private resetDepthInput(): void {
    this.forwardKeys.clear();
    this.backwardKeys.clear();
    this.onDepthInput('neutral');
  }
}
