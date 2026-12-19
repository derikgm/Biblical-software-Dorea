import { ErrorKind } from './error-interface';

export interface LanguageOption {
  code: string;
  name: string;
}

export interface LanguageSettings {
  change_to: {
    option_name: string;
    row: string;
    lineal: string;
  };
  folder: {
    create_new_folder: string;
    create_new_note: string;
    change_name: string;
    delete: string;
  };
  notes: {
    file_empty: string;
    no_linked_verse?: string;
    add_new_note?: string;
  };
  close: string;
  bible_empty: string;
  settings?: SettingsOptions;
  shortcuts?: ShortcutsOptions;
  // Mensajes localizados por tipo de error (`errors.<kind>`), usados por
  // `NotificationComponent` para traducir los errores del backend.
  errors?: Partial<Record<ErrorKind, string>>;
}

export interface ShortcutsOptions {
  title?: string;
  toggle_note_search?: string;
  save_note?: string;
  undo?: string;
  redo?: string;
  hint?: string;
  change?: string;
  reset?: string;
  press_keys?: string;
}

export interface SettingsOptions {
  title?: string;
  description?: string;
  current_bible?: string;
  select_bible?: string;
  download_bible?: string;
  get_list?: string;
  no_list?: string;
  downloading?: string;
  download_completed?: string;
  download_cancelled?: string;
  download_error?: string;
  cancel?: string;
  download?: string;
  downloaded?: string;
  language?: string;
  language_description?: string;
  backup?: string;
  backup_description?: string;
  export_data?: string;
  import_data?: string;
  backup_exported?: string;
  backup_imported?: string;
  backup_error?: string;
  backup_import_confirm?: string;
  view_mode?: string;
  view_mode_description?: string;
  view_mode_full?: string;
  view_mode_chapter?: string;
}
