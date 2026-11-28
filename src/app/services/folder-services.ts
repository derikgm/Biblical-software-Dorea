import { Injectable, signal } from '@angular/core';
import { Folder, Note } from '../interfaces/tree-folder-interfaces';
import { invoke } from '@tauri-apps/api/core';

@Injectable({
  providedIn: 'root',
})
export class FolderServices {
  // Folder signals
  show_file_and_folder_options = signal<boolean>(false);
  is_from_extended_sidebar = signal<boolean>(false);
  x_position = signal<number>(0);
  y_position = signal<number>(0);
  folder_selected = signal<Folder | null>(null);
  file = signal<Note | null>(null);
  directory = signal<Folder | undefined>(undefined);
  folder_root = signal<Folder | undefined>(undefined);

  // Entity temps for create/rename popups
  file_to_rename = signal<Note | null>(null);
  file_to_create = signal<Note | null>(null);
  folder_to_rename = signal<Folder | null>(null);
  folder_to_create = signal<Folder | null>(null);

  // Notes tree array
  notes_array = signal<Note[]>([]);

  async init() {
    await invoke<Folder>('get_notes_folders', {})
      .then((v) => {
        this.folder_root.set(v);
        set_notes_array(this.folder_root()!, this.notes_array());
      })
      .catch((e) => {
        console.error(e);
      });
  }

  show_folder_option(
    x: number = 0,
    y: number = 0,
    folder_selected: Folder | undefined,
    index: number,
  ) {
    this.show_file_and_folder_options.set(true);
    this.x_position.set(x);
    this.y_position.set(y);
    this.folder_selected.set(folder_selected ?? null);
    this.file.set(folder_selected?.files && index != -1 ? folder_selected.files[index] : null);
  }

  show_folder_option_from_extended_sidebar(x: number = 0, y: number = 0) {
    this.show_file_and_folder_options.set(true);
    this.is_from_extended_sidebar.set(true);
    this.x_position.set(x);
    this.y_position.set(y);
    this.folder_selected.set(this.folder_root() ?? null);
  }

  close_folder_option() {
    this.show_file_and_folder_options.set(false);
    this.is_from_extended_sidebar.set(false);
    this.folder_selected.set(null);
    this.file.set(null);
  }

  enable_create_folder() {
    if (!this.folder_selected()) this.folder_selected.set(this.folder_root()!);

    const new_folder: Folder = {
      folder_name: '',
      dir: '',
      folders: [],
      files: [],
    };

    this.folder_selected()?.folders.push(new_folder);
    this.folder_to_create.set(new_folder);

    this.show_file_and_folder_options.set(false);
    this.is_from_extended_sidebar.set(false);
  }

  enable_create_note() {
    if (!this.folder_selected()) this.folder_selected.set(this.folder_root()!);

    const new_note: Note = {
      title: '<>',
      extension: 'txt',
      dir: '',
      linked_marks: [],
    };

    this.folder_selected()?.files.push(new_note);
    this.file_to_create.set(new_note);

    this.show_file_and_folder_options.set(false);
    this.is_from_extended_sidebar.set(false);
  }

  finish_to_create() {
    if (this.file_to_create()) {
      const files = this.folder_selected()?.files ?? [];
      const index = files.findIndex((f) => f === this.file_to_create());
      if (index != -1) files.splice(index, 1);
    } else {
      const folders = this.folder_selected()?.folders ?? [];
      const index = folders.findIndex((f) => f === this.folder_to_create());
      if (index != -1) folders.splice(index, 1);
    }

    this.file_to_create.set(null);
    this.folder_to_create.set(null);
  }

  async create_new_folder(folder_name: string) {
    const dir = this.folder_selected()?.dir;

    await invoke('create_new_folder', { dir, folder: folder_name })
      .then((res) => {
        const new_folder: string = res as string;

        this.folder_to_create.update((folder) => {
          if (!folder) return null;

          folder.folder_name = new_folder;
          folder.dir = dir + '/' + new_folder;
          folder.folders = [];
          folder.files = [];

          return folder;
        });

        this.folder_to_create.set(null);
      })
      .catch((e) => {
        console.error('Error al crear la carpeta:', e);
        this.finish_to_create();
      });

    this.close_folder_option();
  }

  enabled_rename_file_or_folder() {
    if (this.file()) {
      this.file_to_rename.set(this.file());
    } else {
      this.folder_to_rename.set(this.folder_selected());
    }
    this.show_file_and_folder_options.set(false);
  }

  finish_to_rename() {
    this.file_to_rename.set(null);
    this.folder_to_rename.set(null);
  }

  async update_name_from_sidebar(new_title: string, is_dir: boolean) {
    const rename = (dir: string, new_dir: string): Promise<boolean> => {
      return invoke('update_file_name', { dir, newDir: new_dir })
        .then(() => true)
        .catch((e) => {
          console.error(e);
          return false;
        });
    };

    if (is_dir) {
      const dir = `${this.folder_selected()?.dir ?? ''}`;
      const dir_split = dir.split('/');

      dir_split[dir_split.length - 1] = new_title;

      const new_dir = dir_split.join('/');

      const success = await rename(dir, new_dir);

      if (success) {
        this.folder_selected.update((folder) => {
          folder!.dir = new_dir;
          folder!.folder_name = new_title;
          return folder;
        });

        this.finish_to_rename();
      }
    } else {
      const dir = `${this.folder_selected()?.dir ?? ''}/${this.file()?.title}.${this.file()?.extension}`;
      const new_dir = `${this.folder_selected()?.dir ?? ''}/${new_title}.${this.file()?.extension}`;

      const success = await rename(dir, new_dir);

      if (success) {
        this.folder_selected.update((folder) => {
          folder?.files.forEach((f) => {
            if (f.title == this.file()?.title) {
              f.title = new_title;
              return;
            }
          });

          return folder;
        });

        this.finish_to_rename();
      }
    }
  }

  async delete_folder_or_file() {
    let dir = this.folder_selected()!.dir;
    let is_dir = true;

    if (this.file()) {
      is_dir = false;
      dir = `${dir}/${this.file()?.title}.${this.file()?.extension}`;
    }

    await invoke('delete_note', { dir, isDir: is_dir })
      .then(() => {
        if (is_dir) {
          // Eliminar por referencia directa para no confundir carpetas con el mismo nombre.
          const folder_to_remove = this.folder_selected();

          if (folder_to_remove && this.folder_root()) {
            remove_folder_from_tree(this.folder_root()!, folder_to_remove);
          }
        } else {
          const parent_folder = this.folder_selected();
          const note_to_remove = this.file();

          if (parent_folder && note_to_remove) {
            const index = parent_folder.files.indexOf(note_to_remove);

            if (index != -1) parent_folder.files.splice(index, 1);
          }
        }
      })
      .catch((e) => {
        console.error(e);
      });
    this.close_folder_option();
  }
}

export function remove_folder_from_tree(parent: Folder, target: Folder): boolean {
  const index = parent.folders.indexOf(target);

  if (index != -1) {
    parent.folders.splice(index, 1);
    return true;
  }

  for (const child of parent.folders) {
    if (remove_folder_from_tree(child, target)) return true;
  }

  return false;
}

function set_notes_array(folder: Folder, notes_array: Note[]) {
  folder.files.forEach((n) => {
    notes_array.push(n);
  });

  folder.folders.forEach((f) => {
    set_notes_array(f, notes_array);
  });
}
