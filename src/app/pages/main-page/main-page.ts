import {
  AfterViewInit,
  Component,
  DestroyRef,
  ElementRef,
  HostListener,
  inject,
  OnInit,
  OnDestroy,
  QueryList,
  signal,
  ViewChild,
  ViewChildren,
  computed,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FontSettingsServices } from '../../services/font-settings-services';
import { MarkerComponent } from '../../components/marker-component/marker-component';
import { BibleServices } from '../../services/bible-services';
import { VisibleDirective } from '../../directives/visible-directive';
import { provide_bible_control_icons } from '../../components/bible-icons';
import { BibleOptionComponent } from '../../components/bible-option-component/bible-option-component';
import { GlobalSettingsServices } from '../../services/global-settings-services';
import { LanguageServices } from '../../services/language-services';
import { MarkerServices } from '../../services/marker-services';
import { BibleRenderService } from '../../services/bible-render.service';
import { NotificationService } from '../../services/notification.service';
import { MarkOptionsComponent } from '../../components/mark-options-component/mark-options-component';
import { MARK_HIGHLIGHTS } from '../../components/mark-highlights';

@Component({
  selector: 'app-main-page',
  imports: [MarkerComponent, VisibleDirective, BibleOptionComponent, MarkOptionsComponent],
  providers: [provide_bible_control_icons()],
  templateUrl: './main-page.html',
})
export class MainPage implements OnInit, AfterViewInit, OnDestroy {
  @ViewChild('mark_options_component') mark_options_component!: ElementRef<HTMLDivElement>;
  @ViewChild('marker_component') marker_component!: ElementRef<HTMLDivElement>;
  @ViewChildren('verse_element') verse_elements!: QueryList<ElementRef<HTMLParagraphElement>>;
  @ViewChildren('chap_header') chap_headers!: QueryList<ElementRef<HTMLParagraphElement>>;
  @ViewChildren('div_chapter') div_chapter!: QueryList<ElementRef<HTMLDivElement>>;

  range_selected!: Range | undefined;
  visibility_range: number[] = [];

  font_settings_services = inject(FontSettingsServices);
  bible_services = inject(BibleServices);
  marker_services = inject(MarkerServices);
  bible_render = inject(BibleRenderService);
  gss = inject(GlobalSettingsServices);
  lang = inject(LanguageServices);
  notifications = inject(NotificationService);

  first_init = signal<boolean>(true);
  is_marker_open = signal<boolean>(false);
  x_marker_position = signal<number>(0);
  y_marker_position = signal<number>(0);

  is_mark_options_open = signal<boolean>(false);
  x_mark_options_position = signal<number>(0);
  y_mark_options_position = signal<number>(0);

  scrolling = false;
  current_chapter = 0;

  current_book = this.bible_services.current_book;

  /** Current view mode: 'full' (entire book) or 'chapter' (single chapter) */
  view_mode = computed(() => this.gss.settings.view_mode);

  /** Current chapter data for chapter-by-chapter view */
  current_chapter_data = computed(() => {
    const book = this.current_book();
    const chapter_num = this.bible_services.current_chapter();
    if (!book || !book.chapters || chapter_num < 1 || chapter_num > book.chapters.length) {
      return undefined;
    }
    return book.chapters[chapter_num - 1];
  });

  /** Total chapters in current book */
  total_chapters = computed(() => this.current_book()?.chapters.length ?? 0);

  /** Whether we can go to previous chapter */
  can_go_previous = computed(() => this.bible_services.current_chapter() > 1);

  /** Whether we can go to next chapter */
  can_go_next = computed(() => this.bible_services.current_chapter() < this.total_chapters());

  destroy_ref = inject(DestroyRef);

  private on_resize = (event: Event) => {
    // Only handle resize in full book view mode
    if (this.view_mode() !== 'full') return;

    event.preventDefault();

    const current_chapter = this.current_chapter;
    this.scrolling = true;

    requestAnimationFrame(() => {
      setTimeout(() => {
        this.bible_services.move_to_chapter(
          this.bible_services.current_book()?.nr ?? 1,
          current_chapter,
        );

        this.current_chapter = current_chapter;
      }, 100);
    });
  };

  ngOnDestroy(): void {
    window.removeEventListener('resize', this.on_resize);
  }

  ngOnInit(): void {
    setTimeout(() => {
      if (this.bible_services.is_jumped_from_note_page())
        this.bible_services.move_to_chapter(
          this.bible_services.current_book()?.nr ?? 1,
          this.bible_services.current_chapter(),
        );

      this.bible_services.is_jumped_from_note_page.set(true);
    }, 0);
  }

  ngAfterViewInit(): void {
    // Only add resize listener for full book view
    if (this.view_mode() === 'full') {
      window.addEventListener('resize', this.on_resize);
    }

    // Re-subscribe when view_mode changes
    // Note: we don't reactively add/remove listener here, it's handled by the view_mode check in on_resize

    this.bible_services.select_verse_to_move$
      .pipe(takeUntilDestroyed(this.destroy_ref))
      .subscribe((verse_id) => {
        requestAnimationFrame(() => {
          setTimeout(() => {
            this.scrolling = true;

            const verse = this.verse_elements.find(
              (el) => el.nativeElement.id == verse_id,
            )?.nativeElement;

            if (!verse) return;

            verse.scrollIntoView(true);
            verse.classList.add('bg-blue-400');

            const observer = new IntersectionObserver((entries) => {
              entries.forEach((entrie) => {
                if (entrie.isIntersecting) {
                  this.current_chapter = this.bible_services.current_chapter();
                  this.scrolling = false;
                  observer.disconnect();
                }
              });
            });

            observer.observe(verse);
            setTimeout(() => {
              verse.classList.remove('bg-blue-400');
            }, 3000);

            this.apply_marks();
          }, 0);
        });
      });

    this.bible_services.select_chapter_to_move$
      .pipe(takeUntilDestroyed(this.destroy_ref))
      .subscribe((chapter_id) => {
        requestAnimationFrame(() => {
          setTimeout(() => {
            this.scrolling = true;

            const chapter = this.chap_headers.find(
              (el) => el.nativeElement.id == chapter_id,
            )?.nativeElement;

            if (!chapter) return;

            chapter.scrollIntoView(true);

            const observer = new IntersectionObserver((entries) => {
              entries.forEach((entrie) => {
                if (entrie.isIntersecting) {
                  this.current_chapter = this.bible_services.current_chapter();
                  this.scrolling = false;
                  chapter_id = '';
                  observer.disconnect();
                }
              });
            });
            observer.observe(chapter);

            this.apply_marks();
          }, 0);
        });
      });
  }

  /** Navigate to previous chapter */
  go_to_previous_chapter(): void {
    if (!this.can_go_previous()) return;
    const book_nr = this.bible_services.current_book()?.nr ?? 1;
    const new_chapter = this.bible_services.current_chapter() - 1;
    this.bible_services.move_to_chapter(book_nr, new_chapter);
  }

  /** Navigate to next chapter */
  go_to_next_chapter(): void {
    if (!this.can_go_next()) return;
    const book_nr = this.bible_services.current_book()?.nr ?? 1;
    const new_chapter = this.bible_services.current_chapter() + 1;
    this.bible_services.move_to_chapter(book_nr, new_chapter);
  }

  /** Navigate to a specific chapter number */
  go_to_chapter(chapter_number: number): void {
    if (chapter_number < 1 || chapter_number > this.total_chapters()) return;
    const book_nr = this.bible_services.current_book()?.nr ?? 1;
    this.bible_services.move_to_chapter(book_nr, chapter_number);
  }

  handler_chapter_visibility(chapter: number, visible: boolean) {
    // Only used in full book view mode
    if (this.view_mode() !== 'full') return;
    if (this.scrolling) return;

    if (!visible) {
      if (chapter == this.current_chapter) {
        this.current_chapter = chapter + 1;
        this.bible_services.current_chapter.set(chapter + 1);
        this.gss.save_current_chapter((this.current_book()?.nr ?? 1) - 1, chapter + 1);
      }
    } else {
      if (chapter == this.current_chapter - 1) {
        this.current_chapter = chapter;
        this.bible_services.current_chapter.set(chapter);
        this.gss.save_current_chapter((this.current_book()?.nr ?? 1) - 1, chapter);
      }
    }
  }

  onMouseUp(event: MouseEvent) {
    this.showMarker(event);
    this.fix_selection();
    this.close_mark_options();
  }

  showMarker(event: MouseEvent) {
    if (document.getSelection() && !document.getSelection()?.isCollapsed) {
      this.range_selected = document.getSelection()?.getRangeAt(0);
      this.is_marker_open.set(true);

      const pos = this.bible_render.calc_floating_options_position(
        this.marker_component.nativeElement,
        event.layerX,
        event.layerY,
      );

      this.y_marker_position.set(pos.y);
      this.x_marker_position.set(pos.x);
    } else {
      this.is_marker_open.set(false);
    }
  }

  show_mark_options(event: MouseEvent, mark_index: number, mark_book: number) {
    this.is_mark_options_open.set(true);
    event.stopPropagation();

    const pos = this.bible_render.calc_floating_options_position(
      this.mark_options_component.nativeElement,
      event.layerX,
      event.layerY,
    );

    this.marker_services.set_current_mark(mark_book, mark_index);

    this.y_mark_options_position.set(pos.y);
    this.x_mark_options_position.set(pos.x);
  }

  close_mark_options() {
    this.is_mark_options_open.set(false);
  }

  @HostListener('wheel', ['$event'])
  changeFontSize(event: WheelEvent) {
    if (event.ctrlKey) {
      event.preventDefault();
      this.font_settings_services.changeSize(event.deltaY > 0 ? false : true);
    }
  }

  /** Atajos de teclado para el zoom (Ctrl +/-/0), accesibles sin ratón. */
  @HostListener('document:keydown', ['$event'])
  handle_keyboard_zoom(event: KeyboardEvent) {
    if (!(event.ctrlKey || event.metaKey)) return;

    const target = event.target as HTMLElement | null;

    const is_typing =
      target?.tagName == 'INPUT' || target?.tagName == 'TEXTAREA' || target?.isContentEditable;

    if (is_typing) return;

    switch (event.key) {
      case '+':
      case '=': {
        event.preventDefault();
        this.font_settings_services.changeSize(true);
        break;
      }
      case '-':
      case '_': {
        event.preventDefault();
        this.font_settings_services.changeSize(false);
        break;
      }
      case '0': {
        event.preventDefault();
        this.font_settings_services.changeSizeNumber(16);
        break;
      }
      default: {
        return;
      }
    }
  }

  fix_selection() {
    if (this.range_selected) {
      const startText = this.range_selected.startContainer.textContent;
      const endText = this.range_selected.endContainer.textContent;
      let startOffset = this.range_selected.startOffset;
      let endOffset = this.range_selected.endOffset - 1;

      let stop_overflow = 100;

      while (startText?.at(startOffset) !== ' ') {
        startOffset -= 1;
        if (--stop_overflow < 0) {
          this.notifications.error({
            code: 99,
            kind: 'unknown',
            context: 'main-page.fix_selection',
            detail: 'infinite loop guard triggered (start)',
          });
          return;
        }
      }

      stop_overflow = 100;

      while (endText?.at(endOffset) !== ' ') {
        endOffset += 1;
        if (--stop_overflow < 0) {
          this.notifications.error({
            code: 99,
            kind: 'unknown',
            context: 'main-page.fix_selection',
            detail: 'infinite loop guard triggered (end)',
          });
          return;
        }
      }

      this.range_selected.setStart(this.range_selected.startContainer, startOffset + 1);
      this.range_selected.setEnd(this.range_selected.endContainer, endOffset);
    }

    const end_node = this.range_selected?.endContainer;
    const is_verse_number = end_node?.parentElement?.tagName === 'SUP';

    if (is_verse_number) {
      this.range_selected = undefined;
      document.getSelection()?.removeAllRanges();
      this.is_marker_open.set(false);
    }
  }

  handler_selected(color: number) {
    if (this.verse_elements.length == 0) return;
    if (this.range_selected === undefined) return;

    if (this.range_selected.endContainer !== this.range_selected.startContainer) {
      const chap_parent = this.range_selected.startContainer.parentElement?.parentElement
        ?.parentElement as HTMLDivElement | null;

      if (!chap_parent) return;

      const start_verse =
        this.range_selected.startContainer.parentElement?.parentElement?.firstChild?.textContent ??
        0;
      const end_verse =
        this.range_selected.endContainer.parentElement?.parentElement?.firstChild?.textContent ?? 0;

      const start = this.range_selected.startOffset;
      const end = this.range_selected.endOffset;

      const current_book_number = (this.current_book()?.nr ?? 1) - 1;

      const mark_index = this.marker_services.marks().get(current_book_number)?.length ?? 0;

      this.bible_render.paint_several_sections(
        chap_parent,
        +start_verse - 1,
        +end_verse - 1,
        start,
        end,
        color,
        mark_index,
        current_book_number,
        (event: MouseEvent, mark_index: number, mark_book: number) =>
          this.show_mark_options(event, mark_index, mark_book),
      );

      this.marker_services.save_mark(color, +start_verse - 1, +end_verse - 1, start, end);
    } else {
      const verse =
        this.range_selected.startContainer.parentElement?.parentElement?.firstChild?.textContent ??
        1;

      this.marker_services.save_mark(
        color,
        +verse - 1,
        +verse - 1,
        this.range_selected.startOffset,
        this.range_selected.endOffset,
      );

      const span = document.createElement('span');
      span.classList.add(...MARK_HIGHLIGHTS[color]);

      this.range_selected.surroundContents(span);
      document.getSelection()?.removeAllRanges();
    }
  }

  apply_marks() {
    // In chapter view mode, we only have chapter index 0
    const get_chapter = (chapter: number) => {
      if (this.view_mode() === 'chapter') {
        return this.div_chapter.get(0)?.nativeElement;
      }
      return this.div_chapter.get(chapter)?.nativeElement;
    };

    this.bible_render.apply_marks(
      get_chapter,
      (event: MouseEvent, mark_index: number, mark_book: number) =>
        this.show_mark_options(event, mark_index, mark_book),
    );
  }
}
