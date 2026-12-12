export function microphoneError(error: unknown): string {
  const name = error && typeof error === 'object' && 'name' in error ? error.name : '';
  if (name === 'NotAllowedError' || name === 'SecurityError' || name === 'PermissionDeniedError') {
    return 'Microphone access is blocked. In your browser’s site settings, allow the microphone for Rhetorica, then try again.';
  }
  if (name === 'NotFoundError' || name === 'DevicesNotFoundError') {
    return 'No microphone was found. Connect one or select an input device in your system settings, then try again.';
  }
  if (name === 'NotReadableError' || name === 'TrackStartError' || name === 'AbortError') {
    return 'Your microphone couldn’t start. Check your system’s microphone permissions and close other apps using it, then try again.';
  }
  return 'This browser couldn’t start the recorder. Try opening Rhetorica in a regular browser tab.';
}
