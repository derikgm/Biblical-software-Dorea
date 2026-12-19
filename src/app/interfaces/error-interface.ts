/// Tipos de error del catálogo compartido con el backend (Rust `ErrorKind`).
///
/// Los tipos 1-6 los construye Rust (`src-tauri/src/helpers/app_error.rs`);
/// `network` (7) y `unknown` (99) los construye solo el frontend.
export type ErrorKind =
  | 'not_found'
  | 'json_format'
  | 'invalid_format'
  | 'io'
  | 'path_not_allowed'
  | 'version_unsupported'
  | 'network'
  | 'unknown';

/// Error tipado que devuelve el backend (Rust `AppError` serializado).
///
/// `IpcService` lo detecta en la rechazada del `invoke` y lo pasa a
/// `NotificationService`; el mensaje se localiza al renderizar con la clave
/// `errors.<kind>` del idioma activo.
export interface AppErrorPayload {
  // Código numérico estable del tipo (1-6 backend, 7/99 frontend).
  code: number;
  kind: ErrorKind;
  // Dónde ocurrió, en formato `modulo.funcion`.
  context: string;
  // Detalle técnico original del error.
  detail: string;
}
