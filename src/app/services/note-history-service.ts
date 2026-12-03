import { Injectable, signal } from '@angular/core';

@Injectable({
  providedIn: 'root',
})
export class NoteHistoryService {
  private history = signal<string[]>([]);
  private index = signal<number>(-1);

  can_undo = signal<boolean>(false);
  can_redo = signal<boolean>(false);

  record(content: string) {
    const current_history = this.history();
    const current_idx = this.index();

    // Si el contenido es idéntico al actual en el historial, no duplicar
    if (current_idx >= 0 && current_history[current_idx] === content) {
      return;
    }

    // Truncar historial futuro al realizar un nuevo cambio
    const new_history = current_history.slice(0, current_idx + 1);
    new_history.push(content);

    // Limitar historial a 50 estados para evitar uso excesivo de memoria
    if (new_history.length > 50) {
      new_history.shift();
    } else {
      this.index.set(new_history.length - 1);
    }

    this.history.set(new_history);
    this.update_flags();
  }

  undo(): string | null {
    const idx = this.index();
    if (idx <= 0) return null;

    const new_idx = idx - 1;
    this.index.set(new_idx);
    this.update_flags();
    return this.history()[new_idx] ?? null;
  }

  redo(): string | null {
    const history = this.history();
    const idx = this.index();
    if (idx >= history.length - 1) return null;

    const new_idx = idx + 1;
    this.index.set(new_idx);
    this.update_flags();
    return this.history()[new_idx] ?? null;
  }

  reset(initial_content: string) {
    this.history.set([initial_content]);
    this.index.set(0);
    this.update_flags();
  }

  private update_flags() {
    const idx = this.index();
    const len = this.history().length;
    this.can_undo.set(idx > 0);
    this.can_redo.set(idx < len - 1);
  }
}
