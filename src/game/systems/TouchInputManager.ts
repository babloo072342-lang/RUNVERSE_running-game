import { GameState, GameStateManager } from '../core/GameState';
import { TOUCH_CONFIG, type LaneDirection } from '../config/MovementConfig';

export class TouchInputManager {
  private readonly previousTouchAction: string;
  private activePointerId: number | undefined;
  private startX = 0;
  private startY = 0;
  private startTime = 0;
  private enabled = false;

  constructor(
    private readonly element: HTMLElement,
    private readonly gameState: GameStateManager,
    private readonly onLaneInput: (direction: LaneDirection) => void,
    private readonly onJump: () => void,
    private readonly onSlide: () => void,
  ) {
    this.previousTouchAction = this.element.style.touchAction;
    this.element.addEventListener('pointerdown', this.handlePointerDown);
    this.element.addEventListener('pointermove', this.handlePointerMove);
    this.element.addEventListener('pointerup', this.handlePointerUp);
    this.element.addEventListener('pointercancel', this.handlePointerCancel);
    this.element.addEventListener('lostpointercapture', this.handlePointerCancel);
  }

  setEnabled(enabled: boolean): void {
    this.enabled = enabled;
    this.element.style.touchAction = enabled ? 'none' : this.previousTouchAction;
    if (!enabled) this.activePointerId = undefined;
  }

  dispose(): void {
    this.setEnabled(false);
    this.element.removeEventListener('pointerdown', this.handlePointerDown);
    this.element.removeEventListener('pointermove', this.handlePointerMove);
    this.element.removeEventListener('pointerup', this.handlePointerUp);
    this.element.removeEventListener('pointercancel', this.handlePointerCancel);
    this.element.removeEventListener('lostpointercapture', this.handlePointerCancel);
  }

  private readonly handlePointerDown = (event: PointerEvent): void => {
    if (
      !this.enabled ||
      this.gameState.state !== GameState.PLAYING ||
      !event.isPrimary ||
      (event.pointerType !== 'touch' && event.pointerType !== 'pen') ||
      (event.target instanceof Element &&
        event.target.closest('button, a, input, textarea, select, [data-no-swipe]') !== null)
    ) {
      return;
    }

    this.activePointerId = event.pointerId;
    this.startX = event.clientX;
    this.startY = event.clientY;
    this.startTime = event.timeStamp;
    if (event.cancelable) event.preventDefault();
    this.element.setPointerCapture(event.pointerId);
  };

  private readonly handlePointerMove = (event: PointerEvent): void => {
    if (!this.enabled || event.pointerId !== this.activePointerId) return;
    if (event.cancelable) event.preventDefault();
  };

  private readonly handlePointerUp = (event: PointerEvent): void => {
    if (!this.enabled || event.pointerId !== this.activePointerId) return;

    const deltaX = event.clientX - this.startX;
    const deltaY = event.clientY - this.startY;
    const duration = event.timeStamp - this.startTime;
    this.activePointerId = undefined;
    if (event.cancelable) event.preventDefault();

    if (duration < 0 || duration > TOUCH_CONFIG.maximumGestureDuration) return;
    const absX = Math.abs(deltaX);
    const absY = Math.abs(deltaY);
    if (
      absX >= TOUCH_CONFIG.minimumSwipeDistance &&
      absX > absY * TOUCH_CONFIG.horizontalDominanceRatio
    ) {
      this.onLaneInput(deltaX < 0 ? 'left' : 'right');
    } else if (
      absY >= TOUCH_CONFIG.minimumSwipeDistance &&
      absY > absX * TOUCH_CONFIG.verticalDominanceRatio
    ) {
      if (deltaY < 0) this.onJump();
      else this.onSlide();
    }
  };

  private readonly handlePointerCancel = (event: PointerEvent): void => {
    if (event.pointerId === this.activePointerId) this.activePointerId = undefined;
  };
}
