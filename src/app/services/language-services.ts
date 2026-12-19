import { inject, Injectable, signal } from '@angular/core';
import { LanguageOption, LanguageSettings } from '../interfaces/language-interface';
import { GlobalSettingsServices } from './global-settings-services';
import { IpcService } from './ipc.service';

const DEFAULT_LANGUAGE = 'en';

@Injectable({
  providedIn: 'root',
})
export class LanguageServices {
  private gss = inject(GlobalSettingsServices);
  private readonly ipc = inject(IpcService);

  data = signal<LanguageSettings | undefined>(undefined);
  current_language = signal<string>(DEFAULT_LANGUAGE);
  available_languages = signal<LanguageOption[]>([]);

  async init() {
    await this.load_available_languages();

    const preferred = this.gss.settings.language || DEFAULT_LANGUAGE;
    const code = this.is_available(preferred) ? preferred : DEFAULT_LANGUAGE;

    await this.load_language(code);
  }

  // Carga el idioma, actualiza la interfaz y lo persiste en los ajustes.
  async set_language(code: string) {
    if (!this.is_available(code) || code === this.current_language()) return;

    const loaded = await this.load_language(code);

    if (!loaded) return;

    this.gss.settings.language = code;
    await this.gss.save_settings();
  }

  private is_available(code: string): boolean {
    return this.available_languages().some((language) => language.code === code);
  }

  private async load_available_languages() {
    try {
      const languages = await this.ipc.invokeSafe<LanguageOption[]>('get_available_languages');
      this.available_languages.set(languages);
    } catch {
      // IpcService ya mostró la notificación; se usa el idioma por defecto.
      this.available_languages.set([{ code: DEFAULT_LANGUAGE, name: 'English' }]);
    }
  }

  private async load_language(code: string): Promise<boolean> {
    try {
      const language = await this.ipc.invokeSafe<LanguageSettings>('get_language', {
        language: code,
      });
      this.data.set(language);
      this.current_language.set(code);
      return true;
    } catch {
      // IpcService ya mostró la notificación; se mantiene el idioma actual.
      return false;
    }
  }
}
