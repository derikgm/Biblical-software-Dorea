import {
  AfterViewInit,
  Component,
  ElementRef,
  HostListener,
  inject,
  QueryList,
  signal,
  ViewChild,
  ViewChildren,
} from '@angular/core';
import { FolderServices } from '../../services/folder-services';
import { NotesServices } from '../../services/notes-services';
import { Note } from '../../interfaces/tree-folder-interfaces';
import { Router } from '@angular/router';
import { SidebarSettingsServices } from '../../services/sidebar-settings-services';
import { FocusOnCreateDirective } from '../../directives/focus-on-create.directive';
import { FocusTrapDirective } from '../../directives/focus-trap.directive';
import { MarkerServices } from '../../services/marker-services';
import { GlobalSettingsServices } from '../../services/global-settings-services';
import { folder_label, folder_of, matches_search } from '../../helpers/search';

@Component({
  selector: 'app-search-note',
  imports: [FocusOnCreateDirective, FocusTrapDirective],
  templateUrl: 'search-note-component.html',
})
export class SearchNoteComponent implements AfterViewInit {
  @ViewChild('filter_input') filter_input!: ElementRef<HTMLInputElement>;
  @ViewChildren('note') html_notes!: QueryList<ElementRef<HTMLInputElement>>;

  folder_services = inject(FolderServices);
  notes_services = inject(NotesServices);
  sidebar_settings_services = inject(SidebarSettingsServices);
  marker_services = inject(MarkerServices);
  global_settings_services = inject(GlobalSettingsServices);
  router = inject(Router);
  notes_array = this.folder_services.notes_array;

  notes = signal<Note[]>([]);
  folder_filter = signal<string>('');

  selected_item = signal<number>(-1);

  ngAfterViewInit() {
    this.filter_input.nativeElement.value =
      this.global_settings_services.settings.notes_search_query ?? '';

    this.filter_notes();
  }

  /** Carpetas disponibles, derivadas de la ruta de cada nota. */
  folder_options() {
    const folders = new Map<string, string>();

    for (const note of this.notes_array()) {
      const folder = folder_of(note.dir);

      if (!folders.has(folder)) folders.set(folder, folder_label(folder) || '/');
    }

    return Array.from(folders, ([dir, label]) => ({ dir, label })).sort((a, b) =>
      a.label.localeCompare(b.label),
    );
  }

  change_folder_filter(event: Event) {
    this.folder_filter.set((event.target as HTMLSelectElement).value);
    this.filter_notes();
  }

  /** Filtra por texto (título o ruta) y por carpeta. */
  filter_notes() {
    const query = this.filter_input.nativeElement.value;
    const folder = this.folder_filter();
    const filter_notes: Note[] = [];

    for (const note of this.notes_array()) {
      if (folder && folder_of(note.dir) !== folder) continue;

      if (matches_search(note.title, query) || matches_search(note.dir, query)) {
        filter_notes.push(note);
      }
    }

    this.notes.set(filter_notes);
    this.selected_item.set(filter_notes.length > 0 ? 0 : -1);

    this.global_settings_services.settings.notes_search_query = query;

    if (filter_notes.length > 0) this.apply_selector(0, true);
  }

  jump_to_note_page(note_index: number, event: Event | null = null) {
    if (event) event.stopPropagation();

    if (note_index == -1 || note_index >= this.notes().length) return;
    const note = this.notes()[note_index];

    if (this.notes_services.is_from_link_note()) {
      const mark = this.marker_services.current_mark_selected();

      if (mark != null) note.linked_marks.push(mark);

      this.marker_services.save_linked_mark(note);
      this.notes_services.is_from_link_note.set(false);
    } else {
      this.notes_services.open_file(note, undefined);
      this.sidebar_settings_services.anchor_handler(1);
      this.router.navigate(['/notes']);
    }

    this.close();
  }

  @HostListener('document:keydown.escape')
  close() {
    this.global_settings_services.save_settings();
    this.notes_services.show_notes_searcher.set(false);
  }

  handler_filter(event: KeyboardEvent) {
    const notes_shown_length = this.notes().length;
    const key = event.key;

    if (notes_shown_length === 0) return;

    if (key == 'ArrowDown') {
      event.preventDefault();

      this.selected_item.update((v) =>
        v == notes_shown_length - 1 ? notes_shown_length - 1 : ++v,
      );
      this.apply_selector(this.selected_item(), true);
    } else if (key == 'ArrowUp') {
      event.preventDefault();

      this.selected_item.update((v) => (v <= 0 ? 0 : --v));
      this.apply_selector(this.selected_item(), false);
    } else if (key == 'Enter') {
      this.jump_to_note_page(this.selected_item());
    }
  }

  apply_selector(current_index: number, is_up: boolean) {
    const html_note = this.html_notes.get(current_index)?.nativeElement;
    const previous_html_note = this.html_notes.get(current_index + (is_up ? -1 : 1))?.nativeElement;

    if (!html_note) return;

    html_note.classList.add('bg-note');

    if (previous_html_note) previous_html_note.classList.remove('bg-note');

    html_note.scrollIntoView({ block: 'nearest' });
  }
}
