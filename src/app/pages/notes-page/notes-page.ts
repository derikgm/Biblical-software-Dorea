import {
  Component,
  computed,
  ElementRef,
  HostListener,
  inject,
  OnDestroy,
  signal,
  ViewChild,
} from '@angular/core';
import { LanguageServices } from '../../services/language-services';
import { invoke } from '@tauri-apps/api/core';
import { NotesServices } from '../../services/notes-services';
import { provideIcons, NgIcon } from '@ng-icons/core';
import { matLinkOffOutline, matLinkOutline } from '@ng-icons/material-icons/outline';
import { BibleServices } from '../../services/bible-services';
import { Mark } from '../../interfaces/bible-interface';
import { KeyboardShortcutsServices } from '../../services/keyboard-shortcuts-services';

@Component({
  selector: 'app-notes-page',
  templateUrl: './notes-page.html',
  providers: [
    provideIcons({
      verses: matLinkOutline,
      nonVerses: matLinkOffOutline,
    }),
  ],
  imports: [NgIcon],
})
export class NotesPage implements OnDestroy {
  @ViewChild('text_area') text_area!: ElementRef<HTMLTextAreaElement>;

  notes_services = inject(NotesServices);
  bible_services = inject(BibleServices);
  lang = inject(LanguageServices);
  keyboard_services = inject(KeyboardShortcutsServices);

  /** Retardo del autoguardado tras dejar de escribir (ms). */
  private autosave_delay = 800;
  private autosave_timeout: ReturnType<typeof setTimeout> | null = null;

  is_ready_to_save = signal(false);
  show_linked_verses = signal(true);
  linked_verses_icon = computed(() => (this.show_linked_verses() ? 'verses' : 'nonVerses'));

  jump_to_textarea(event: KeyboardEvent) {
    if (event.key == 'Enter') {
      event.preventDefault();
      this.text_area.nativeElement.focus();
    }
  }

  change_linked_verses_visibility() {
    this.show_linked_verses.update((v) => !v);
  }

  create_new_note() {
    this.notes_services.create_new_note('new_note');
  }

  update_title(event: Event) {
    const el = event.target as HTMLInputElement;
    const current_dir = this.notes_services.current_dir();
    const title = this.notes_services.current_note().title;
    const extension = this.notes_services.current_note().extension;

    this.notes_services.update_file_name(
      `${current_dir}/${title}.${extension}`,
      `${current_dir}/${el.value}.${extension}`,
      el.value,
    );
  }

  text_area_handler() {
    const content = this.text_area.nativeElement.value;

    this.notes_services.current_content.set(content);
    this.is_ready_to_save.set(content !== this.notes_services.old_content());

    this.schedule_autosave();
  }

  private schedule_autosave() {
    this.cancel_autosave();
    this.autosave_timeout = setTimeout(() => this.save_current_note(), this.autosave_delay);
  }

  private cancel_autosave() {
    if (this.autosave_timeout) {
      clearTimeout(this.autosave_timeout);
      this.autosave_timeout = null;
    }
  }

  /** Guarda la nota actual si su contenido cambió respecto al último guardado. */
  private save_current_note() {
    this.cancel_autosave();

    const note = this.notes_services.current_note();

    if (!note.title) return;

    const content = this.notes_services.current_content();

    if (content === this.notes_services.old_content()) {
      this.is_ready_to_save.set(false);
      return;
    }

    const dir = `${this.notes_services.current_dir()}/${note.title}.${note.extension}`;

    invoke('save_note', { dir, content })
      .then(() => {
        this.notes_services.old_content.set(content);
        this.is_ready_to_save.set(false);
      })
      .catch((e) => console.error('Error al guardar la nota:', e));
  }

  ngOnDestroy() {
    // Vuelca cualquier cambio pendiente antes de abandonar la página.
    this.save_current_note();
  }

  get_quote_string(indexed_verse: Mark) {
    const books = this.bible_services.bible()?.books ?? [];
    const book = books[indexed_verse.book].name;

    let quote = `(${book} ${indexed_verse.chapter + 1}:${indexed_verse.start_verse + 1}`;

    quote +=
      indexed_verse.end_verse == indexed_verse.start_verse ? ')' : `-${indexed_verse.end_verse})`;

    return quote;
  }

  @HostListener('keydown', ['$event'])
  save_note(event: KeyboardEvent) {
    if (this.keyboard_services.matches(event, 'save_note')) {
      event.preventDefault();

      const content = this.text_area.nativeElement.value;

      this.notes_services.current_content.set(content);
      this.save_current_note();
    }
  }
}
