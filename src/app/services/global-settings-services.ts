import { Injectable, signal } from '@angular/core';
import { invoke } from '@tauri-apps/api/core';

@Injectable({
  providedIn: 'root',
})
export class GlobalSettingsServices {
  settings: Settings = {
    font_size: 16,
    bible_form_lineal: false,
    view_mode: 'chapter', // 'full' | 'chapter'
    current_book: 1,
    current_chapter: 2,
    current_bible: '',
    language: 'en',
    sidebar_open: false,
    sidebar_size: 13,
    notes_search_query: '',
    shortcuts: {},
  };

  is_loading = signal(false);
  is_loading_the_app = signal(false);

  async init() {
    await invoke('get_settings')
      .then((v) => {
        this.settings = v as Settings;
      })
      .catch((e) => {
        console.error(e);
      });
  }

  async save_settings() {
    try {
      await invoke('save_settings', { settings: this.settings });
    } catch (e) {
      console.error(e);
    }
  }

  save_font_size(n: number) {
    this.settings.font_size = n;
    this.save_settings();
  }

  async save_current_chapter(book: number, chapter: number) {
    this.settings.current_book = book;
    this.settings.current_chapter = chapter;

    this.save_settings();
  }
}
export interface Settings {
  font_size: number;
  bible_form_lineal: boolean;
  view_mode: 'full' | 'chapter';
  current_book: number;
  current_chapter: number;
  current_bible: string;
  language: string;
  sidebar_open: boolean;
  sidebar_size: number;
  notes_search_query: string;
  shortcuts: Record<string, string>;
}
