import { icon } from '../icons';

export type MobileControlAction = 'left' | 'right' | 'jump' | 'slide';

export class MobileControls {
  private readonly container = document.createElement('div');

  constructor(
    parent: HTMLElement,
    private readonly onAction: (action: MobileControlAction) => void,
  ) {
    this.container.className = 'mobile-controls';
    this.container.hidden = true;
    this.container.setAttribute('role', 'group');
    this.container.setAttribute('aria-label', 'Gameplay controls');
    this.container.innerHTML = `
      <div class="mobile-lane-controls">
        <button class="mobile-control-button mobile-control-left" type="button" data-game-control="left" aria-label="Move left">
          ${icon('arrow')}
        </button>
        <button class="mobile-control-button mobile-control-right" type="button" data-game-control="right" aria-label="Move right">
          ${icon('arrow')}
        </button>
      </div>
      <div class="mobile-action-controls">
        <button class="mobile-control-button mobile-control-jump" type="button" data-game-control="jump" aria-label="Jump">
          ${icon('arrow')}
        </button>
        <button class="mobile-control-button mobile-control-slide" type="button" data-game-control="slide" aria-label="Slide">
          ${icon('arrow')}
        </button>
      </div>`;
    this.container.addEventListener('click', this.handleClick);
    parent.append(this.container);
  }

  setVisible(visible: boolean): void {
    this.container.hidden = !visible;
  }

  dispose(): void {
    this.container.removeEventListener('click', this.handleClick);
    this.container.remove();
  }

  private readonly handleClick = (event: MouseEvent): void => {
    if (!(event.target instanceof Element)) return;
    const button = event.target.closest<HTMLButtonElement>('[data-game-control]');
    const action = button?.dataset.gameControl;
    if (
      action === 'left' ||
      action === 'right' ||
      action === 'jump' ||
      action === 'slide'
    ) {
      this.onAction(action);
    }
  };
}
