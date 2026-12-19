use std::fs;

use crate::helpers::app_error::AppError;

/// Escribe contenido en un archivo de forma atómica.
///
/// El contenido se escribe primero en un archivo temporal (`<ruta>.tmp`) y luego
/// se renombra sobre el destino. Así, si el proceso se interrumpe a mitad de
/// escritura, el archivo original queda intacto en lugar de quedar truncado.
pub fn write_json_atomic(path: &str, content: &str) -> Result<(), AppError> {
    let tmp_path = format!("{}.tmp", path);

    fs::write(&tmp_path, content).map_err(|e| AppError::from_io("file.write_json_atomic", e))?;

    fs::rename(&tmp_path, path).map_err(|e| AppError::from_io("file.write_json_atomic", e))?;

    Ok(())
}
