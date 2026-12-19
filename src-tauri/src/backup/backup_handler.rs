use serde::{Deserialize, Serialize};
use serde_json::{json, Value};
use std::collections::HashMap;
use std::fs;
use std::path::Path;

use crate::helpers::app_error::AppError;
use crate::helpers::directory_handler::{
    get_linked_notes_path, get_mark_path, get_note_path, validate_note_path,
};
use crate::helpers::file_handler::write_json_atomic;

/// Nota serializada dentro de una copia de seguridad.
#[derive(Deserialize, Serialize, Debug)]
pub struct BackupNote {
    /// Ruta relativa al directorio de notas.
    path: String,
    content: String,
}

/// Copia de seguridad de notas, vínculos nota↔marca y marcas de biblia.
#[derive(Deserialize, Serialize, Debug)]
pub struct Backup {
    version: u32,
    notes: Vec<BackupNote>,
    linked_notes: Value,
    marks: HashMap<String, Value>,
}

/// Exporta las notas, los vínculos y las marcas a un JSON.
#[tauri::command]
pub fn export_data() -> Result<String, AppError> {
    let notes_root = get_note_path();
    let mut notes = Vec::new();

    collect_notes(Path::new(&notes_root), Path::new(&notes_root), &mut notes)?;

    let linked_notes = read_json_or(&get_linked_notes_path(), json!({}))?;
    let marks = read_marks()?;

    let backup = Backup {
        version: 1,
        notes,
        linked_notes,
        marks,
    };

    serde_json::to_string_pretty(&backup).map_err(|e| AppError::from_serde("backup.export_data", e))
}

/// Importa una copia generada por [`export_data`]. Las notas se mezclan con las
/// existentes (se sobrescriben las rutas coincidentes).
#[tauri::command]
pub fn import_data(payload: String) -> Result<bool, AppError> {
    let backup: Backup = serde_json::from_str(&payload)
        .map_err(|e| AppError::from_serde("backup.import_data", e))?;

    if backup.version != 1 {
        return Err(AppError::version_unsupported(
            "backup.import_data",
            format!("Versión de copia no soportada: {}", backup.version),
        ));
    }

    let notes_root = get_note_path();

    for note in &backup.notes {
        if note.path.contains("..") {
            return Err(AppError::path_not_allowed(
                "backup.import_data",
                format!("Ruta no permitida en la copia: {}", note.path),
            ));
        }

        let full_path = format!("{}/{}", notes_root, note.path);

        validate_note_path(&full_path)?;

        if let Some(parent) = Path::new(&full_path).parent() {
            fs::create_dir_all(parent).map_err(|e| AppError::from_io("backup.import_data", e))?;
        }

        fs::write(&full_path, &note.content)
            .map_err(|e| AppError::from_io("backup.import_data", e))?;
    }

    if !backup.linked_notes.is_null() {
        let content = serde_json::to_string(&backup.linked_notes)
            .map_err(|e| AppError::from_serde("backup.import_data", e))?;

        write_json_atomic(&get_linked_notes_path(), &content)?;
    }

    let marks_dir = get_mark_path();

    fs::create_dir_all(&marks_dir).map_err(|e| AppError::from_io("backup.import_data", e))?;

    for (bible, marks) in &backup.marks {
        if !is_safe_bible_name(bible) {
            return Err(AppError::path_not_allowed(
                "backup.import_data",
                format!("Nombre de biblia no permitido: {bible}"),
            ));
        }

        let content = serde_json::to_string(marks)
            .map_err(|e| AppError::from_serde("backup.import_data", e))?;

        write_json_atomic(&format!("{}/{}.json", marks_dir, bible), &content)?;
    }

    Ok(true)
}

fn collect_notes(root: &Path, dir: &Path, notes: &mut Vec<BackupNote>) -> Result<(), AppError> {
    let entries = fs::read_dir(dir).map_err(|e| AppError::from_io("backup.collect_notes", e))?;

    for entry in entries {
        let path = entry
            .map_err(|e| AppError::from_io("backup.collect_notes", e))?
            .path();

        if path.is_dir() {
            collect_notes(root, &path, notes)?;
            continue;
        }

        if path.extension().and_then(|e| e.to_str()) != Some("txt") {
            continue;
        }

        let relative = path
            .strip_prefix(root)
            .map_err(|e| {
                AppError::io(
                    "backup.collect_notes",
                    format!("Error calculando la ruta relativa: {e}"),
                )
            })?
            .to_string_lossy()
            .replace('\\', "/");

        let content =
            fs::read_to_string(&path).map_err(|e| AppError::from_io("backup.collect_notes", e))?;

        notes.push(BackupNote {
            path: relative,
            content,
        });
    }

    Ok(())
}

fn read_json_or(path: &str, fallback: Value) -> Result<Value, AppError> {
    if !Path::new(path).exists() {
        return Ok(fallback);
    }

    let content =
        fs::read_to_string(path).map_err(|e| AppError::from_io("backup.read_json_or", e))?;

    serde_json::from_str(&content).map_err(|e| AppError::from_serde("backup.read_json_or", e))
}

fn read_marks() -> Result<HashMap<String, Value>, AppError> {
    let marks_dir = get_mark_path();
    let mut marks = HashMap::new();

    if !Path::new(&marks_dir).exists() {
        return Ok(marks);
    }

    let entries =
        fs::read_dir(&marks_dir).map_err(|e| AppError::from_io("backup.read_marks", e))?;

    for entry in entries {
        let path = entry
            .map_err(|e| AppError::from_io("backup.read_marks", e))?
            .path();

        if path.extension().and_then(|e| e.to_str()) != Some("json") {
            continue;
        }

        let Some(bible) = path.file_stem().and_then(|s| s.to_str()) else {
            continue;
        };

        let content = fs::read_to_string(&path)
            .map_err(|e| AppError::from_io(&format!("backup.read_marks[{bible}]"), e))?;

        let value = serde_json::from_str(&content)
            .map_err(|e| AppError::from_serde(&format!("backup.read_marks[{bible}]"), e))?;

        marks.insert(bible.to_string(), value);
    }

    Ok(marks)
}

/// Evita rutas arbitrarias al construir el archivo de marcas.
fn is_safe_bible_name(name: &str) -> bool {
    !name.is_empty()
        && name
            .chars()
            .all(|c| c.is_ascii_alphanumeric() || c == '-' || c == '_')
}

#[cfg(test)]
mod tests {
    use super::is_safe_bible_name;

    #[test]
    fn acepta_abreviaturas_de_biblia_seguras() {
        assert!(is_safe_bible_name("RVR1960"));
        assert!(is_safe_bible_name("nvi-es"));
        assert!(is_safe_bible_name("bible_1"));
    }

    #[test]
    fn rechaza_rutas_en_el_nombre_de_biblia() {
        assert!(!is_safe_bible_name("../settings"));
        assert!(!is_safe_bible_name("a/b"));
        assert!(!is_safe_bible_name(""));
    }
}
