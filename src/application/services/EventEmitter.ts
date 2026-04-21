export const MAX_LISTENERS_PER_EVENT = 100;
export const DEFAULT_PRIORITY = 0;

export type EventMap = Record<string, unknown[]>;

export interface ListenerOptions {
  priority?: number;
  once?: boolean;
}

interface ListenerEntry<Args extends unknown[]> {
  handler: (...args: Args) => void;
  priority: number;
  once: boolean;
  seq: number;
}

export class TypedEventEmitter<Events extends EventMap> {
  private listeners: Map<keyof Events, ListenerEntry<unknown[]>[]> = new Map();
  private seqCounter = 0;

  private validateEvent(event: unknown): void {
    if (typeof event !== "string") {
      throw new TypeError("event must be a string");
    }
  }

  private validateHandler(handler: unknown): void {
    if (typeof handler !== "function") {
      throw new TypeError("handler must be a function");
    }
  }

  private validateOptions(opts?: ListenerOptions): void {
    if (opts && opts.priority !== undefined) {
      if (typeof opts.priority !== "number" || !Number.isFinite(opts.priority)) {
        throw new TypeError("priority must be a finite number");
      }
    }
  }

  on<K extends keyof Events>(
    event: K,
    handler: (...args: Events[K]) => void,
    opts?: ListenerOptions
  ): () => void {
    this.validateEvent(event);
    this.validateHandler(handler);
    this.validateOptions(opts);

    const priority = opts?.priority ?? DEFAULT_PRIORITY;
    const once = opts?.once ?? false;

    let arr = this.listeners.get(event);
    if (!arr) {
      arr = [];
      this.listeners.set(event, arr);
    }

    if (arr.length >= MAX_LISTENERS_PER_EVENT) {
      throw new TypeError(
        `Maximum listeners (${MAX_LISTENERS_PER_EVENT}) exceeded for event "${String(event)}"`
      );
    }

    const entry: ListenerEntry<unknown[]> = {
      handler: handler as (...args: unknown[]) => void,
      priority,
      once,
      seq: this.seqCounter++,
    };
    arr.push(entry);
    // Stable sort: priority DESC, then seq ASC
    arr.sort((a, b) => {
      if (b.priority !== a.priority) return b.priority - a.priority;
      return a.seq - b.seq;
    });

    return () => this.off(event, handler);
  }

  once<K extends keyof Events>(
    event: K,
    handler: (...args: Events[K]) => void,
    opts?: Omit<ListenerOptions, "once">
  ): () => void {
    return this.on(event, handler, { ...opts, once: true });
  }

  off<K extends keyof Events>(
    event: K,
    handler: (...args: Events[K]) => void
  ): void {
    this.validateEvent(event);
    this.validateHandler(handler);

    const arr = this.listeners.get(event);
    if (!arr) return;
    const idx = arr.findIndex((e) => e.handler === handler);
    if (idx === -1) return;
    arr.splice(idx, 1);
    if (arr.length === 0) {
      this.listeners.delete(event);
    }
  }

  emit<K extends keyof Events>(event: K, ...args: Events[K]): number {
    this.validateEvent(event);

    const arr = this.listeners.get(event);
    if (!arr || arr.length === 0) return 0;

    // Snapshot to avoid mutation issues during iteration
    const snapshot = arr.slice();

    // Remove `once` handlers BEFORE invoking to prevent re-entrancy
    const onceEntries = snapshot.filter((e) => e.once);
    for (const e of onceEntries) {
      const idx = arr.indexOf(e);
      if (idx !== -1) arr.splice(idx, 1);
    }
    if (arr.length === 0) {
      this.listeners.delete(event);
    }

    let count = 0;
    for (const entry of snapshot) {
      try {
        entry.handler(...args);
        count++;
      } catch (err) {
        console.error(
          `Error in handler for event "${String(event)}":`,
          err
        );
      }
    }
    return count;
  }

  listener_count<K extends keyof Events>(event: K): number {
    this.validateEvent(event);
    const arr = this.listeners.get(event);
    return arr ? arr.length : 0;
  }

  clear<K extends keyof Events>(event?: K): void {
    if (event === undefined) {
      this.listeners.clear();
      return;
    }
    this.validateEvent(event);
    this.listeners.delete(event);
  }
}
