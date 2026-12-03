import { Injectable, inject, signal } from '@angular/core';
import { GlobalSettingsServices } from './global-settings-services';

@Injectable({
  providedIn: 'root',
})
export class SidebarSettingsServices {
  gss = inject(GlobalSettingsServices);

  min_sidebar_extended_width = 8;
  click_position_init = 0;
  sidebar_extended_size_init = 0;
  movement_capture_function: (e: MouseEvent) => void = () => {};

  /** Indica si el panel lateral extendido está abierto (se alterna al pulsar su ancla). */
  extended_sidebar_open = signal<boolean>(false);
  sidebar_extended_size = signal<number>(13);
  enabled_extended_sidebar_resizing = signal<boolean>(false);

  current_path = signal<CurrentPath>(CurrentPath.BIBLE);

  /** Restaura el estado guardado del panel lateral. */
  init() {
    this.extended_sidebar_open.set(this.gss.settings.sidebar_open ?? false);
    this.sidebar_extended_size.set(this.gss.settings.sidebar_size ?? 13);
  }

  private persist() {
    this.gss.settings.sidebar_open = this.extended_sidebar_open();
    this.gss.settings.sidebar_size = this.sidebar_extended_size();
    this.gss.save_settings();
  }

  enabled_resizing(e: MouseEvent) {
    this.enabled_extended_sidebar_resizing.set(true);
    this.click_position_init = e.x;
    this.sidebar_extended_size_init = this.sidebar_extended_size();

    this.movement_capture_function = (event: MouseEvent) => {
      const size = this.sidebar_extended_size_init - (this.click_position_init - event.x) / 16;
      this.extended_sidebar_open.set(size > this.min_sidebar_extended_width);
      this.sidebar_extended_size.update(() => (size < this.min_sidebar_extended_width ? 13 : size));
    };

    const stop = () => {
      this.disable_resizing();
      this.persist();
      document.removeEventListener('mouseup', stop);
    };

    document.addEventListener('mousemove', this.movement_capture_function);
    document.addEventListener('mouseup', stop);
  }

  disable_resizing() {
    this.enabled_extended_sidebar_resizing.set(false);
    document.removeEventListener('mousemove', this.movement_capture_function);
  }

  anchor_handler(anchor: number) {
    if (anchor == this.current_path()) this.extended_sidebar_open.update((v) => !v);

    if (anchor == -1) this.extended_sidebar_open.set(false);

    this.current_path.set(anchor);
    this.persist();
  }
}

export enum CurrentPath {
  BIBLE,
  NOTES,
}
