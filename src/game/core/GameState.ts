export enum GameState {
  MAIN_MENU = 'main-menu',
  READY = 'ready',
  PLAYING = 'playing',
  PAUSED = 'paused',
  GAME_OVER = 'game-over',
}

export type GameStateListener = (state: GameState, previous: GameState) => void;

export class GameStateManager {
  private current = GameState.MAIN_MENU;
  private readonly listeners = new Set<GameStateListener>();

  get state(): GameState {
    return this.current;
  }

  get isPlaying(): boolean {
    return this.current === GameState.PLAYING;
  }

  setState(state: GameState): void {
    if (state === this.current) return;
    const previous = this.current;
    this.current = state;
    for (const listener of this.listeners) listener(state, previous);
  }

  togglePause(): boolean {
    if (this.current === GameState.PLAYING) {
      this.setState(GameState.PAUSED);
      return true;
    }
    if (this.current === GameState.PAUSED) {
      this.setState(GameState.PLAYING);
      return true;
    }
    return false;
  }

  subscribe(listener: GameStateListener): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  dispose(): void {
    this.listeners.clear();
  }
}
