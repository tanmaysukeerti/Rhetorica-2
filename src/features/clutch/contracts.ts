export type ClutchGraphicsMode = 'high' | 'normal' | 'saver';

export type ClutchPresentationCommand =
  | { type: 'ANSWER_RESOLVED'; correct: boolean }
  | { type: 'RESET_EXCHANGE' }
  | { type: 'SET_QUALITY'; mode: ClutchGraphicsMode }
  | { type: 'SET_REDUCED_MOTION'; enabled: boolean };

export type ClutchEngineEvent =
  | { type: 'READY'; renderer: 'webgl' | 'canvas' }
  | { type: 'PERFORMANCE_SAMPLE'; fps: number }
  | { type: 'FATAL_ERROR'; message: string };

export interface ClutchBridge {
  send: (command: ClutchPresentationCommand) => void;
  emit: (event: ClutchEngineEvent) => void;
  onCommand: (listener: (command: ClutchPresentationCommand) => void) => () => void;
  onEvent: (listener: (event: ClutchEngineEvent) => void) => () => void;
  dispose: () => void;
}

