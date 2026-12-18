import { Injectable, signal } from '@angular/core';

const THEME_STORAGE_KEY = 'dorea_theme';

function apply_theme(dark: boolean) {
  if (dark) document.documentElement.classList.add('dark');
  else document.documentElement.classList.remove('dark');
}

@Injectable({
  providedIn: 'root',
})
export class ThemeServices {
  /** Tema oscuro activo. Empieza en claro y `init()` carga el valor guardado. */
  theme = signal<boolean>(false);

  /**
   * Lee el tema persistido y lo aplica al documento.
   * Se llama desde el arranque de la app (ngOnInit de AppComponent), no desde el
   * constructor: el servicio no tiene efectos secundarios hasta que se inicializa.
   */
  init() {
    this.theme.set(localStorage.getItem(THEME_STORAGE_KEY) === 'dark');
    apply_theme(this.theme());
  }

  changeTheme() {
    const next = !this.theme();

    this.theme.set(next);
    apply_theme(next);
    localStorage.setItem(THEME_STORAGE_KEY, next ? 'dark' : 'light');
  }
}
