import { HttpClient } from '@angular/common/http';
import {
  AfterViewInit,
  Component,
  ElementRef,
  HostListener,
  OnDestroy,
  computed,
  inject,
  signal,
  ViewChild,
} from '@angular/core';
import { GlobalSettingsServices } from '../../services/global-settings-services';
import { IpcService } from '../../services/ipc.service';
import { BibleServices } from '../../services/bible-services';
import { Bible } from '../../interfaces/bible-interface';
import { MarkerServices } from '../../services/marker-services';
import { LanguageServices } from '../../services/language-services';
import { NotificationService } from '../../services/notification.service';
import {
  KeyboardShortcutsServices,
  SHORTCUT_ACTIONS,
  ShortcutAction,
  combo_from_event,
} from '../../services/keyboard-shortcuts-services';

type DownloadStatus = 'idle' | 'downloading' | 'completed' | 'error' | 'cancelled';

@Component({
  selector: 'app-settings-page',
  imports: [],
  templateUrl: 'settings-page.html',
})
export class SettingsPage implements AfterViewInit, OnDestroy {
  @ViewChild('select_bible_element') select_bible_element!: ElementRef<HTMLSelectElement>;
  @ViewChild('language_select_element') language_select_element!: ElementRef<HTMLSelectElement>;

  bibles_translations_api = 'https://api.getbible.net/v2/translations.json';
  available_bibles = signal<AvailableBibleList[]>([]);
  bibles_per_language = signal<Map<string, ShortBible[]>>(new Map());
  download_groups = computed(() =>
    Array.from(this.bibles_per_language().entries()).map(([language, bibles]) => ({
      language,
      bibles,
    })),
  );

  download_progress = signal<number>(0);
  download_status = signal<DownloadStatus>('idle');
  downloading_abbreviation = signal<string | null>(null);
  is_loading_available = signal<boolean>(false);
  backup_status = signal<'idle' | 'exported' | 'imported' | 'error'>('idle');

  http = inject(HttpClient);
  gss = inject(GlobalSettingsServices);
  ipc = inject(IpcService);
  bible_services = inject(BibleServices);
  marker_services = inject(MarkerServices);
  lang = inject(LanguageServices);
  keyboard_services = inject(KeyboardShortcutsServices);
  notifications = inject(NotificationService);

  shortcut_actions = SHORTCUT_ACTIONS;

  private abort_controller = new AbortController();

  async ngAfterViewInit(): Promise<void> {
    await this.ipc
      .invokeSafe<string[]>('get_local_bibles')
      .then((bibles_string) => {
        const available_list: AvailableBibleList[] = [];

        bibles_string.forEach((b) => {
          available_list.push({ abbreviation: b, lang: '' });
        });

        this.available_bibles.set(available_list);
      })
      .catch(() => {
        // IpcService ya mostró la notificación del error.
      });

    await this.ipc
      .invokeSafe<ShortBible[]>('get_available_list_of_bibles')
      .then((bibles) => {
        this.available_bibles.update((av_bibles) => {
          const new_list: AvailableBibleList[] = [];

          av_bibles.forEach((bible_abr) => {
            const bible = bibles.find((b) => b.abbreviation == bible_abr.abbreviation);

            if (bible)
              new_list.push({
                abbreviation: bible.abbreviation,
                lang: bible.lang,
              });
          });

          return new_list;
        });

        const bibles_map = get_bibles_per_language(bibles);
        this.bibles_per_language.set(bibles_map);
      })
      .catch(() => {
        // IpcService ya mostró la notificación del error.
      });

    if (this.select_bible_element) {
      this.select_bible_element.nativeElement.value = this.gss.settings.current_bible;
    }

    if (this.language_select_element) {
      this.language_select_element.nativeElement.value = this.lang.current_language();
    }
  }

  async get_available_bibles(): Promise<void> {
    this.is_loading_available.set(true);

    this.http.get(this.bibles_translations_api).subscribe({
      next: (data) => {
        const translations: ShortBible[] = Object.values(data) as ShortBible[];

        const bibles_map = get_bibles_per_language(translations);
        this.bibles_per_language.set(bibles_map);

        if (this.available_bibles().length != 0) {
          this.available_bibles.update((av_bibles) => {
            const new_list: AvailableBibleList[] = [];

            av_bibles.forEach((bible_abr) => {
              const bible = translations.find((b) => b.abbreviation == bible_abr.abbreviation);

              if (bible)
                new_list.push({
                  abbreviation: bible.abbreviation,
                  lang: bible.lang,
                });
            });

            return new_list;
          });
        }

        this.ipc.invokeSafe('save_available_list_of_bibles', { bibles: translations }).catch(() => {
          // IpcService ya mostró la notificación del error.
        });
      },
      error: (err) => {
        this.notifications.error({
          code: 7,
          kind: 'network',
          context: 'settings.get_available_bibles',
          detail: err instanceof Error ? err.message : String(err),
        });
      },
      complete: () => {
        this.is_loading_available.set(false);
      },
    });
  }

  is_downloaded_bible(bible_abb: string): boolean {
    return this.available_bibles().find((ab) => ab.abbreviation == bible_abb) != undefined;
  }

  is_downloading(bible_abbreviation: string): boolean {
    return (
      this.download_status() == 'downloading' &&
      this.downloading_abbreviation() == bible_abbreviation
    );
  }

  async change_view_mode(select_target: EventTarget | null): Promise<void> {
    const select = select_target as HTMLSelectElement;

    if (!select.value) return;

    this.gss.settings.view_mode = select.value as 'full' | 'chapter';
    await this.gss.save_settings();
  }

  async select_language(select_target: EventTarget | null): Promise<void> {
    const select = select_target as HTMLSelectElement;

    if (!select.value) return;

    await this.lang.set_language(select.value);
    select.value = this.lang.current_language();
  }

  async select_bible(select_target: EventTarget | null): Promise<void> {
    const select = select_target as HTMLSelectElement;

    if (!select.value) {
      this.select_bible_element.nativeElement.value = this.gss.settings.current_bible;
      return;
    }

    await this.bible_services.select_bible(select.value);
    await this.marker_services.init();
  }

  async download_bible(bible: ShortBible): Promise<void> {
    if (this.download_status() == 'downloading') return;

    this.download_status.set('downloading');
    this.download_progress.set(0);
    this.downloading_abbreviation.set(bible.abbreviation);

    const controller = new AbortController();
    this.abort_controller = controller;

    try {
      await this.download_bible_stream(bible, controller);
      this.download_status.set('completed');

      // La biblia ya está en disco: se refresca la lista local para que el
      // botón pase a "Downloaded" y aparezca en el select sin recargar.
      this.available_bibles.update((list) =>
        list.some((b) => b.abbreviation === bible.abbreviation)
          ? list
          : [...list, { abbreviation: bible.abbreviation, lang: bible.lang }],
      );
    } catch (error) {
      if (controller.signal.aborted) {
        this.download_status.set('cancelled');
        return;
      }

      this.download_status.set('error');

      // JSON malformado → formato; cualquier otro fallo → red.
      const is_syntax = error instanceof SyntaxError;
      this.notifications.error({
        code: is_syntax ? 2 : 7,
        kind: is_syntax ? 'json_format' : 'network',
        context: 'settings.download_bible',
        detail: error instanceof Error ? error.message : String(error),
      });
    }
  }

  cancel_download(): void {
    this.abort_controller.abort();
  }

  async download_bible_stream(bible: ShortBible, controller: AbortController): Promise<void> {
    const response = await fetch(bible.url, { signal: controller.signal });

    if (!response.ok) throw new Error(`Error al descargar la biblia: ${response.status}`);

    const content_length = Number(response.headers.get('content-length') ?? 0);
    const reader = response.body?.getReader();

    if (!reader) throw new Error('No se pudo obtener el flujo de descarga');

    const chunks: Uint8Array[] = [];
    let received_bytes = 0;

    while (true) {
      const { done, value } = await reader.read();

      if (done || !value) break;

      chunks.push(value);
      received_bytes += value.byteLength;

      const progress =
        content_length > 0 ? Math.min(100, Math.round((received_bytes / content_length) * 100)) : 0;

      this.download_progress.set(progress);
    }

    const buffer = new Uint8Array(received_bytes);
    let offset = 0;

    for (const chunk of chunks) {
      buffer.set(chunk, offset);
      offset += chunk.byteLength;
    }

    const downloaded_bible = JSON.parse(new TextDecoder().decode(buffer)) as Bible;

    await this.ipc.invokeSafe('save_bible', { bible: downloaded_bible });
  }

  async export_data(): Promise<void> {
    try {
      const payload = await this.ipc.invokeSafe<string>('export_data');
      const blob = new Blob([payload], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');

      link.href = url;
      link.download = `dorea-backup-${new Date().toISOString().slice(0, 10)}.json`;
      link.click();
      URL.revokeObjectURL(url);

      this.backup_status.set('exported');
    } catch {
      // IpcService ya mostró la notificación del error.
      this.backup_status.set('error');
    }
  }

  async import_data(event: Event): Promise<void> {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];

    if (!file) return;

    if (!window.confirm(this.lang.data()?.settings?.backup_import_confirm ?? '')) {
      input.value = '';
      return;
    }

    try {
      const payload = await file.text();

      await this.ipc.invokeSafe('import_data', { payload });

      this.backup_status.set('imported');
      window.location.reload();
    } catch {
      // IpcService ya mostró la notificación del error.
      this.backup_status.set('error');
    } finally {
      input.value = '';
    }
  }

  shortcut_label(action: ShortcutAction): string {
    return (this.lang.data()?.shortcuts as Record<string, string> | undefined)?.[action] ?? action;
  }

  @HostListener('document:keydown', ['$event'])
  capture_shortcut(event: KeyboardEvent): void {
    const action = this.keyboard_services.capturing();

    if (!action) return;

    event.preventDefault();
    event.stopPropagation();

    if (event.key === 'Escape') {
      this.keyboard_services.capturing.set(null);
      return;
    }

    const combo = combo_from_event(event);

    if (!combo) return;

    this.keyboard_services.set_shortcut(action, combo);
    this.keyboard_services.capturing.set(null);
  }

  ngOnDestroy(): void {
    this.abort_controller.abort();
  }
}

function get_bibles_per_language(translations: ShortBible[]) {
  const bibles_per_language: Map<string, ShortBible[]> = new Map();

  translations.forEach((t) => {
    const short_bible: ShortBible = {
      abbreviation: t.abbreviation,
      translation: t.translation,
      url: t.url,
      lang: t.lang,
      language: t.language,
    };
    if (bibles_per_language.has(t.language)) {
      bibles_per_language.get(t.language)?.push(short_bible);
    } else {
      bibles_per_language.set(t.language, [short_bible]);
    }
  });

  const without_language = bibles_per_language.get('');

  if (without_language) {
    bibles_per_language.delete('');
    bibles_per_language.set('Not specified', without_language);
  }

  const tidy_map = new Map(
    Array.from(bibles_per_language.entries()).sort((a, b) => {
      return a[0].localeCompare(b[0]);
    }),
  );

  return tidy_map;
}

export interface ShortBible {
  abbreviation: string;
  translation: string;
  url: string;
  lang: string;
  language: string;
}

export interface AvailableBibleList {
  abbreviation: string;
  lang: string;
}
