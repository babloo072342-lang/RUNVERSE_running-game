export class PauseOverlay {
  private readonly container = document.createElement('div');
  private readonly resumeButton: HTMLButtonElement;

  constructor(parent: HTMLElement, private readonly onResume: () => void) {
    this.container.className = 'pause-overlay';
    this.container.hidden = true;
    this.container.setAttribute('role', 'dialog');
    this.container.setAttribute('aria-modal', 'true');
    this.container.setAttribute('aria-label', 'Game paused');
    this.container.innerHTML = `
      <div class="pause-card">
        <div class="pause-kicker">RUNVERSE</div>
        <h2>RUN PAUSED</h2>
        <p>Your run is paused right where you left it. Press P or Escape to resume.</p>
        <button class="pause-resume-button" type="button" data-pause-resume>RESUME RUN</button>
      </div>`;
    const resumeButton = this.container.querySelector<HTMLButtonElement>('[data-pause-resume]');
    if (!resumeButton) throw new Error('RUNVERSE pause overlay is missing its resume button.');
    this.resumeButton = resumeButton;
    this.container.addEventListener('click', this.handleClick);
    parent.append(this.container);
  }

  setVisible(visible: boolean): void {
    this.container.hidden = !visible;
    if (visible) this.resumeButton.focus({ preventScroll: true });
  }

  dispose(): void {
    this.container.removeEventListener('click', this.handleClick);
    this.container.remove();
  }

  private readonly handleClick = (event: MouseEvent): void => {
    if (!(event.target instanceof Element)) return;
    if (event.target.closest('[data-pause-resume]')) this.onResume();
  };
}
