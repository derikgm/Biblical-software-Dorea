import { Injectable, inject } from '@angular/core';
import { BibleServices } from './bible-services';
import { MarkerServices } from './marker-services';
import { MARK_HIGHLIGHTS } from '../components/mark-highlights';

export type ChapterLookup = (chapter: number) => HTMLDivElement | undefined;

@Injectable({
  providedIn: 'root',
})
export class BibleRenderService {
  private bible_services = inject(BibleServices);
  private marker_services = inject(MarkerServices);

  calc_floating_options_position(nativeElement: HTMLDivElement, x_event: number, y_event: number) {
    const marker_width = nativeElement.getBoundingClientRect().width;
    const marker_height = nativeElement.getBoundingClientRect().height;
    const father_width = nativeElement?.parentElement?.getBoundingClientRect().width ?? 0;

    const excedent_right = father_width - (marker_width / 2 + x_event);
    const excedent_left = x_event - marker_width / 2;

    let x_pos = x_event - marker_width / 2;

    if (excedent_right < 0) x_pos = x_pos + excedent_right;
    if (excedent_left < 0) x_pos = x_pos - excedent_left;

    return {
      x: x_pos,
      y: y_event - marker_height - 12,
    };
  }

  paint_seccion(
    node: ChildNode,
    start: number,
    end: number,
    style: number,
    mark_index: number,
    mark_book: number,
    on_mark_click: (event: MouseEvent, mark_index: number, mark_book: number) => void,
  ) {
    const range = document.createRange();

    const span = document.createElement('span');
    span.classList.add(...MARK_HIGHLIGHTS[style]);

    span.onclick = (event: MouseEvent) => on_mark_click(event, mark_index, mark_book);

    range.setStart(node, start);
    range.setEnd(node, end);

    range.surroundContents(span);
  }

  paint_several_sections(
    chapter_html_div: HTMLDivElement | undefined,
    start_verse: number,
    end_verse: number,
    start_mark: number,
    end_mark: number,
    style: number,
    mark_index: number,
    mark_book: number,
    on_mark_click: (event: MouseEvent, mark_index: number, mark_book: number) => void,
  ) {
    if (!chapter_html_div) return;

    start_verse++;
    end_verse++;

    for (let i = start_verse; i <= end_verse; i++) {
      const node = chapter_html_div.childNodes[i]?.lastChild?.lastChild;

      if (node) {
        const start = i == start_verse ? start_mark : 0;
        const end = i == end_verse ? end_mark : (node.textContent?.length ?? 0);

        this.paint_seccion(node, start, end, style, mark_index, mark_book, on_mark_click);
      }
    }
  }

  apply_marks(
    get_chapter: ChapterLookup,
    on_mark_click: (event: MouseEvent, mark_index: number, mark_book: number) => void,
  ) {
    requestAnimationFrame(() => {
      setTimeout(() => {
        const marks = this.marker_services
          .marks()
          .get((this.bible_services.current_book()?.nr ?? 1) - 1);

        if (marks) {
          marks.forEach((m, index) => {
            const chapter = get_chapter(m.chapter);

            if (m.end_verse == m.start_verse) {
              const node = chapter?.childNodes[m.start_verse + 1]?.lastChild?.lastChild;

              if (node) {
                this.paint_seccion(node, m.start, m.end, m.style, index, m.book, on_mark_click);
              }
            } else {
              this.paint_several_sections(
                chapter,
                m.start_verse,
                m.end_verse,
                m.start,
                m.end,
                m.style,
                index,
                m.book,
                on_mark_click,
              );
            }
          });
        }
      }, 0);
    });
  }
}
