import { Injectable, inject } from '@angular/core';
import { invoke } from '@tauri-apps/api/core';
import { AppErrorPayload } from '../interfaces/error-interface';
import { NotificationService } from './notification.service';

@Injectable({
  providedIn: 'root',
})
export class IpcService {
  private readonly notificationService = inject(NotificationService);

  /**
   * Invoca un comando Tauri de forma segura con manejo centralizado de errores.
   * Si el comando falla, muestra una notificación de error y re-lanza la excepción.
   *
   * @param command Nombre del comando Tauri a invocar
   * @param args Argumentos para el comando (opcional)
   * @param errorMessage Mensaje personalizado para el error (opcional, por defecto usa el mensaje del error)
   * @param showNotification Si mostrar notificación de error (por defecto true)
   * @returns Promise con el resultado del comando
   */
  async invokeSafe<T>(
    command: string,
    args?: Record<string, unknown>,
    errorMessage?: string,
    showNotification = true,
  ): Promise<T> {
    try {
      return await invoke<T>(command, args);
    } catch (error) {
      // Un error tipado del backend (AppError serializado) se notifica con su
      // payload: el mensaje se localiza al renderizar según el tipo.
      const payload = this.extract_app_error(error);
      const message = errorMessage || this.extractErrorMessage(error);

      if (showNotification) {
        this.notificationService.error(payload ?? message);
      }

      throw error;
    }
  }

  /**
   * Invoca un comando Tauri y muestra notificación de éxito si se proporciona.
   *
   * @param command Nombre del comando Tauri a invocar
   * @param args Argumentos para el comando (opcional)
   * @param successMessage Mensaje de éxito para mostrar (opcional)
   * @returns Promise con el resultado del comando
   */
  async invokeWithSuccess<T>(
    command: string,
    args?: Record<string, unknown>,
    successMessage?: string,
  ): Promise<T> {
    const result = await this.invokeSafe<T>(command, args);
    if (successMessage) {
      this.notificationService.success(successMessage);
    }
    return result;
  }

  /**
   * Invoca un comando Tauri sin mostrar notificación de error automáticamente.
   * Útil cuando el llamador quiere manejar el error de forma personalizada.
   *
   * @param command Nombre del comando Tauri a invocar
   * @param args Argumentos para el comando (opcional)
   * @returns Promise con el resultado del comando
   */
  async invokeSilent<T>(command: string, args?: Record<string, unknown>): Promise<T> {
    return this.invokeSafe<T>(command, args, undefined, false);
  }

  /**
   * Detecta un error tipado del backend (Rust `AppError` serializado).
   */
  private extract_app_error(error: unknown): AppErrorPayload | null {
    if (
      error !== null &&
      typeof error === 'object' &&
      'code' in error &&
      'kind' in error &&
      'context' in error &&
      'detail' in error
    ) {
      return error as AppErrorPayload;
    }

    return null;
  }

  /**
   * Extrae un mensaje legible del error.
   */
  private extractErrorMessage(error: unknown): string {
    const payload = this.extract_app_error(error);
    if (payload) {
      return payload.detail;
    }
    if (error instanceof Error) {
      return error.message;
    }
    if (typeof error === 'string') {
      return error;
    }
    if (error && typeof error === 'object' && 'message' in error) {
      return String((error as { message: unknown }).message);
    }
    return 'Error desconocido';
  }
}
