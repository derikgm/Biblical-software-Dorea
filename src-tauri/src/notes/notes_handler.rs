use serde::{Deserialize, Serialize};
use std::collections::HashMap;
use std::fs::File;
use std::sync::Mutex;
use std::{fs, fs::ReadDir, path::Path};

use crate::bible::marker_handler::Mark;
use crate::helpers::concurrency::lock;
use crate::helpers::directory_handler::{get_linked_notes_path, get_note_path, validate_note_path};
use crate::helpers::file_handler::write_json_atomic;

#[tauri::command]
pub fn save_note(dir: &str, content: &str) -> Result<bool, String> {
    validate_note_path(dir)?;

    fs::write(dir, content).map_err(|e| format!("ocurrio un error de escritura: {e}"))?;

    Ok(true)
}

#[tauri::command]
pub fn update_file_name(dir: &str, new_dir: &str) -> Result<bool, String> {
    validate_note_path(dir)?;
    validate_note_path(new_dir)?;

    fs::rename(dir, new_dir).map_err(|e| format!("Error renonbrando: {e}"))?;

    Ok(true)
}

#[tauri::command]
pub fn create_new_note(dir: &str, title: String, extension: String) -> Result<Note, String> {
    validate_note_path(dir)?;
    let base_title = title.clone();
    let mut note_dir = format!("{}/{}.{}", dir, title, extension);
    let mut note: Note = Note {
        title,
        extension,
        linked_marks: Vec::new(),
        dir: note_dir,
    };
    let mut files: Vec<String> = Vec::new();

    let folder_dir = fs::read_dir(dir).map_err(|e| format!("Error de lectura de carpeta: {e}"))?;

    for content in folder_dir {
        let content = content.map_err(|e| format!("Error de navegacion: {e}"))?;

        let path_buf = content.path();

        if path_buf.is_file() {
            if let Some(file_name) = path_buf.file_name() {
                files.push(file_name.to_str().unwrap().to_string());
            }
        }
    }

    let mut cont: u32 = 1;

    loop {
        let mut continued_while = false;

        for file in &files {
            if *file == format!("{}.{}", note.title, note.extension) {
                cont += 1;
                let note_title = format!("{}_{}", base_title, cont);

                note_dir = format!("{}/{}.{}", dir, note_title, note.extension);

                note = Note {
                    title: note_title,
                    extension: note.extension,
                    linked_marks: Vec::new(),
                    dir: note_dir,
                };
                continued_while = true;
                break;
            }
        }

        if !continued_while {
            break;
        }
    }

    let _ = File::create(format!("{}/{}.{}", dir, note.title, note.extension))
        .map_err(|e| format!("Error de creacion de archivo: {e}"))?;

    Ok(note)
}

#[tauri::command]
pub fn create_new_folder(dir: &str, folder: String) -> Result<String, String> {
    validate_note_path(dir)?;
    let base_folder: String = folder.clone();
    let mut new_folder: String = folder;
    let mut folders: Vec<String> = Vec::new();

    let folder_dir = fs::read_dir(dir).map_err(|e| format!("Error de lectura de carpeta: {e}"))?;

    for content in folder_dir {
        let content = content.map_err(|e| format!("Error de navegacion: {e}"))?;

        let path_buf = content.path();

        if path_buf.is_dir() {
            if let Some(file_name) = path_buf.file_name() {
                folders.push(file_name.to_str().unwrap().to_string());
            }
        }
    }

    let mut cont: u32 = 1;

    while folders.contains(&new_folder) {
        cont += 1;
        new_folder = format!("{} ({})", base_folder, cont);
    }

    fs::create_dir(format!("{}/{}", dir, new_folder))
        .map_err(|e| format!("Error en la creacion nueva carpeta: {e}"))?;

    Ok(new_folder)
}

#[tauri::command]
pub fn get_note(dir: &str) -> Result<String, String> {
    validate_note_path(dir)?;

    let note_content =
        fs::read_to_string(dir).map_err(|e| format!("No se pudo leer el elemento: {e}"))?;

    Ok(note_content)
}

#[tauri::command]
pub fn delete_note(dir: &str, is_dir: bool) -> Result<bool, String> {
    validate_note_path(dir)?;

    if is_dir {
        fs::remove_dir_all(dir).map_err(|e| format!("Error borrando un archivo: {e}"))?;
    } else {
        fs::remove_file(dir).map_err(|e| format!("Error borrando un archivo: {e}"))?;
    }

    Ok(true)
}

#[tauri::command]
pub fn get_notes_folders(state: tauri::State<NoteState>) -> Result<Folder, String> {
    // Se sostiene el lock durante la lectura y la construcción del árbol para
    // que una escritura concurrente de `save_linked_mark` no pierda cambios.
    let mut notes = lock(&state.notes);

    let linked_notes_path = get_linked_notes_path();

    // Cargar las notas con marcas vinculadas (si existen) para poblar el árbol
    let linked_notes: HashMap<String, Note> = if Path::new(&linked_notes_path).exists() {
        let notes_file_string = fs::read_to_string(&linked_notes_path)
            .map_err(|e| format!("Error leyendo archivo: {e}"))?;

        serde_json::from_str(&notes_file_string)
            .map_err(|e| format!("Error Parseando el Json: {e}"))?
    } else {
        HashMap::new()
    };

    let iterator: ReadDir =
        fs::read_dir(get_note_path()).map_err(|e| format!("Error la leer los datos: {e}"))?;

    let root_folder = surf_folders(
        iterator,
        get_note_path(),
        String::from("root"),
        &linked_notes,
    )
    .map_err(|e| e.to_string())?;

    *notes = linked_notes;

    Ok(root_folder)
}

fn surf_folders(
    read_dir: ReadDir,
    dir: String,
    folder_name: String,
    linked_notes: &HashMap<String, Note>,
) -> Result<Folder, String> {
    let mut files: Vec<Note> = Vec::from([]);
    let mut folders: Vec<Folder> = Vec::from([]);

    for entry in read_dir {
        let entry = entry.map_err(|e| format!("Error de lectura: {e}"))?;

        let surf_path_buf = entry.path();

        if surf_path_buf.is_dir() {
            if let (Some(path_str), Some(path_prefix)) =
                (surf_path_buf.to_str(), surf_path_buf.file_prefix())
            {
                let read_folder_dir =
                    fs::read_dir(path_str).map_err(|e| format!("Error de lectura: {e}"))?;

                let folder = surf_folders(
                    read_folder_dir,
                    path_str.to_string().replace("\\", "/"),
                    path_prefix.to_str().unwrap().to_string(),
                    linked_notes,
                )
                .map_err(|e| format!("Error de navegacion de carpetas: {e}"))?;

                folders.push(folder);
            }
        }

        if surf_path_buf.is_file() {
            if let (Some(prefix), Some(extension)) =
                (surf_path_buf.file_prefix(), surf_path_buf.extension())
            {
                if extension == "txt" {
                    let title = prefix.to_str().unwrap().to_string();
                    let extension = extension.to_str().unwrap().to_string();
                    let note_dir = format!("{}/{}.{}", dir, title.clone(), extension.clone());

                    let note = Note {
                        dir: note_dir.clone(),
                        title,
                        extension,
                        linked_marks: linked_notes
                            .get(&note_dir)
                            .map(|n| n.linked_marks.clone())
                            .unwrap_or_default(),
                    };

                    files.push(note);
                }
            }
        }
    }

    Ok(Folder {
        dir,
        folder_name,
        open: false,
        folders,
        files,
    })
}

#[tauri::command]
pub fn save_linked_mark(note: Note, state: tauri::State<NoteState>) -> Result<(), String> {
    let mut notes = lock(&state.notes);

    notes.insert(note.dir.clone(), note);

    let content =
        serde_json::to_string(&*notes).map_err(|e| format!("Error de parseo de Json: {e}"))?;

    write_json_atomic(&get_linked_notes_path(), &content)
        .map_err(|e| format!("Error de escritura de link_note: {e}"))?;

    Ok(())
}

#[derive(Deserialize, Serialize, Debug, Clone)]
pub struct Note {
    title: String,
    extension: String,
    dir: String,
    linked_marks: Vec<Mark>,
}

#[derive(Deserialize, Serialize, Debug)]
pub struct Folder {
    folder_name: String,
    dir: String,
    open: bool,
    folders: Vec<Folder>,
    files: Vec<Note>,
}

/// Estado del dominio de notas: notas vinculadas a marcas de biblia.
pub struct NoteState {
    pub notes: Mutex<HashMap<String, Note>>,
}

impl Default for NoteState {
    fn default() -> Self {
        Self {
            notes: Mutex::new(HashMap::new()),
        }
    }
}

#[cfg(test)]
mod tests {
    use super::Folder;

    const NOTES_TREE: &str = include_str!("../../tests/fixtures/notes_tree.json");

    #[test]
    fn deserializa_arbol_de_notas() {
        let folder: Folder =
            serde_json::from_str(NOTES_TREE).expect("el fixture de notas debe deserializar");

        assert_eq!(folder.folder_name, "notes");
        assert_eq!(folder.folders.len(), 1);
        assert_eq!(folder.folders[0].folder_name, "Estudios");
        assert_eq!(folder.files.len(), 1);
        assert_eq!(folder.files[0].title, "nota-ejemplo");
        assert_eq!(folder.files[0].linked_marks.len(), 1);
    }
}
