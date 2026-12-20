export interface GameLoopCallbacks {
  update: (deltaSeconds: number) => void;
  render: () => void;
}

export class GameLoop {
  private animationFrameId: number | undefined;
  private previousTime = 0;
  private running = false;

  constructor(private readonly callbacks: GameLoopCallbacks, private readonly maxDeltaSeconds: number) {}

  start(): void {
    if (this.running) return;
    this.running = true;
    this.previousTime = 0;
    this.animationFrameId = requestAnimationFrame(this.tick);
  }

  stop(): void {
    if (!this.running) return;
    this.running = false;
    if (this.animationFrameId !== undefined) cancelAnimationFrame(this.animationFrameId);
    this.animationFrameId = undefined;
  }

  private readonly tick = (time: number): void => {
    if (!this.running) return;

    const deltaSeconds =
      this.previousTime === 0
        ? 0
        : Math.min((time - this.previousTime) / 1000, this.maxDeltaSeconds);
    this.previousTime = time;

    this.callbacks.update(deltaSeconds);
    this.callbacks.render();
    this.animationFrameId = requestAnimationFrame(this.tick);
  };
}
