import type {
  ClutchBridge,
  ClutchEngineEvent,
  ClutchPresentationCommand,
} from '../contracts.ts';

export function createClutchBridge(): ClutchBridge {
  const commandListeners = new Set<(command: ClutchPresentationCommand) => void>();
  const eventListeners = new Set<(event: ClutchEngineEvent) => void>();

  return {
    send(command) {
      commandListeners.forEach((listener) => listener(command));
    },
    emit(event) {
      eventListeners.forEach((listener) => listener(event));
    },
    onCommand(listener) {
      commandListeners.add(listener);
      return () => commandListeners.delete(listener);
    },
    onEvent(listener) {
      eventListeners.add(listener);
      return () => eventListeners.delete(listener);
    },
    dispose() {
      commandListeners.clear();
      eventListeners.clear();
    },
  };
}
