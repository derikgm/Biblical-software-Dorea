import { inject, Injectable, signal } from '@angular/core';
import { Mark } from '../interfaces/bible-interface';
import { Note } from '../interfaces/tree-folder-interfaces';
import { BibleServices } from './bible-services';
import { IpcService } from './ipc.service';

@Injectable({
  providedIn: 'root',
})
export class MarkerServices {
  private readonly ipc = inject(IpcService);

  marks = signal<Map<number, Mark[]>>(new Map());
  bible_services = inject(BibleServices);

  current_mark_selected = signal<Mark | null>(null);

  async init() {
    const bible = this.bible_services.bible()?.abbreviation;
    if (bible == '' || !bible) return;

    const marks_result = await this.ipc.invokeSafe<Mark[]>('get_marks', { bible });
    const marks = marks_result;
    const new_marks = new Map<number, Mark[]>();

    marks.forEach((m) => {
      const existing = new_marks.get(m.book);

      if (existing) existing.push(m);
      else new_marks.set(m.book, [m]);
    });

    this.marks.set(new_marks);
  }

  async save_mark(
    style: number,
    start_verse: number,
    end_verse: number,
    start: number,
    end: number,
  ) {
    const mark: Mark = {
      style,
      start,
      end,
      book: (this.bible_services.current_book()?.nr ?? 1) - 1,
      chapter: this.bible_services.current_chapter() - 1,
      start_verse,
      end_verse,
    };

    const marks = this.marks();
    const mark_key = marks.get(mark.book);

    if (
      mark_key?.some(
        (m) =>
          m.style === mark.style &&
          m.book === mark.book &&
          m.chapter === mark.chapter &&
          m.start === mark.start &&
          m.end === mark.end &&
          m.start_verse === mark.start_verse &&
          m.end_verse === mark.end_verse,
      )
    )
      return;

    await this.ipc.invokeSafe<void>('save_mark', {
      mark,
      bible: this.bible_services.bible()?.abbreviation,
    });

    const new_marks = new Map(marks);
    const existing = new_marks.get(mark.book);

    new_marks.set(mark.book, existing ? [...existing, mark] : [mark]);
    this.marks.set(new_marks);
  }

  set_current_mark(book: number, index: number) {
    const mark = this.marks().get(book)?.at(index);
    if (mark) this.current_mark_selected.set(mark);
  }

  async save_linked_mark(note: Note) {
    await this.ipc.invokeSafe<void>('save_linked_mark', { note });
  }
}
