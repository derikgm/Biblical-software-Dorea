import { Injectable, inject, signal } from '@angular/core';
import { GlobalSettingsServices } from './global-settings-services';

export type ShortcutAction = 'toggle_note_search' | 'save_note' | 'undo' | 'redo';

/** Atajos por defecto, en formato `Modificador+Tecla`. */
export const DEFAULT_SHORTCUTS: Record<ShortcutAction, string> = {
  toggle_note_search: 'Ctrl+P',
  save_note: 'Ctrl+S',
  undo: 'Ctrl+Z',
  redo: 'Ctrl+Shift+Z',
};

export const SHORTCUT_ACTIONS: ShortcutAction[] = [
  'toggle_note_search',
  'save_note',
  'undo',
  'redo',
];

/** Construye la combinación de un evento de teclado (p. ej. `Ctrl+Shift+P`). */
export function combo_from_event(event: KeyboardEvent): string {
  const key = event.key;

  if (['Control', 'Meta', 'Alt', 'Shift'].includes(key)) return '';

  const parts: string[] = [];

  if (event.ctrlKey || event.metaKey) parts.push('Ctrl');
  if (event.altKey) parts.push('Alt');
  if (event.shiftKey) parts.push('Shift');

  parts.push(key.length === 1 ? key.toUpperCase() : key);

  return parts.join('+');
}

@Injectable({
  providedIn: 'root',
})
export class KeyboardShortcutsServices {
  gss = inject(GlobalSettingsServices);

  shortcuts = signal<Record<ShortcutAction, string>>({ ...DEFAULT_SHORTCUTS });
  show_help = signal(false);

  /** Acción que está esperando una nueva combinación de teclas. */
  capturing = signal<ShortcutAction | null>(null);

  init() {
    this.shortcuts.set({
      ...DEFAULT_SHORTCUTS,
      ...(this.gss.settings.shortcuts as Partial<Record<ShortcutAction, string>>),
    });
  }

  matches(event: KeyboardEvent, action: ShortcutAction): boolean {
    return combo_from_event(event) === this.shortcuts()[action];
  }

  set_shortcut(action: ShortcutAction, combo: string) {
    this.shortcuts.update((shortcuts) => ({ ...shortcuts, [action]: combo }));
    this.persist();
  }

  reset() {
    this.shortcuts.set({ ...DEFAULT_SHORTCUTS });
    this.persist();
  }

  private persist() {
    this.gss.settings.shortcuts = { ...this.shortcuts() };
    this.gss.save_settings();
  }

  toggle_help() {
    this.show_help.update((value) => !value);
  }

  close_help() {
    this.show_help.set(false);
  }
}
