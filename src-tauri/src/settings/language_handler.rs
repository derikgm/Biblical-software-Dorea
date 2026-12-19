use std::collections::HashMap;
use std::fs;

use serde::{Deserialize, Serialize};

use crate::helpers::app_error::AppError;
use crate::helpers::directory_handler::get_language_path;

/// Idioma por defecto y de respaldo si el solicitado no existe o es inválido.
const DEFAULT_LANGUAGE: &str = "en";

/// Idiomas soportados por la app (código ISO 639-1 → nombre nativo).
pub const AVAILABLE_LANGUAGES: &[(&str, &str)] = &[("en", "English"), ("es", "Español")];

#[derive(Deserialize, Serialize, Debug, Clone)]
pub struct LanguageOption {
    pub code: String,
    pub name: String,
}

/// Devuelve la lista de idiomas que la interfaz puede ofrecer al usuario.
#[tauri::command]
pub fn get_available_languages() -> Vec<LanguageOption> {
    AVAILABLE_LANGUAGES
        .iter()
        .map(|(code, name)| LanguageOption {
            code: (*code).to_string(),
            name: (*name).to_string(),
        })
        .collect()
}

/// Carga el archivo de traducciones del idioma pedido (`<code>.json`).
/// Si no existe o no se puede parsear, cae en `en.json`.
#[tauri::command]
pub fn get_language(language: Option<String>) -> Result<LanguageSettings, AppError> {
    let requested = sanitize_language_code(language.as_deref().unwrap_or(DEFAULT_LANGUAGE));

    read_language_file(&requested).or_else(|_| read_language_file(DEFAULT_LANGUAGE))
}

/// Limita el código a caracteres seguros para construir una ruta de archivo.
fn sanitize_language_code(code: &str) -> String {
    let clean: String = code
        .chars()
        .filter(|c| c.is_ascii_alphanumeric() || *c == '-' || *c == '_')
        .collect();

    if clean.is_empty() {
        DEFAULT_LANGUAGE.to_string()
    } else {
        clean
    }
}

fn read_language_file(code: &str) -> Result<LanguageSettings, AppError> {
    let path = format!("{}/{}.json", get_language_path(), code);
    let language_file_string = fs::read_to_string(&path)
        .map_err(|e| AppError::from_io("language.read_language_file", e))?;

    serde_json::from_str(&language_file_string)
        .map_err(|e| AppError::from_serde("language.read_language_file", e))
}

#[derive(Deserialize, Serialize, Debug)]
pub struct LanguageSettings {
    change_to: ChangeToOptions,
    folder: FolderOptions,
    notes: NoteOptions,
    close: String,
    bible_empty: String,
    #[serde(default)]
    pub settings: SettingsOptions,
    /// Catálogo de mensajes de error por tipo (`errors.<kind>`), compartido
    /// con el frontend para localizar las notificaciones de error.
    #[serde(default)]
    pub errors: HashMap<String, String>,
    /// Etiquetas de los atajos de teclado. Sin este campo el espejo de Rust
    /// descartaba la sección `shortcuts` del JSON al serializar.
    #[serde(default)]
    pub shortcuts: ShortcutOptions,
}

#[derive(Deserialize, Serialize, Debug, Default)]
pub struct ShortcutOptions {
    #[serde(default)]
    pub title: String,
    #[serde(default)]
    pub toggle_note_search: String,
    #[serde(default)]
    pub save_note: String,
    #[serde(default)]
    pub undo: String,
    #[serde(default)]
    pub redo: String,
    #[serde(default)]
    pub hint: String,
    #[serde(default)]
    pub change: String,
    #[serde(default)]
    pub reset: String,
    #[serde(default)]
    pub press_keys: String,
}

#[derive(Deserialize, Serialize, Debug, Default)]
pub struct SettingsOptions {
    #[serde(default)]
    pub title: String,
    #[serde(default)]
    pub description: String,
    #[serde(default)]
    pub current_bible: String,
    #[serde(default)]
    pub select_bible: String,
    #[serde(default)]
    pub download_bible: String,
    #[serde(default)]
    pub get_list: String,
    #[serde(default)]
    pub no_list: String,
    #[serde(default)]
    pub downloading: String,
    #[serde(default)]
    pub download_completed: String,
    #[serde(default)]
    pub download_cancelled: String,
    #[serde(default)]
    pub download_error: String,
    #[serde(default)]
    pub cancel: String,
    #[serde(default)]
    pub download: String,
    #[serde(default)]
    pub downloaded: String,
    #[serde(default)]
    pub language: String,
    #[serde(default)]
    pub language_description: String,
}

#[derive(Deserialize, Serialize, Debug)]
pub struct ChangeToOptions {
    option_name: String,
    row: String,
    lineal: String,
}

#[derive(Deserialize, Serialize, Debug)]
pub struct FolderOptions {
    create_new_folder: String,
    create_new_note: String,
    change_name: String,
    delete: String,
}

#[derive(Deserialize, Serialize, Debug)]
pub struct NoteOptions {
    file_empty: String,
    #[serde(default)]
    no_linked_verse: String,
    #[serde(default)]
    add_new_note: String,
}

#[cfg(test)]
mod tests {
    use super::{sanitize_language_code, AVAILABLE_LANGUAGES};

    #[test]
    fn conserva_codigos_validos() {
        assert_eq!(sanitize_language_code("es"), "es");
        assert_eq!(sanitize_language_code("pt-BR"), "pt-BR");
    }

    #[test]
    fn elimina_traversal_y_vacios() {
        assert_eq!(sanitize_language_code("../../etc/passwd"), "etcpasswd");
        assert_eq!(sanitize_language_code(".."), "en");
        assert_eq!(sanitize_language_code(""), "en");
    }

    #[test]
    fn incluye_ingles_y_espanol() {
        let codes: Vec<&str> = AVAILABLE_LANGUAGES.iter().map(|(code, _)| *code).collect();
        assert!(codes.contains(&"en"));
        assert!(codes.contains(&"es"));
    }
}
