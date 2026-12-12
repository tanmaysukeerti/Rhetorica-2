import assert from 'node:assert/strict';
import test from 'node:test';
import { createClutchBridge } from './clutchBridge.ts';

test('Clutch bridge dispatches typed commands and engine events independently', () => {
  const bridge = createClutchBridge();
  const commands: string[] = [];
  const events: string[] = [];

  bridge.onCommand((command) => commands.push(command.type));
  bridge.onEvent((event) => events.push(event.type));

  bridge.send({ type: 'ANSWER_RESOLVED', correct: true });
  bridge.emit({ type: 'READY', renderer: 'webgl' });

  assert.deepEqual(commands, ['ANSWER_RESOLVED']);
  assert.deepEqual(events, ['READY']);
});

test('Clutch bridge unsubscribe and dispose release listeners', () => {
  const bridge = createClutchBridge();
  let calls = 0;
  const unsubscribe = bridge.onCommand(() => { calls += 1; });

  bridge.send({ type: 'RESET_EXCHANGE' });
  unsubscribe();
  bridge.send({ type: 'RESET_EXCHANGE' });
  bridge.onCommand(() => { calls += 1; });
  bridge.dispose();
  bridge.send({ type: 'RESET_EXCHANGE' });

  assert.equal(calls, 1);
});
