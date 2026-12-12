export interface OrderedSaveQueue {
  enqueue(task: () => Promise<void>): Promise<void>;
  flush(): Promise<void>;
}

// A rejected write must be reported to its caller without poisoning the tail;
// later snapshots still run in the exact order they were committed locally.
export function createOrderedSaveQueue(): OrderedSaveQueue {
  let tail: Promise<void> = Promise.resolve();

  return {
    enqueue(task) {
      const run = tail.catch(() => undefined).then(task);
      tail = run.catch(() => undefined);
      return run;
    },
    flush() {
      return tail;
    },
  };
}
