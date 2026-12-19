use std::{fs, path::Path, path::PathBuf, sync::OnceLock};

use crate::helpers::app_error::AppError;

/// Ruta relativa usada en desarrollo (se conserva `Data/` del proyecto).
pub const DATA_PATH: &str = "./Data";

pub const ENGLISH_LANG: &str = include_str!("../../resources/en.json");
pub const SPANISH_LANG: &str = include_str!("../../resources/es.json");
pub const DEFAULT_SETTINGS: &str = include_str!("../../resources/default_settings.json");
pub const EXAMPLE_NOTE: &str = include_str!("../../resources/example_note.txt");

/// Directorio raíz de datos resuelto en tiempo de ejecución.
/// En `debug` usa `./Data`; en release usa el directorio de datos de la app.
static DATA_DIR: OnceLock<PathBuf> = OnceLock::new();

/// Resuelve y fija el directorio de datos. Debe llamarse una vez al arrancar.
pub fn init_data_dir(app: &tauri::AppHandle) {
    #[cfg(debug_assertions)]
    {
        let _ = app;
        let _ = DATA_DIR.set(PathBuf::from(DATA_PATH));
    }

    #[cfg(not(debug_assertions))]
    {
        use tauri::Manager;

        if let Ok(dir) = app.path().app_data_dir() {
            let _ = DATA_DIR.set(dir);
        }
    }
}

/// Devuelve el directorio raíz de datos (con fallback a `./Data`).
pub fn data_dir() -> PathBuf {
    DATA_DIR
        .get()
        .cloned()
        .unwrap_or_else(|| PathBuf::from(DATA_PATH))
}

#[tauri::command]
pub fn verify_and_create_data_directory() {
    let bible_path = get_bible_path();
    let note_path = get_note_path();
    let language_path = get_language_path();
    let settings_path = get_settings_path();
    let marks_path = get_mark_path();

    if !Path::new(&data_dir()).exists() {
        let _ = fs::create_dir(data_dir());
    }

    if !Path::new(&language_path).exists() {
        let _ = fs::create_dir(&language_path);
    }

    // Los idiomas son recursos de la app: se reescriben en cada arranque para
    // que las instalaciones existentes reciban las claves nuevas (p. ej. el
    // catálogo de mensajes de error).
    let english_file = format!("{}/en.json", language_path);
    let _ = fs::write(english_file, ENGLISH_LANG);

    let spanish_file = format!("{}/es.json", language_path);
    let _ = fs::write(spanish_file, SPANISH_LANG);

    if !Path::new(&note_path).exists() {
        let _ = fs::create_dir(&note_path);
        let _ = fs::write(format!("{}/example_note.txt", note_path), EXAMPLE_NOTE);
    }

    if !Path::new(&bible_path).exists() {
        let _ = fs::create_dir(&bible_path);
    }

    let setting_file_path = format!("{}/settings.json", settings_path);

    if !Path::new(&settings_path).exists() {
        let _ = fs::create_dir(&settings_path);
    }

    if !Path::new(&setting_file_path).exists() {
        let _ = fs::write(setting_file_path, DEFAULT_SETTINGS);
    }

    if !Path::new(&marks_path).exists() {
        let _ = fs::create_dir(&marks_path);
    }
}

pub fn get_bible_path() -> String {
    data_dir().join("biblies").to_string_lossy().to_string()
}

pub fn get_note_path() -> String {
    data_dir().join("notes").to_string_lossy().to_string()
}

pub fn get_language_path() -> String {
    data_dir().join("languages").to_string_lossy().to_string()
}

pub fn get_settings_path() -> String {
    data_dir().join("settings").to_string_lossy().to_string()
}

pub fn get_mark_path() -> String {
    data_dir().join("marks").to_string_lossy().to_string()
}

/// Ruta del catálogo de biblias descargables. Vive en la raíz de datos (no en
/// `biblies/`) para que `get_local_bibles()` no lo confunda con una biblia.
pub fn get_available_bibles_path() -> String {
    data_dir()
        .join("available_bibles.json")
        .to_string_lossy()
        .to_string()
}

/// Ruta del archivo que vincula notas con marcas de biblia.
pub fn get_linked_notes_path() -> String {
    format!("{}/linked_notes.json", get_note_path())
}

/// Valida que una ruta (archivo o carpeta) esté dentro del directorio de notas.
/// Rechaza rutas externas y traversal con `..`.
pub fn validate_note_path(dir: &str) -> Result<(), AppError> {
    let base = get_note_path().replace('\\', "/");
    let target = dir.replace('\\', "/");
    let base_clean = base.trim_end_matches('/');

    let has_traversal = target.split('/').any(|part| part == "..");

    if has_traversal {
        return Err(AppError::path_not_allowed(
            "directory.validate_note_path",
            format!("Ruta no permitida (traversal): {}", dir),
        ));
    }

    if target == base_clean || target.starts_with(&format!("{}/", base_clean)) {
        Ok(())
    } else {
        Err(AppError::path_not_allowed(
            "directory.validate_note_path",
            format!("Ruta no permitida (fuera de notas): {}", dir),
        ))
    }
}

#[cfg(test)]
mod tests {
    use super::validate_note_path;

    #[test]
    fn acepta_rutas_dentro_de_notas() {
        assert!(validate_note_path("./Data/notes").is_ok());
        assert!(validate_note_path("./Data/notes/carpeta/nota.txt").is_ok());
    }

    #[test]
    fn rechaza_traversal() {
        assert!(validate_note_path("./Data/notes/../../etc/passwd").is_err());
        assert!(validate_note_path("../secreto").is_err());
    }

    #[test]
    fn rechaza_rutas_fuera_de_notas() {
        assert!(validate_note_path("./Data/settings/settings.json").is_err());
        assert!(validate_note_path("/etc/passwd").is_err());
    }
}
