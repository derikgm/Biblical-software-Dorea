import { Injectable, signal, WritableSignal } from '@angular/core';
import { AppErrorPayload } from '../interfaces/error-interface';

export type NotificationType = 'error' | 'success' | 'info' | 'warning';

export interface Notification {
  id: number;
  message: string;
  type: NotificationType;
  duration?: number; // en ms, undefined = no auto-dismiss
  // Error tipado del backend: el mensaje se localiza al renderizar con
  // `errors.<kind>` del idioma activo (ver `NotificationComponent`).
  error?: AppErrorPayload;
}

/// Máximo de notificaciones visibles a la vez; la más antigua se descarta.
const MAX_VISIBLE = 5;

/// Duración por defecto de todas las notificaciones (ms).
const DEFAULT_DURATION = 5000;

@Injectable({
  providedIn: 'root',
})
export class NotificationService {
  private _notifications: WritableSignal<Notification[]> = signal([]);
  private _nextId = 0;

  readonly notifications = this._notifications.asReadonly();

  /**
   * Muestra una notificación de error (roja, auto-dismiss 5s).
   * Acepta un mensaje ya escrito o un error tipado del backend
   * (`AppErrorPayload`), cuyo mensaje se localiza al renderizar.
   */
  error(message: string | AppErrorPayload, duration = DEFAULT_DURATION): number {
    const payload = typeof message === 'object' ? message : undefined;
    const text = typeof message === 'string' ? message : message.detail;
    return this.show(text, 'error', duration, payload);
  }

  /**
   * Muestra una notificación de éxito (verde, auto-dismiss 5s)
   */
  success(message: string, duration = DEFAULT_DURATION): number {
    return this.show(message, 'success', duration);
  }

  /**
   * Muestra una notificación informativa (azul, auto-dismiss 5s)
   */
  info(message: string, duration = DEFAULT_DURATION): number {
    return this.show(message, 'info', duration);
  }

  /**
   * Muestra una notificación de advertencia (amarilla, auto-dismiss 5s)
   */
  warning(message: string, duration = DEFAULT_DURATION): number {
    return this.show(message, 'warning', duration);
  }

  /**
   * Muestra una notificación genérica
   */
  private show(
    message: string,
    type: NotificationType,
    duration?: number,
    error?: AppErrorPayload,
  ): number {
    const id = ++this._nextId;
    const notification: Notification = { id, message, type, duration, error };

    // La más nueva se apila ARRIBA de las anteriores; si supera el tope se
    // descarta la más antigua (la última de la lista).
    this._notifications.update((list) => [notification, ...list].slice(0, MAX_VISIBLE));

    if (duration !== undefined && duration > 0) {
      setTimeout(() => this.dismiss(id), duration);
    }

    return id;
  }

  /**
   * Cierra una notificación específica por su ID
   */
  dismiss(id: number): void {
    this._notifications.update((list) => list.filter((n) => n.id !== id));
  }

  /**
   * Cierra todas las notificaciones
   */
  clear(): void {
    this._notifications.set([]);
  }
}
