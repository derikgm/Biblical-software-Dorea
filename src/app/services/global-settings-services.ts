import { inject, Injectable, signal } from '@angular/core';
import { IpcService } from './ipc.service';

@Injectable({
  providedIn: 'root',
})
export class GlobalSettingsServices {
  private readonly ipc = inject(IpcService);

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
    const result = await this.ipc.invokeSafe<Settings>('get_settings');
    this.settings = result;
  }

  async save_settings() {
    try {
      await this.ipc.invokeSafe<void>('save_settings', { settings: this.settings });
    } catch {
      // IpcService ya mostró la notificación del error.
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
