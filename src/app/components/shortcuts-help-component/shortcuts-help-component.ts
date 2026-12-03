import { Component, HostListener, inject } from '@angular/core';
import { FocusTrapDirective } from '../../directives/focus-trap.directive';
import {
  KeyboardShortcutsServices,
  SHORTCUT_ACTIONS,
  ShortcutAction,
} from '../../services/keyboard-shortcuts-services';
import { LanguageServices } from '../../services/language-services';

@Component({
  selector: 'app-shortcuts-help',
  imports: [FocusTrapDirective],
  templateUrl: './shortcuts-help-component.html',
})
export class ShortcutsHelpComponent {
  keyboard_services = inject(KeyboardShortcutsServices);
  lang = inject(LanguageServices);

  actions = SHORTCUT_ACTIONS;

  label(action: ShortcutAction): string {
    return this.lang.data()?.shortcuts?.[action] ?? action;
  }

  @HostListener('document:keydown.escape')
  close() {
    this.keyboard_services.close_help();
  }
}
