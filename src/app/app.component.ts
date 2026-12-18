import { AfterViewInit, Component, inject, ChangeDetectionStrategy } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { SidebarComponent } from './components/sidebar-component/sidebar-component';
import { TopbarComponent } from './components/topbar-component/topbar-component';
import { LanguageServices } from './services/language-services';
import { BibleServices } from './services/bible-services';
import { FolderServices } from './services/folder-services';
import { NotesServices } from './services/notes-services';
import { SpinComponent } from './components/spin-component/spin-component';
import { GlobalSettingsServices } from './services/global-settings-services';
import { FontSettingsServices } from './services/font-settings-services';
import { SearchResultComponent } from './components/search-result-component/search-result-component';
import { FolderOptionsComponent } from './components/folder-options-component/folder-options-component';
import { MarkerServices } from './services/marker-services';
import { SearchNoteComponent } from './components/search-note-component/search-note-component';
import { SidebarSettingsServices } from './services/sidebar-settings-services';
import { KeyboardShortcutsServices } from './services/keyboard-shortcuts-services';
import { NotificationService } from './services/notification.service';
import { ShortcutsHelpComponent } from './components/shortcuts-help-component/shortcuts-help-component';
import { NotificationComponent } from './components/notification/notification.component';

@Component({
  selector: 'app-root',
  imports: [
    RouterOutlet,
    SidebarComponent,
    TopbarComponent,
    SpinComponent,
    SearchResultComponent,
    FolderOptionsComponent,
    SearchNoteComponent,
    ShortcutsHelpComponent,
    NotificationComponent,
  ],
  templateUrl: './app.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AppComponent implements AfterViewInit {
  bible_services = inject(BibleServices);
  folder_services = inject(FolderServices);
  notes_services = inject(NotesServices);
  global_settings_services = inject(GlobalSettingsServices);
  font_settings_services = inject(FontSettingsServices);
  marker_services = inject(MarkerServices);
  language_services = inject(LanguageServices);
  sidebar_settings_services = inject(SidebarSettingsServices);
  keyboard_services = inject(KeyboardShortcutsServices);
  notification_service = inject(NotificationService);

  async ngAfterViewInit() {
    this.global_settings_services.is_loading_the_app.set(true);

    await this.global_settings_services.init();

    this.sidebar_settings_services.init();
    this.keyboard_services.init();

    await Promise.all([
      this.bible_services.init(),
      this.language_services.init(),
      this.folder_services.init(),
    ]);

    // Depende de la biblia cargada
    await this.marker_services.init();

    this.font_settings_services.init();

    this.global_settings_services.is_loading_the_app.set(false);

    window.addEventListener('keydown', (event) => {
      if (this.keyboard_services.capturing()) return;

      if (this.keyboard_services.matches(event, 'toggle_note_search')) {
        event.preventDefault();
        this.notes_services.show_notes_searcher.update((v) => !v);
      } else if (event.key === 'F1') {
        event.preventDefault();
        this.keyboard_services.toggle_help();
      }
    });
  }
}
