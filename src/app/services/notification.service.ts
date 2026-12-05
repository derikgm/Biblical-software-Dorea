import { Injectable, signal, WritableSignal } from '@angular/core';

export type NotificationType = 'error' | 'success' | 'info' | 'warning';

export interface Notification {
  id: number;
  message: string;
  type: NotificationType;
  duration?: number; // en ms, undefined = no auto-dismiss
}

@Injectable({
  providedIn: 'root',
})
export class NotificationService {
  private _notifications: WritableSignal<Notification[]> = signal([]);
  private _nextId = 0;

  readonly notifications = this._notifications.asReadonly();

  /**
   * Muestra una notificación de error (roja, auto-dismiss 10s)
   */
  error(message: string, duration = 10000): number {
    return this.show(message, 'error', duration);
  }

  /**
   * Muestra una notificación de éxito (verde, auto-dismiss 5s)
   */
  success(message: string, duration = 5000): number {
    return this.show(message, 'success', duration);
  }

  /**
   * Muestra una notificación informativa (azul, auto-dismiss 5s)
   */
  info(message: string, duration = 5000): number {
    return this.show(message, 'info', duration);
  }

  /**
   * Muestra una notificación de advertencia (amarilla, auto-dismiss 7s)
   */
  warning(message: string, duration = 7000): number {
    return this.show(message, 'warning', duration);
  }

  /**
   * Muestra una notificación genérica
   */
  private show(message: string, type: NotificationType, duration?: number): number {
    const id = ++this._nextId;
    const notification: Notification = { id, message, type, duration };

    this._notifications.update((list) => [...list, notification]);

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
