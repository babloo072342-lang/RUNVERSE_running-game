import type { MissionEvent } from './Mission';

export class MissionEventBus {
  private readonly listeners = new Set<(event: MissionEvent) => void>();

  subscribe(listener: (event: MissionEvent) => void): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  emit(event: MissionEvent): void {
    for (const listener of this.listeners) listener(event);
  }
}
