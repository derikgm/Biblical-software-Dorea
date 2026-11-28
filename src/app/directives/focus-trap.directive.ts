import {
  AfterViewInit,
  Directive,
  ElementRef,
  HostListener,
  inject,
  OnDestroy,
} from '@angular/core';

const FOCUSABLE_SELECTOR = [
  'a[href]',
  'button:not([disabled])',
  'input:not([disabled])',
  'select:not([disabled])',
  'textarea:not([disabled])',
  '[tabindex]:not([tabindex="-1"])',
].join(',');

/**
 * Atrapa el foco dentro del elemento anfitrión mientras está montado:
 * enfoca el primer control al abrir, cicla con Tab/Shift+Tab y devuelve el
 * foco al elemento previo al cerrarse. Pensada para menús contextuales y modales.
 */
@Directive({
  selector: '[appFocusTrap]',
})
export class FocusTrapDirective implements AfterViewInit, OnDestroy {
  private readonly el = inject<ElementRef<HTMLElement>>(ElementRef);
  private previously_focused: HTMLElement | null = null;

  ngAfterViewInit(): void {
    this.previously_focused = document.activeElement as HTMLElement | null;

    // Espera al layout para que offsetParent sea fiable.
    setTimeout(() => this.focus_first(), 0);
  }

  ngOnDestroy(): void {
    this.previously_focused?.focus?.();
  }

  @HostListener('keydown', ['$event'])
  on_keydown(event: KeyboardEvent): void {
    if (event.key !== 'Tab') return;

    const items = this.focusable_elements();

    if (items.length === 0) {
      event.preventDefault();
      this.el.nativeElement.focus();
      return;
    }

    const first = items[0];
    const last = items[items.length - 1];
    const active = document.activeElement as HTMLElement | null;
    const inside = active != null && this.el.nativeElement.contains(active);

    if (event.shiftKey) {
      if (!inside || active === first) {
        event.preventDefault();
        last.focus();
      }
    } else if (!inside || active === last) {
      event.preventDefault();
      first.focus();
    }
  }

  private focus_first(): void {
    const items = this.focusable_elements();

    if (items.length > 0) {
      items[0].focus();
      return;
    }

    this.el.nativeElement.setAttribute('tabindex', '-1');
    this.el.nativeElement.focus();
  }

  private focusable_elements(): HTMLElement[] {
    return Array.from(
      this.el.nativeElement.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR),
    ).filter((element) => element.offsetParent !== null || element === document.activeElement);
  }
}
