use std::collections::HashMap;
use std::fs;

use serde::{Deserialize, Serialize};

use crate::helpers::app_error::AppError;
use crate::helpers::directory_handler::get_settings_path;

#[tauri::command]
pub fn get_settings() -> Result<Settings, AppError> {
    let settings_string = fs::read_to_string(format!("{}/settings.json", get_settings_path()))
        .map_err(|e| AppError::from_io("settings.get_settings", e))?;

    let settings_json: Settings = serde_json::from_str(&settings_string)
        .map_err(|e| AppError::from_serde("settings.get_settings", e))?;

    Ok(settings_json)
}

#[tauri::command]
pub fn save_settings(settings: Settings) -> Result<bool, AppError> {
    let settings_string = serde_json::to_string(&settings)
        .map_err(|e| AppError::from_serde("settings.save_settings", e))?;

    fs::write(
        format!("{}/settings.json", get_settings_path()),
        settings_string,
    )
    .map_err(|e| AppError::from_io("settings.save_settings", e))?;

    Ok(true)
}

fn default_language() -> String {
    "en".to_string()
}

fn default_sidebar_size() -> f64 {
    13.0
}

fn default_view_mode() -> String {
    "chapter".to_string()
}

#[derive(Deserialize, Serialize, Debug)]
pub struct Settings {
    font_size: u32,
    bible_form_lineal: bool,
    #[serde(default = "default_view_mode")]
    view_mode: String,
    current_book: u32,
    current_chapter: u32,
    current_bible: String,
    #[serde(default = "default_language")]
    language: String,
    #[serde(default)]
    sidebar_open: bool,
    #[serde(default = "default_sidebar_size")]
    sidebar_size: f64,
    #[serde(default)]
    notes_search_query: String,
    #[serde(default)]
    shortcuts: HashMap<String, String>,
}

#[cfg(test)]
mod tests {
    use super::Settings;

    #[test]
    fn acepta_settings_antiguos_sin_campos_de_interfaz() {
        let json = r#"{
            "font_size": 18,
            "bible_form_lineal": true,
            "current_book": 2,
            "current_chapter": 3,
            "current_bible": "RVR",
            "language": "es"
        }"#;

        let settings: Settings =
            serde_json::from_str(json).expect("debe aceptar settings antiguos");

        assert_eq!(settings.font_size, 18);
        assert!(!settings.sidebar_open);
        assert!((settings.sidebar_size - 13.0).abs() < f64::EPSILON);
        assert!(settings.notes_search_query.is_empty());
        assert!(settings.shortcuts.is_empty());
    }
}
