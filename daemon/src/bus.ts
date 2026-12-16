import { EventEmitter } from 'node:events';
import type { NotificationName, NotificationPayload } from '@harness/protocol';

/** Typed fan-out of daemon notifications to every connected client. */
export class Bus {
  private readonly em = new EventEmitter();

  constructor() { this.em.setMaxListeners(100); }

  emit<N extends NotificationName>(name: N, payload: NotificationPayload<N>): void {
    this.em.emit('*', name, payload);
    this.em.emit(name, payload);
  }

  on<N extends NotificationName>(name: N, fn: (p: NotificationPayload<N>) => void): () => void {
    this.em.on(name, fn as (...a: unknown[]) => void);
    return () => this.em.off(name, fn as (...a: unknown[]) => void);
  }

  onAny(fn: (name: NotificationName, payload: unknown) => void): () => void {
    this.em.on('*', fn as (...a: unknown[]) => void);
    return () => this.em.off('*', fn as (...a: unknown[]) => void);
  }
}
