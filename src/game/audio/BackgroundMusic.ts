import { GameState } from '../core/GameState';

const BPM = 112;
const STEP_SECONDS = 60 / BPM / 2;
const STEPS_PER_BAR = 8;
const STEPS_PER_LOOP = 32;
const BAR_SECONDS = STEP_SECONDS * STEPS_PER_BAR;
const MASTER_VOLUME = 0.48;
const CHORDS = [
  { bass: 38, pad: [50, 54, 57], melody: [62, 66, 69, 74, 69, 66, 64, 66] },
  { bass: 33, pad: [45, 49, 52], melody: [57, 61, 64, 69, 64, 61, 59, 61] },
  { bass: 35, pad: [47, 50, 54], melody: [59, 62, 66, 71, 66, 62, 61, 62] },
  { bass: 31, pad: [43, 47, 50], melody: [55, 59, 62, 67, 62, 59, 57, 59] },
] as const;

export class BackgroundMusic {
  private context: AudioContext | undefined;
  private masterGain: GainNode | undefined;
  private schedulerId: number | undefined;
  private suspendId: number | undefined;
  private nextStepTime = 0;
  private nextStep = 0;
  private enabled = true;
  private gameState = GameState.MAIN_MENU;
  private disposed = false;
  private warnedAboutAudio = false;

  unlock(): void {
    if (this.disposed) return;
    const context = this.ensureContext();
    if (!context) return;

    if (context.state === 'running') {
      this.refreshPlayback();
      return;
    }

    void context.resume().then(() => {
      this.refreshPlayback();
    }).catch((error: unknown) => {
      this.warn('resume', error);
    });
  }

  setEnabled(enabled: boolean): void {
    this.enabled = enabled;
    this.refreshPlayback();
  }

  setGameState(state: GameState): void {
    this.gameState = state;
    this.refreshPlayback();
  }

  dispose(): void {
    if (this.disposed) return;
    this.disposed = true;
    this.stopScheduler();
    if (this.suspendId !== undefined) window.clearTimeout(this.suspendId);
    if (this.context && this.context.state !== 'closed') {
      void this.context.close().catch((error: unknown) => {
        this.warn('close', error);
      });
    }
  }

  private ensureContext(): AudioContext | undefined {
    if (this.context) return this.context;

    try {
      const context = new window.AudioContext();
      const compressor = context.createDynamicsCompressor();
      const masterGain = context.createGain();
      masterGain.gain.value = 0;
      compressor.threshold.value = -18;
      compressor.knee.value = 18;
      compressor.ratio.value = 3;
      compressor.attack.value = 0.01;
      compressor.release.value = 0.22;
      masterGain.connect(compressor);
      compressor.connect(context.destination);
      this.context = context;
      this.masterGain = masterGain;
      this.nextStepTime = context.currentTime + 0.05;
      return context;
    } catch (error: unknown) {
      this.warn('initialize', error);
      return undefined;
    }
  }

  private refreshPlayback(): void {
    const context = this.context;
    if (!context || !this.masterGain || this.disposed) return;

    if (!this.shouldPlay()) {
      this.stopScheduler();
      this.fadeTo(0);
      this.scheduleSuspend(context);
      return;
    }

    if (this.suspendId !== undefined) {
      window.clearTimeout(this.suspendId);
      this.suspendId = undefined;
    }
    if (context.state !== 'running') {
      void context.resume().then(() => {
        if (this.shouldPlay()) {
          this.startScheduler();
          this.fadeTo(MASTER_VOLUME);
        }
      }).catch((error: unknown) => {
        this.warn('resume', error);
      });
      return;
    }

    this.startScheduler();
    this.fadeTo(MASTER_VOLUME);
  }

  private shouldPlay(): boolean {
    return this.enabled && this.gameState === GameState.PLAYING;
  }

  private startScheduler(): void {
    const context = this.context;
    if (!context || this.schedulerId !== undefined || context.state !== 'running') {
      return;
    }

    if (this.nextStepTime < context.currentTime) {
      const skippedSteps = Math.floor(
        (context.currentTime - this.nextStepTime) / STEP_SECONDS,
      ) + 1;
      this.nextStep = (this.nextStep + skippedSteps) % STEPS_PER_LOOP;
      this.nextStepTime += skippedSteps * STEP_SECONDS;
    }
    this.scheduleAhead();
    this.schedulerId = window.setInterval(this.scheduleAhead, 30);
  }

  private readonly scheduleAhead = (): void => {
    const context = this.context;
    if (!context || context.state !== 'running') return;

    const scheduleUntil = context.currentTime + 0.12;
    while (this.nextStepTime < scheduleUntil) {
      this.scheduleStep(this.nextStep, this.nextStepTime);
      this.nextStep = (this.nextStep + 1) % STEPS_PER_LOOP;
      this.nextStepTime += STEP_SECONDS;
    }
  };

  private scheduleStep(step: number, time: number): void {
    const context = this.context;
    if (!context) return;

    const bar = Math.floor(step / STEPS_PER_BAR);
    const beat = step % STEPS_PER_BAR;
    const chord = CHORDS[bar];
    if (beat === 0) this.schedulePad(chord.pad, time);
    if (beat % 2 === 0) this.scheduleBass(chord.bass, time);
    this.schedulePluck(chord.melody[beat], time);
  }

  private schedulePad(notes: readonly number[], time: number): void {
    for (const note of notes) {
      this.scheduleTone(note, time, BAR_SECONDS, 0.025, 'sine', 0.24);
    }
  }

  private scheduleBass(note: number, time: number): void {
    this.scheduleTone(note, time, STEP_SECONDS * 1.8, 0.13, 'sine', 0.025);
  }

  private schedulePluck(note: number, time: number): void {
    this.scheduleTone(note, time, STEP_SECONDS * 0.9, 0.09, 'triangle', 0.012);
  }

  private scheduleTone(
    midiNote: number,
    startTime: number,
    duration: number,
    volume: number,
    waveform: OscillatorType,
    attack: number,
  ): void {
    const context = this.context;
    const masterGain = this.masterGain;
    if (!context || !masterGain) return;

    const oscillator = context.createOscillator();
    const envelope = context.createGain();
    const stopTime = startTime + duration;
    oscillator.type = waveform;
    oscillator.frequency.value = 440 * 2 ** ((midiNote - 69) / 12);
    envelope.gain.setValueAtTime(0.0001, startTime);
    envelope.gain.linearRampToValueAtTime(volume, startTime + attack);
    envelope.gain.exponentialRampToValueAtTime(0.0001, stopTime);
    oscillator.connect(envelope);
    envelope.connect(masterGain);
    oscillator.onended = () => {
      oscillator.disconnect();
      envelope.disconnect();
    };
    oscillator.start(startTime);
    oscillator.stop(stopTime + 0.02);
  }

  private fadeTo(volume: number): void {
    const context = this.context;
    const gain = this.masterGain?.gain;
    if (!context || !gain) return;

    const now = context.currentTime;
    gain.cancelScheduledValues(now);
    gain.setTargetAtTime(volume, now, 0.16);
  }

  private scheduleSuspend(context: AudioContext): void {
    if (this.suspendId !== undefined || context.state !== 'running') return;
    this.suspendId = window.setTimeout(() => {
      this.suspendId = undefined;
      if (this.shouldPlay() || context.state !== 'running') return;
      this.nextStepTime = context.currentTime + 0.05;
      void context.suspend().catch((error: unknown) => {
        this.warn('suspend', error);
      });
    }, 420);
  }

  private stopScheduler(): void {
    if (this.schedulerId === undefined) return;
    window.clearInterval(this.schedulerId);
    this.schedulerId = undefined;
  }

  private warn(operation: string, error: unknown): void {
    if (this.warnedAboutAudio) return;
    this.warnedAboutAudio = true;
    console.warn(`RUNVERSE background music could not ${operation}.`, error);
  }
}
