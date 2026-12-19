use serde::Serialize;
use std::fmt;

/// Tipos de error compartidos con el frontend.
///
/// Se serializan en `snake_case`; el frontend traduce cada tipo con la clave
/// `errors.<kind>` del idioma activo (ver `resources/en.json` / `es.json`).
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize)]
#[serde(rename_all = "snake_case")]
pub enum ErrorKind {
    /// El archivo o recurso solicitado no existe (código 1).
    NotFound,
    /// JSON malformado: sintaxis o fin de archivo (código 2).
    JsonFormat,
    /// JSON válido pero con una estructura desconocida (código 3).
    InvalidFormat,
    /// Error de lectura o escritura distinto de "no encontrado" (código 4).
    Io,
    /// Ruta fuera de los directorios permitidos o con traversal (código 5).
    PathNotAllowed,
    /// Versión de copia de seguridad no soportada (código 6).
    VersionUnsupported,
}

// El frontend añade dos tipos propios que Rust no construye: `network` (7,
// fallos de `fetch` al descargar biblias) y `unknown` (99, guardas de lógica
// interna). Ver `interfaces/error-interface.ts`.

impl ErrorKind {
    /// Código numérico estable que recibe el frontend.
    pub fn code(self) -> u16 {
        match self {
            ErrorKind::NotFound => 1,
            ErrorKind::JsonFormat => 2,
            ErrorKind::InvalidFormat => 3,
            ErrorKind::Io => 4,
            ErrorKind::PathNotAllowed => 5,
            ErrorKind::VersionUnsupported => 6,
        }
    }
}

/// Error tipado de los comandos Tauri.
///
/// Tauri lo serializa tal cual hacia el frontend: `IpcService` lo detecta y
/// muestra una notificación localizada por `kind`, con `context` (dónde
/// ocurrió) y `detail` (el detalle técnico original) como línea secundaria.
#[derive(Debug, Clone, PartialEq, Serialize)]
pub struct AppError {
    /// Código numérico estable (ver [`ErrorKind::code`]).
    pub code: u16,
    /// Tipo de error.
    pub kind: ErrorKind,
    /// Dónde ocurrió, en formato `modulo.funcion`.
    pub context: String,
    /// Detalle técnico original del error.
    pub detail: String,
}

impl AppError {
    pub fn new(kind: ErrorKind, context: &str, detail: impl Into<String>) -> Self {
        Self {
            code: kind.code(),
            kind,
            context: context.to_string(),
            detail: detail.into(),
        }
    }

    pub fn io(context: &str, detail: impl Into<String>) -> Self {
        Self::new(ErrorKind::Io, context, detail)
    }

    pub fn path_not_allowed(context: &str, detail: impl Into<String>) -> Self {
        Self::new(ErrorKind::PathNotAllowed, context, detail)
    }

    pub fn version_unsupported(context: &str, detail: impl Into<String>) -> Self {
        Self::new(ErrorKind::VersionUnsupported, context, detail)
    }

    /// Convierte un error de E/S: `NotFound` si el archivo no existe, `Io`
    /// en cualquier otro caso (permisos, disco...).
    pub fn from_io(context: &str, error: std::io::Error) -> Self {
        let kind = if error.kind() == std::io::ErrorKind::NotFound {
            ErrorKind::NotFound
        } else {
            ErrorKind::Io
        };

        Self::new(kind, context, error.to_string())
    }

    /// Convierte un error de serde_json: sintaxis o EOF → `JsonFormat`
    /// (JSON malformado); datos → `InvalidFormat` (JSON válido pero con una
    /// estructura desconocida, p. ej. una biblia en un formato que no es).
    pub fn from_serde(context: &str, error: serde_json::Error) -> Self {
        use serde_json::error::Category;

        let kind = match error.classify() {
            Category::Syntax | Category::Eof => ErrorKind::JsonFormat,
            Category::Data => ErrorKind::InvalidFormat,
            Category::Io => ErrorKind::Io,
        };

        Self::new(kind, context, error.to_string())
    }
}

impl fmt::Display for AppError {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        write!(f, "{:?} en {}: {}", self.kind, self.context, self.detail)
    }
}

#[cfg(test)]
mod tests {
    use super::{AppError, ErrorKind};

    #[test]
    fn asigna_codigos_estables_a_cada_tipo() {
        assert_eq!(ErrorKind::NotFound.code(), 1);
        assert_eq!(ErrorKind::JsonFormat.code(), 2);
        assert_eq!(ErrorKind::InvalidFormat.code(), 3);
        assert_eq!(ErrorKind::Io.code(), 4);
        assert_eq!(ErrorKind::PathNotAllowed.code(), 5);
        assert_eq!(ErrorKind::VersionUnsupported.code(), 6);
    }

    #[test]
    fn serializa_con_la_forma_que_espera_el_frontend() {
        let error = AppError::new(
            ErrorKind::NotFound,
            "bible.get_all_bible",
            "No such file or directory",
        );
        let value = serde_json::to_value(&error).expect("AppError debe serializar");

        assert_eq!(value["code"], 1);
        assert_eq!(value["kind"], "not_found");
        assert_eq!(value["context"], "bible.get_all_bible");
        assert_eq!(value["detail"], "No such file or directory");
    }

    #[test]
    fn from_serde_distingue_sintaxis_de_estructura() {
        let syntax = serde_json::from_str::<serde_json::Value>("{ no es json").unwrap_err();
        assert_eq!(
            AppError::from_serde("ctx", syntax).kind,
            ErrorKind::JsonFormat
        );

        let eof = serde_json::from_str::<serde_json::Value>("{\"a\":").unwrap_err();
        assert_eq!(AppError::from_serde("ctx", eof).kind, ErrorKind::JsonFormat);

        let data = serde_json::from_str::<u32>("\"texto\"").unwrap_err();
        let error = AppError::from_serde("ctx", data);
        assert_eq!(error.kind, ErrorKind::InvalidFormat);
        assert_eq!(error.code, 3);
    }

    #[test]
    fn from_io_detecta_archivo_inexistente() {
        let not_found = std::io::Error::from(std::io::ErrorKind::NotFound);
        let error = AppError::from_io("ctx", not_found);
        assert_eq!(error.kind, ErrorKind::NotFound);
        assert_eq!(error.code, 1);

        let denied = std::io::Error::from(std::io::ErrorKind::PermissionDenied);
        assert_eq!(AppError::from_io("ctx", denied).kind, ErrorKind::Io);
    }
}
