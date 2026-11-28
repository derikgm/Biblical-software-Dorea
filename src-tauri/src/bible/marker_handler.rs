use crate::helpers::concurrency::lock;
use crate::helpers::directory_handler::get_mark_path;
use crate::helpers::file_handler::write_json_atomic;
use serde::{Deserialize, Serialize};
use std::fs;
use std::path::Path;
use std::sync::Mutex;

#[tauri::command]
pub fn get_marks(bible: String, state: tauri::State<MarkState>) -> Result<Vec<Mark>, String> {
    let mark_json_path = format!("{}/{}.json", get_mark_path(), bible);

    let mut marks: Vec<Mark> = if Path::new(&mark_json_path).exists() {
        let marks_json_file = fs::read_to_string(&mark_json_path)
            .map_err(|e| format!("Error de lectura de Json: {e}"))?;

        serde_json::from_str(&marks_json_file)
            .map_err(|e| format!("Error al parsear el Json: {e}"))?
    } else {
        Vec::new()
    };

    marks.sort_by_key(|m| {
        (
            m.book,
            m.chapter,
            m.start_verse,
            m.end_verse,
            m.start,
            m.end,
        )
    });

    let mut state_marks = lock(&state.marks);
    state_marks.clear();
    state_marks.extend(marks.iter().copied());

    Ok(marks)
}

#[tauri::command]
pub fn save_mark(mark: Mark, bible: String, state: tauri::State<MarkState>) -> Result<(), String> {
    let mark_json_path = format!("{}/{}.json", get_mark_path(), bible);

    let mut marks = lock(&state.marks);

    // Evita duplicados: si la marca ya existe no se vuelve a persistir.
    if marks.contains(&mark) {
        return Ok(());
    }

    marks.push(mark);
    marks.sort_by_key(|m| {
        (
            m.book,
            m.chapter,
            m.start_verse,
            m.end_verse,
            m.start,
            m.end,
        )
    });

    let content =
        serde_json::to_string(&*marks).map_err(|e| format!("Error al parsear el Json: {e}"))?;

    write_json_atomic(&mark_json_path, &content)
        .map_err(|e| format!("Error de escritura de Json: {e}"))?;

    Ok(())
}

/// Estado del dominio de marcas (resaltados) por biblia.
pub struct MarkState {
    pub marks: Mutex<Vec<Mark>>,
}

impl Default for MarkState {
    fn default() -> Self {
        Self {
            marks: Mutex::new(Vec::new()),
        }
    }
}

#[derive(Serialize, Deserialize, Clone, Copy, Debug, PartialEq, Eq)]
pub struct Mark {
    style: u32,
    start: u32,
    end: u32,
    book: u32,
    chapter: u32,
    start_verse: u32,
    end_verse: u32,
}
