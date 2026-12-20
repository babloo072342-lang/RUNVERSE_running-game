export class LoadingScreen {
  constructor(
    private readonly screen: HTMLElement | null,
    private readonly worldStatusLabel: HTMLElement | null,
  ) {
    if (!screen) throw new Error('RUNVERSE loading screen could not be found.');
  }

  update(progress: number, label: string): void {
    const clampedProgress = Math.max(0, Math.min(100, progress));
    const progressBar = document.querySelector<HTMLElement>('#loading-progress');
    const progressLabel = document.querySelector<HTMLElement>('#loading-percent');
    const progressTrack = this.screen?.querySelector<HTMLElement>('[role="progressbar"]');
    if (progressBar) progressBar.style.width = `${clampedProgress}%`;
    if (progressLabel) progressLabel.textContent = `${String(clampedProgress).padStart(2, '0')}%`;
    progressTrack?.setAttribute('aria-valuenow', String(clampedProgress));

    const loadingLabel = document.querySelector<HTMLElement>('#loading-label');
    if (loadingLabel?.firstChild) loadingLabel.firstChild.textContent = `${label} `;
    if (this.worldStatusLabel) this.worldStatusLabel.textContent = label;
  }

  complete(): void {
    if (!this.screen) return;
    this.screen.classList.add('is-complete');
    this.worldStatusLabel?.setAttribute('data-state', 'ready');
    this.worldStatusLabel?.parentElement?.setAttribute('data-state', 'ready');
    if (this.worldStatusLabel) this.worldStatusLabel.textContent = 'Your world is ready';
  }

  fail(): void {
    this.screen?.classList.add('is-failed');
    if (this.worldStatusLabel) {
      this.worldStatusLabel.textContent = 'Unable to prepare your world';
      this.worldStatusLabel.setAttribute('data-state', 'error');
      this.worldStatusLabel.parentElement?.setAttribute('data-state', 'error');
    }
  }
}
