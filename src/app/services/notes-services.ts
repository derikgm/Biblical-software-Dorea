import { Injectable, inject, signal } from '@angular/core';
import { Folder, Note } from '../interfaces/tree-folder-interfaces';
import { invoke } from '@tauri-apps/api/core';
import { FolderServices } from './folder-services';
import { NoteHistoryService } from './note-history-service';

@Injectable({
  providedIn: 'root',
})
export class NotesServices {
  folder_services = inject(FolderServices);

  // notes signals
  current_content = signal<string>('');
  old_content = signal<string>('');
  current_dir = signal<string>('');
  current_note = signal<Note>({
    title: '',
    extension: '',
    dir: '',
    linked_marks: [],
  });
  show_notes_searcher = signal(false);
  is_from_link_note = signal<boolean>(false);

  history_services = inject(NoteHistoryService);

  open_file(note: Note, folder: Folder | undefined) {
    const dir = note.dir;

    invoke('get_note', { dir })
      .then((v) => {
        const content = v as string;
        this.current_content.set(content);
        this.old_content.set(content);
        this.current_dir.set(folder?.dir ?? '');

        this.current_note.set(note);
        this.history_services.reset(content);
      })
      .catch(() => {
        console.error('No se pudo abrir la nota:', dir);
      });
  }

  create_new_note(file_name: string) {
    if (!this.folder_services.folder_selected())
      this.folder_services.folder_selected.set(this.folder_services.folder_root()!);

    const dir = this.folder_services.folder_selected()?.dir;

    invoke<Note>('create_new_note', { dir, title: file_name, extension: 'txt' }).then((res) => {
      const new_note = res;

      if (this.folder_services.file_to_create()) {
        this.folder_services.file_to_create.update((n) => {
          n!.title = new_note.title;
          n!.extension = new_note.extension;
          n!.dir = new_note.dir;

          return n;
        });
      } else {
        this.folder_services.folder_root()?.files.push(new_note);
      }

      this.folder_services.notes_array.update((map) => {
        map.push(new_note);
        return map;
      });

      this.current_content.set('');
      this.old_content.set('');
      this.current_note.set(new_note);
      this.current_dir.set(dir ?? '');
      this.folder_services.file_to_create.set(null);
      this.folder_services.close_folder_option();
    });
  }

  async update_file_name(dir: string, new_dir: string, new_title: string) {
    invoke('update_file_name', {
      dir,
      newDir: new_dir,
    })
      .then(() => {
        this.folder_services.folder_selected.update((folder) => {
          folder?.files.forEach((f) => {
            if (f.title == this.current_note().title) {
              f.title = new_title;
              return;
            }
          });

          return folder;
        });

        this.current_note.update((note) => {
          note.title = new_title;
          return note;
        });
      })
      .catch((e) => {
        console.error(e);
      });
  }

  link_note() {
    this.is_from_link_note.set(true);
    this.show_notes_searcher.set(true);
  }
}
