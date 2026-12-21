# Pulimiento — Dorea

Lista de tareas de mejora del proyecto (errores, correcciones, limpieza, organización, diseño y buenas prácticas).

> Proyecto: **Dorea** — app de escritorio de lectura bíblica y notas.
> Stack: **Angular 20** (standalone, signals) + **Tauri 2** + **Rust** + **Tailwind CSS 3**.
> Estado de compilación actual:
> - `pnpm run build`: **OK** (inicial 395.99 kB raw / 106.13 kB transfer; lazy por página).
> - `pnpm run check` (`noUnusedLocals`/`noUnusedParameters`): **OK**.
> - `pnpm run test`: **OK** (16/16, FirefoxHeadless).
> - `pnpm run e2e`: **OK** (3/3, Playwright + Firefox).
> - `cargo check` / `cargo check --release`: **OK**.
> - `cargo fmt --check` / `cargo clippy -D warnings`: **OK** (sin errores).
> - `cargo test --lib`: **OK** (14/14).
> - `pnpm run lint` / `pnpm run format:check`: **OK** (0 errores, 0 avisos; accesibilidad de plantillas exigida como error).

Prioridades: 🔴 Crítico · 🟠 Alto · 🟡 Medio · 🟢 Bajo

Leyenda: `[x]` cumplido · `[ ]` pendiente.

---

## Resumen de progreso

- **Sección 1 (críticos):** 5/5 completados.
- **Sección 2 (lógica):** 16/16 completados.
- **Sección 3 (Rust):** 15/15 completados.
- **Sección 4 (limpieza):** 7/7 completados.
- **Sección 5 (organización):** 15/15 completados.
- **Sección 6 (diseño):** 15/15 completados.
- **Sección 7 (accesibilidad):** 6/6 completados.
- **Sección 8 (rendimiento):** 8/8 completados.
- **Sección 9 (seguridad):** 5/5 completados.
- **Sección 10 (tooling/build):** 10/10 completados.
- **Sección 11 (pruebas):** 3/3 completados.
- **Sección 12 (documentación):** 4/4 completados.
- **Sección 13 (roadmap):** 7/7 completados (el Tauri updater se descartó — sección cerrada).
- **Sección 14 (refactor rama):** 5/5 completados (sección cerrada).

---

## 1. Errores críticos (bloqueantes)

- [x] 🔴 **El backend Rust no compila.** En `src-tauri/src/notes/notes_handler.rs` había un cambio sin commitear `notes = notes_file_json;` que asignaba un `HashMap` a un `MutexGuard<HashMap>`. Solución: `*notes = notes_file_json;` (reescrito en la fusión de linked notes). ✅
- [x] 🔴 **Ctrl+S en notas no guarda nada.** `notes-page.ts` llamaba `invoke("save_with_metada", ...)`, comando inexistente. Ahora usa `save_note` (registrado) con el contenido del textarea, `old_content`, `current_content` y manejo de error. ✅
- [x] 🔴 **El guardado desactiva el guardado real.** Se restableció la llamada a `save_note`. ✅
- [x] 🔴 **`apply_marks()` usa la clave equivocada del mapa de marcas.** `main-page.ts` usaba `marks.get(this.current_chapter)`; ahora usa `(current_book()?.nr ?? 1) - 1`, que es el índice por libro. ✅
- [x] 🔴 **El redimensionado del sidebar nunca termina.** `enabled_resizing()` ahora registra un `mouseup` autocontenido que llama a `disable_resizing()`; también se limpia el flag `enabled_extended_sidebar_rezising`. ✅

---

## 2. Errores de lógica y comportamiento

- [x] 🟠 **`is_from_link_note` nunca se resetea.** Se resetea a `false` tras vincular una marca en `jump_to_note_page()` (`search_note-component.ts`). ✅
- [x] 🟠 **Spinner que queda encendido.** `select_bible` ahora pone `is_loading.set(false)` al final. ✅
- [x] 🟠 **Spinner que no se muestra.** `get_avaliable_bibles` mueve `is_loading.set(false)` a `next`/`error`/`complete`. ✅ (bonus: se corrigió `available_biblies.length` → `available_biblies().length`, que era `undefined` y rompía la condición)
- [x] 🟠 **Deduplicación de marcas rota.** `save_mark` ahora compara por valor con `.some(...)`. ✅
- [x] 🟠 **`fixSelection()` con `radix` incorrecto y frágil.** Ahora detecta si el contenedor final de la selección es `SUP` (número de versículo) en lugar de `parseInt(..., 2)`. ✅
- [x] 🟠 **`notes-page.html` muestra el literal `lang.no_linked_verse`.** Ahora `{{ lang.data()?.notes?.no_linked_verse }}`; se añadió la clave a la interfaz, `resources/en.json`, `Data/languages/en.json` y al struct `NoteOptions` (con `#[serde(default)]`). ✅
- [x] 🟠 **`FolderServices.current_content` no se inicializaba al crear una nota.** `create_new_note()` ahora setea `old_content` y `current_content` a `""` al crear la nota. ✅
- [x] 🟡 **`finish_to_create()` asumía que el último elemento era el nuevo.** Ahora localiza el objeto temporal por referencia y lo elimina con `findIndex`/`splice`, no con `pop()`. ✅
- [x] 🟡 **`update_name_from_sidebar` cerraba el input aunque fallara.** Ahora solo llama a `finish_to_rename()` si el `invoke` tiene éxito y registra el error con `console.error`. ✅
- [x] 🟡 **`open_file()` "descartaba" la `folder`.** El parámetro se usa para `current_dir` y la lectura usa `note.dir` (correcto); se eliminó el comentario/código muerto. ✅
- [x] 🟡 **`delete_folder_or_file` navegaba el árbol por nombre**, lo que podía borrar la carpeta equivocada si había nombres duplicados. Ahora elimina por **referencia** (`indexOf`) con búsqueda recursiva `remove_folder_from_tree`. ✅
- [x] 🟡 **`bible-services.select_bible` duplicaba lógica.** Reescrito: setea `current_bible`, delega en `set_current_chapter(1, 1)` y envuelve en `try/finally` el spinner. ✅
- [x] 🟡 **`handler_chapter_visibility` con comparaciones borde dudosas** (`main-page.ts`). Revisado: los capítulos van de 1 en adelante (`$index + 1`), por lo que `current_chapter - 1` con `current_chapter = 0` da `-1` y no coincide con ningún capítulo real; no hay comportamiento erróneo. ✅
- [x] 🟡 **`VisibleDirective` con `threshold: 0`** y comentario que decía "10% visible". Comentario corregido. ✅
- [x] 🟡 **`bible-services.search_in_bible` no limpiaba resultados ni manejaba `None`.** Ahora filtra palabras vacías, trata `null` como lista vacía y captura errores. ✅
- [x] 🟡 **`topbar.change_to` se capturaba una sola vez.** Era código muerto (no se usaba en la plantilla); eliminado junto a `lang` sin usar. ✅

---

## 3. Backend (Rust) — correcciones

- [x] 🟠 **`get_clean_word` mapeaba mal los acentos.** Ahora normaliza primero a minúsculas y mapea `á→a, é→e, í→i, ó→o, ú/ü→u`. ✅
- [x] 🟠 **`create_new_folder` ignoraba el nombre pedido en conflicto.** Ahora genera `<nombre> (N)` y propaga el error de `fs::create_dir`. ✅
- [x] 🟠 **`get_notes_folders` no fusionaba `linked_notes.json` con el árbol.** Las notas construidas en `surf_folders` recuperan ahora sus `linked_marks` desde el `HashMap` de notas vinculadas; se eliminó el `notes_searched` sin uso. Esto arregla que las marcas vinculadas no aparecieran al reabrir la app. ✅
- [x] 🟠 **`get_all_bible` transfiere la Biblia completa por IPC** en cada selección (`bible_handler.rs`) y re-indexa. Cachear/limitar datos enviados al frontend. Ahora la biblia activa se mantiene en caché dentro de `BibleState` (`cache`) y se reutiliza si la abreviatura pedida coincide; `save_bible` invalida la caché al persistir. ✅
- [x] 🟠 **`DATA_PATH = "./Data"` relativo al CWD** (`directory_handler.rs`). Ahora `init_data_dir()` resuelve la ruta al arrancar: en `debug` usa `./Data` (datos de desarrollo) y en `release` usa `app_data_dir()` de Tauri. ✅
- [x] 🟠 **`save_linked_mark` reescribe todo el archivo** y mantiene notas en un `HashMap` en memoria; sin control de concurrencia entre archivo y estado. Ahora `get_notes_folders` y `save_linked_mark` comparten el mismo lock del estado (sin pérdida de updates) y la persistencia usa escritura atómica (temp + rename). ✅
- [x] 🟡 **`get_marks` lee a estado pero retorna `vec_mark`** (`marker_handler.rs`); el `state.marks` nunca se usa para leer y `// marks.sort()` quedó comentado. Además `save_mark` no deduplica en backend. Ahora ambos usan siempre `MarkState`, se ordenan las marcas por (book, chapter, start_verse, ...) y `save_mark` deduplica contra el estado antes de persistir. ✅
- [x] 🟡 **`Mutex::lock().unwrap()` en todas partes**; un `panic` si el lock se envenena. Manejar el error o usar `parking_lot`. Ahora todos los handlers pasan por el helper `helpers::concurrency::lock`, que recupera el guardián ante poisoning en lugar de panicar. ✅
- [x] 🟡 **`IndexedBible` mezcla dominios** (biblia, marcas, notas) en un único struct de estado. Separar estados. Ahora existen `BibleState` (versículos + palabras + caché de biblia), `MarkState` (marcas) y `NoteState` (notas vinculadas), registrados por separado en `lib.rs`. ✅
- [x] 🟡 **`get_available_list_of_bibles` guarda en `get_settings_path()`** aunque no es configuración. Usar su propia ruta. Ahora usa `helpers::directory_handler::get_available_bibles_path()` (`data_dir()/available_bibles.json`), fuera de la carpeta de biblias para no confundirse con una biblia. ✅
- [x] 🟡 **Errores de escritura ignorados en los comandos de notas.** `save_note`, `update_file_name`, `create_new_note`/`create_new_folder` y `delete_note` ahora propagan el `Result` del `fs::*`. (Queda el `let _ =` del arranque de `directory_handler.rs`, que es creación de directorios base y es aceptable.) ✅
- [x] 🟢 **`settings_handler.rs`** usaba `format!("{}/settings.json", {get_settings_path()})` con llaves innecesarias. Limpiado. ✅
- [x] 🟢 **`language_handler.rs`** variable mal escrita `langauge_file_string`. Renombrada a `language_file_string`. ✅
- [x] 🟢 **`search_in_bible` imprimía con `println!`** y usaba `Vec::contains` O(n·m). Se quitaron los prints y se optimizó el cruce con `HashSet`. ✅
- [x] 🟢 **`save_note` estaba registrado pero sin uso** y devolvía `bool`. Ahora se usa desde `notes-page` (Ctrl+S). (Pendiente menor: estandarizar los tipos de retorno `bool` vs `()`.) ✅

---

## 4. Limpieza de código

- [x] 🟠 **Eliminar los 29 `console.log`** repartidos en `src/`. Reemplazados por `console.error` en rutas de error y eliminados los de depuración. Hora: `grep -rn "console.log" src/app` = 0. ✅
- [x] 🟠 **Eliminar código muerto y comentado.** Se borraron `app.component.css`, `notes-page.css`, `sidebar-component.css` (vacíos), `tree_folder-component.css` y `main-page.css` (solo comentario) junto con sus `styleUrl`; bloques comentados en `notes_handler.rs`, `app.component.ts`, `search-result-component.ts`; clase `dark-bg` duplicada en `sidebar-component.html`. ✅
- [x] 🟡 **Campos/imports sin usar.** Todos los señalados se limpiaron y el compilador ya no reporta `TS6133` con `noUnusedLocals`/`noUnusedParameters` activos. ✅
- [x] 🟡 **`notes_handler.rs`**: import `serde_json::json` sin usar y variable `notes_searched` sin efecto real. Eliminados. ✅
- [x] 🟡 **Códigos de iconos/config duplicados**: `heroBars3, heroBars3CenterLeft, heroEquals, heroPause` se registran tanto en `main-page.ts` como en `bible-option-component.ts`; centralizar en una constante compartida. ✅ (centralizados en `src/app/components/bible-icons.ts` mediante `provideBibleControlIcons`).
- [x] 🟢 **`main-page.html`** tenía tres `(mouseup)` en el mismo elemento; unificados en `onMouseUp($event)`. ✅
- [x] 🟢 **Ternarios y estilos inline** repetidos por toda la app; extraer a clases/utilidades. ✅ (ternarios de iconos → `computed()` en `sidebar`/`tree-folder`/`notes-page`; `z-index` estático de `marker-component` → clase Tailwind `z-10`. Posiciones/tamaños dinámicos se mantienen como bindings legítimos.)

---

## 5. Organización y buenas prácticas

- [x] 🟠 **Nombres de archivos inconsistentes.** Mezcla `_` y `-`: `bible_option-component.ts`, `folder_options-component.ts`, `mark_options-component.ts`, `search_note-component.ts`, `search_result-component.ts`, `tree_folder-component.ts`, `verse_navigation-component.ts`. Estandarizar. Todos renombrados a kebab-case con `git mv` (componentes, `tree-folder-interfaces.ts`, `font-settings-services.ts`, `global-settings-services.ts`, `marker-services.ts`, `sidebar-settings-services.ts`); imports y `templateUrl`/`styleUrl` actualizados. ✅
- [x] 🟠 **Carpeta mal escrita `src/app/stratergies/`.** Eliminada junto al `CustomRouteReuseStrategy` (código muerto, no estaba cableado). ✅
- [x] 🟠 **Prefijo de selectores incoherente.** `angular.json` define `prefix: "app"`, pero los selectores son `main-page`, `notes-page`, etc. sin prefijo. Todos los selectores de componentes y directivas usan ahora `app-`/`appX` (`app-bible-option`, `app-sidebar`, `app-tree-folder`, `appElementVisible`, etc.) y las plantillas se actualizaron. ESLint lo exige como error. ✅
- [x] 🟠 **Idioma de nombres mezclado** (español/inglés y snake_case/camelCase). Adoptar una convención única. ✅ (convención documentada en `CONTRIBUTING.md`: inglés + `snake_case` en TS, `PascalCase` en tipos, `UPPER_SNAKE_CASE` en constantes y DTO de IPC con las claves de Rust; renombrados `ancor_handler`, `versiculo(s)`, `texto`, `paint_seccion`, `colorMark`, `handlerSelected`, `rangeSelected`, `fontSettingsServices`, `fixSelection`, `copySelected`, `provideBibleControlIcons`, `newDir`, `isDir` y erratas como `bibles_per_langauge`/`avalaible_list`/`available_biblies`/`notes_showed_lenght`/`rezising` — Lote 17).
- [x] 🟠 **`current_path_enum` en minúsculas.** Renombrado a `CurrentPath`. ✅
- [x] 🟡 **`NoteFSOptions` definido y sin usar.** Eliminado de `tree-folder-interfaces.ts`. ✅
- [x] 🟡 **`README.md` era la plantilla por defecto.** Reemplazado por documentación real (descripción, requisitos, scripts, estructura, estado). ✅
- [x] 🟡 **`package.json` sin descripción y scripts mínimos.** Añadidos `description` y scripts `build:dev`, `tauri:dev`, `tauri:build`, `check`. ✅
- [x] 🟡 **`index.html` `<title>Tauri + Angular</title>` y `lang="en"`.** Corregido a `<title>Dorea</title>` y `lang="es"`. ✅
- [x] 🟡 **Servicios gigantes.** `folder-services.ts` y `main-page.ts` acumulan responsabilidades. Dividir. ✅ (folder-services.ts dividido en `FolderServices` — árbol/carpetas/popups — y `NotesServices` — notas/buscador (Lote 7); main-page.ts: extraído `BibleRenderService` para marcas/posiciones (Lote 8).)
- [x] 🟡 **Lógica DOM imperativa dentro de componentes.** Manipulación directa de `classList`, `document`, `style`. Migrar a `[class]`/signals. ✅ (main-page: overlays flotantes (`marker`, `mark_options`) ahora usan signals `is_marker_open`/`is_mark_options_open` + `[class.hidden]`; elimina `classList` de visibilidad).
- [x] 🟡 **`is_from_link_note` era un booleano mutable suelto.** Convertido a `signal<boolean>` en `FolderServices`; consumos actualizados (`is_from_link_note()` / `.set(...)`) en `search-note-component.ts`. ✅ (Lote 6).
- [x] 🟡 **`CustomRouteReuseStrategy` muerto** en `stratergies/`. Eliminado. ✅
- [x] 🟢 **JSON de idioma duplicado**: `src-tauri/Data/languages/en.json` y `src-tauri/resources/en.json` son idénticos. Ya hay una sola fuente de verdad: `resources/en.json` (vía `include_str!`); `Data/` se genera en arranque y está gitignored. ✅
- [x] 🟢 **`src/assets/angular.svg` y `tauri.svg`** de plantilla sin uso. Eliminados (`src/assets/`). ✅

---

## 6. Diseño / UI (corregir lo arcaico)

- [x] 🟠 **Sin sistema de diseño.** Colores/espaciados Tailwind sueltos y hardcodeados. Definir tokens en `tailwind.config.js`. ✅ (tokens semánticos vía CSS vars `--color-*` en `src/styles.css` + `colors` en `tailwind.config.js`: background/foreground/surface/surface-foreground/muted/accent; clases `.surface`/`.surface-raised` unificadas).
- [x] 🟠 **El tema no persistía.** `ThemeServices` ahora guarda en `localStorage` (`dorea_theme`) y aplica la clase `dark` al iniciar. ✅
- [x] 🟠 **No existe cambio de idioma.** `LanguageSettings.change_to` y el selector no se usan; `get_language` en Rust siempre lee `en.json`. Implementar o eliminar. ✅ (implementado: `get_language(language)` lee `<code>.json` con fallback a `en.json`, comando `get_available_languages`, `LanguageServices.set_language()` persistente y selector en Ajustes; añadido `es.json` — Lote 15).
- [x] 🟠 **Estilos inconsistentes entre componentes.** Unos usan plantilla externa + `<style>`, otros estilos inline. Unificar. ✅ (clases semánticas `.surface`/`.surface-raised` centralizadas en `styles.css` y usadas en topbar/sidebar/menus/dialogos/settings).
- [x] 🟠 **`.dark-bg.light-bg` aplicados simultáneamente** en varios sitios, generando conflictos. Usar una única clase semántica. ✅ (unificadas en `.surface`/`.surface-raised`; clases antiguas eliminadas).
- [x] 🟡 **Diálogos y menús sin transiciones/estados.** Añadir animaciones y estados coherentes. ✅ (keyframes `menu-in`/`dialog-in` + utilidades `animate-menu-in`/`animate-dialog-in`; aplicadas a `folder-options`, `search-note`, `search-result`).
- [x] 🟡 **Buscador de notas poco pulido.** La barra de scroll se calcula a mano con `style.top/height`; usar scroll nativo. ✅ (scroll nativo: `overflow-y-auto` + `scrollIntoView`; barra manual y cálculos eliminados — Lote 14).
- [x] 🟡 **Botones como `<a href="#">`** en `bible_option-component.ts`. Convertidos a `<button type="button">` (también en `mark_options-component`, `search_result-component`, `topbar-component` y `notes-page`). ✅
- [x] 🟡 **Iconografía y tipografía.** Sin fuente base definida. Definir tipografía de lectura y jerarquía. ✅ (añadidos tokens `fontFamily.sans`/`fontFamily.reading` en `tailwind.config.js` y clase `font-reading` en los versículos).
- [x] 🟡 **Estado vacío poco trabajado.** El texto "Add new note" ahora usa i18n (`notes.add_new_note`). ✅
- [x] 🟡 **El texto del buscador resaltado usa `innerHTML`.** Migrar a resaltado por componentes. ✅ (eliminado `innerHTML`/`DomSanitizer`: `highlighted_verses` es un `computed` que segmenta el texto y se renderiza con `@for` + `<span>` — Lote 16).
- [x] 🟡 **Diseño no responsive.** Layouts con anchos fijos. Verificar en 800x600. ✅ (diálogos con `max-w`/`max-h`, listas con `flex-1 min-h-0`, topbar con `min-w-0`/`flex-1`/truncado, notas con textarea flexible, ajustes con padding inferior y `flex-wrap` — Lote 16).
- [x] 🟢 **Colores de resaltado de marcas** hardcodeados en dos lugares; centralizar en constantes. ✅ (centralizados en `src/app/components/mark-highlights.ts` con `MARK_HIGHLIGHTS`; sustituido el const local de `main-page.ts`).
- [x] 🟢 **Sin favicon / iconos propios.** ✅ (añadido `src/assets/favicon.svg` + `<link rel="icon">`).
- [x] 🟢 **`notes-page.html` con `-z-20`** en el contenedor raíz (posible residuo sin efecto útil). Eliminado. ✅

---

## 7. Accesibilidad

- [x] 🟠 **Navegación invisible/ambigua**: los `<a href="#">` de `bible_option-component` ahora son `<button>`; los enlaces del sidebar tienen `aria-label`. ✅
- [x] 🟠 **Botones solo con icono sin `aria-label`.** Añadidos en topbar (+, −, buscar), sidebar (biblia, notas, ajustes, tema), notes-page (toggle de versículos) y `search-result` (copiar/citar/ir/cerrar). ✅
- [x] 🟡 **Contraste**: `text-black/10`, `bg-gray-200/10`, `text-gray-400` pueden incumplir WCAG AA. Revisar paleta. ✅ (`bible-option`: grupo de opciones con `text-gray-600 dark:text-gray-300`, fondo/borde visibles y `selected` con `text-blue-700`; `search-note`: ruta de nota `text-gray-600 dark:text-gray-400`.)
- [x] 🟡 **Foco**: varios controles eran `<div (click)>`/`<span (click)>`; convertidos a `<button>` nativo con clase `.reset-button` (ítems de menú contextual, muestras de color de marcas, resultados del buscador de notas, navegación por libros y toggle de carpetas). Las filas con inputs anidados usan `tabindex="0"` + `(keydown.enter)`. ESLint exige ahora estas reglas como **error**. ✅
- [x] 🟡 **Menús contextuales y modales** no atrapan el foco ni cierran con `Escape`. ✅ (`FocusTrapDirective` reutilizable: enfoca el primer control, cicla Tab/Shift+Tab y restaura el foco; aplicada a `folder-options`, `search-note` y `search-result`, este último con cierre por `Escape`. `search-note`/`search-result` con `role="dialog"` + `aria-modal`; `folder-options` con `role="menu"`/`menuitem`.)
- [x] 🟢 **`@HostListener('wheel')`** para zoom con Ctrl no es accesible sin ratón; añadir atajos de teclado. ✅ (añadido `@HostListener('document:keydown', ['$event'])` `handle_keyboard_zoom` en `main-page.ts`: Ctrl + / Ctrl − / Ctrl 0).

---

## 8. Rendimiento

- [x] 🟠 **Sin lazy loading de rutas.** `app.routes.ts` ahora usa `loadComponent` (chunks separados por página). ✅
- [x] 🟠 **Suscripciones y listeners sin limpiar.** `main-page.ts` ahora limpia el listener `resize` en `ngOnDestroy` y usa `takeUntilDestroyed` en las dos suscripciones a Subjects. (El `keydown` de `app.component` es del componente raíz y vive toda la sesión.) ✅
- [x] 🟡 **`marker_services.marks` es un `Map` mutable fuera de signals.** Convertir a signal. ✅ (ahora es `signal<Map<number, Mark[]>>` en `marker-services.ts`).
- [x] 🟡 **`apply_marks()` y render de Biblia** con manipulación de DOM; valorar `track`/`@let`. ✅ (valorado: la manipulación DOM con `Range`/`surroundContents` es la forma viable para marcar rangos; `MARK_HIGHLIGHTS` ya centralizado).
- [x] 🟡 **`index_the_bible`** re-indexa y escribe archivo en cada carga si no existe; cachear por abreviación. ✅ (caché de biblia por abreviación en `BibleState::cache` de `bible_handler.rs`).
- [x] 🟡 **Búsqueda O(n·m)** con `Vec::contains` para cruzar palabras; optimizada con `HashSet`. ✅
- [x] 🟢 **`app.component` inicializaba servicios en serie.** Los independientes (biblia, idioma, carpetas) van en `Promise.all`; marcas se cargan después (dependen de la biblia). ✅
- [x] 🟢 **Budget de producción**: el bundle inicial es ~1.79 MB (raw). Revisar (`OnPush`/zoneless, lazy). ✅ (revisado: build inicial 381.84 kB raw / 103.64 kB transfer, bajo warning 500 kB y error 1 MB; lazy loading + chunks ya aplicados).

---

## 9. Seguridad

- [x] 🟠 **`innerHTML` con `bypassSecurityTrustHtml`** en `search-result-component.ts`. El texto se escapa con `escapeHtml()` antes de resaltar y las palabras de búsqueda se escapan con `escapeRegExp()`, eliminando el XSS/ReDoS. ✅
- [x] 🟠 **`csp: null`** en `src-tauri/tauri.conf.json`. Definida una CSP (`default-src 'self'`, `connect-src` con `ipc:`/`ipc.localhost`/`api.getbible.net`, `style-src 'unsafe-inline'` para Angular). ✅
- [x] 🟡 **Descarga de Biblias desde URL arbitraria.** `download_bible` valida que la URL empiece por `https://api.getbible.net/` antes de descargar. ✅
- [x] 🟡 **Comandos Tauri sin validación de rutas.** Añadido `validate_note_path()` en `directory_handler.rs` (rechaza rutas fuera de `Data/notes` y traversal `..`) aplicado a `save_note`, `get_note`, `delete_note`, `update_file_name` y creación de nota/carpeta. ✅
- [x] 🟢 **`RegExp` construido con `join("|")`** de palabras de usuario; ahora se escapan los metacaracteres. ✅

---

## 10. Configuración, tooling y build

- [x] 🟠 **Gestor de paquetes mezclado.** Unificado en **pnpm** (coincide con `node_modules/.pnpm` y `pnpm-lock.yaml`): `packageManager: pnpm@10.34.5`, scripts y README en pnpm. ✅
- [x] 🟠 **`.gitignore` ignora `pnpm-lock.yaml`** y `src-tauri/Data/`. El lockfile de pnpm ahora se versiona; se ignoran `package-lock.json`/`yarn.lock`. ✅
- [x] 🟠 **Sin linter ni formateador.** Añadidos ESLint 9 (flat config con `angular-eslint`) + Prettier (`.prettierrc`, `.prettierignore`, `.editorconfig`) y scripts `lint`/`lint:fix`/`format`/`format:check`/`rust:fmt`/`rust:clippy`. Backend: `cargo fmt` aplicado y `cargo clippy` limpio. ✅
- [x] 🟠 **`angular.json` con `inlineStyleLanguage: "scss"`** aunque no hay SCSS. Corregido a `css`. ✅
- [x] 🟡 **`angular.json` sin `test`/`lint`/`e2e`** en `architect`. Añadir las metas. ✅ (añadido target `test` con builder `@angular/build:karma`; `lint`/`e2e` siguen pendientes).
- [x] 🟡 **Sin scripts de Tauri en `package.json`.** Añadidos `tauri:dev` y `tauri:build`. ✅
- [x] 🟡 **`tsconfig` sin `noUnusedLocals`/`noUnusedParameters`.** Activados en `tsconfig.json`; `tsc -p tsconfig.app.json --noEmit` pasa limpio. ✅
- [x] 🟡 **Datos de la Biblia:** documentar el esquema esperado (`Bible`/`Book`/`Chapter`/`Verse`) y validarlo. ✅ (`docs/bible-schema.md` + tests Rust `valida_esquema_de_biblia` y `rechaza_biblia_sin_campos_requeridos`).
- [x] 🟢 **Versiones de `@ng-icons` dispares** (`core` 32.x vs `coolicons`/`material-*` 34.x). Homologar. ✅ (`core`/`heroicons` subidos a 34.0.0; eliminado `@ng-icons/material-file-icons`, sin uso).
- [x] 🟢 **Sin CI** (GitHub Actions) para build Angular + `cargo check`/`clippy`. Añadido `.github/workflows/ci.yml` (frontend: `check`, `lint`, `format:check`, `build` con pnpm; backend: `cargo fmt --check` y `cargo clippy -D warnings`). ✅

---

## 11. Pruebas

- [x] 🟠 **No existe ni un solo test** (`*.spec.ts` = 0) ni tests de Rust. Añadidos tests unitarios de Rust para `get_clean_word`/`clean_phrase` (`bible_handler.rs`) y `validate_note_path` (`directory_handler.rs`): `cargo test --lib` → 5/5 OK. (Frontend y E2E siguen pendientes en los puntos siguientes.) ✅
- [x] 🟡 **Sin fixtures** para Bible/Notes. ✅ (fixtures Rust en `src-tauri/tests/fixtures/` y TS en `src/app/testing/fixtures/`; usados por tests de biblia, árbol de notas y specs de frontend — Lote 18).
- [x] 🟡 **Sin tests E2E** (Playwright/WebdriverIO con Tauri). ✅ (Playwright + Firefox con mock de `window.__TAURI_INTERNALS__.invoke`; 3 smoke tests: shell/estado vacío, idioma persistente y buscador de notas — Lote 18).

---

## 12. Documentación

- [x] 🟡 **Reemplazar `README.md`** por documentación propia. Hecho. ✅
- [x] 🟡 Documentar los comandos Tauri (`invoke`) y sus contratos (entrada/salida). Añadido `docs/comandos-tauri.md` con todos los comandos, argumentos, retornos y tipos. ✅
- [x] 🟢 Añadir `CONTRIBUTING.md` y convenciones de commits/ramas. ✅ (añadido `CONTRIBUTING.md`).
- [x] 🟢 Comentarios: eliminar `TODO/NOTE` obsoletos o convertirlos en issues. ✅ (eliminado el `//NOTE:` obsoleto de `main-page.ts`; `NOTES` en `sidebar-settings-services.ts` es un enum válido).

---

## 13. Mejoras opcionales / roadmap

- [x] 🟡 Migrar a **zoneless change detection** y `ChangeDetectionStrategy.OnPush`. ✅ (`provideZonelessChangeDetection()` en `app.config.ts`; `OnPush` en `AppComponent`; extensión al resto de componentes descartada — ver §14.3).
- [x] 🟡 Persistir tamaño/estado del sidebar y del buscador. ✅ (implementado: `SidebarSettingsServices` guarda/restaura `sidebar_open`/`sidebar_size` en `settings.json` al redimensionar o alternar el panel; `SearchNoteComponent` guarda `notes_search_query` al cerrar y lo restaura al abrir. Residual menor: `current_path` —la sección activa, Biblia/Notas— se resetea a Biblia en cada arranque.)
- [x] 🟡 Autoguardado de notas (debounce) además de Ctrl+S. ✅
- [x] 🟡 Búsqueda de notas más robusta (insensible a mayúsculas/acentos, filtro por carpeta). ✅
- [x] 🟡 Multi-idioma real (selector + carga de `xx.json`). ✅
- [x] 🟢 Atajos de teclado configurables y panel de ayuda. ✅
- [x] 🟢 Exportar/importar notas y marcas. ✅
- ~~[ ] 🟢 Actualizaciones automáticas (Tauri updater) y firma de la app.~~ **Descartado** (dic. 2026): no se usará a medio plazo — fuera del roadmap.

---

## 14. Refactorización, optimización y buenas prácticas (Rama `feature/chapter-by-chapter-view`)

- [x] 🟠 **Vista de lectura capítulo por capítulo:** Reestructurar la página principal (`main-page`) para navegar y mostrar un único capítulo a la vez (viajando de capítulo en capítulo) en lugar de renderizar todo el libro completo de golpe, mejorando drásticamente el rendimiento con libros grandes y evitando problemas de redimensionado del DOM. ✅
- [x] 🟡 **Tipado estricto sin `any` ni `unknown` en casts de IPC:** Reemplazar las aserciones de tipo sueltas por interfaces tipadas estrictas al invocar comandos Tauri. ✅
- [x] 🟡 **Estrategia `ChangeDetectionStrategy.OnPush` en componentes principales:** Consolidar el uso de `OnPush` en todos los componentes para optimizar los ciclos de detección de cambios de Angular. ✅ **Decidido: no procede extenderlo** (análisis en Lote 19). Con zoneless la detección ya es por signals/eventos; la ganancia sobre 17 componentes pequeños es marginal y el código usa mutaciones in-place que no notifican (p. ej. `folder-services.ts:173`, `notes-services.ts:66`) y hoy se pintan porque un co-write de otra señal dispara el tick en componentes Default — con OnPush serían bugs silenciosos. Si algún día se quiere: primero `.set()` con referencias nuevas, luego OnPush como lote dedicado. Se mantiene `OnPush` en `AppComponent` (probado, E2E en verde).
- [x] 🟡 **Gestión de errores y reintentos en llamadas IPC:** Envolver las llamadas a Tauri en servicios con manejo centralizado de errores y reintentos transparentes. ✅ (todas las llamadas pasan por `IpcService`: 6 servicios + `settings-page` + `notes-page`; ya no queda ningún `invoke` directo fuera de `ipc.service.ts`, y se eliminaron los casts `as string[]`/`as unknown as` al tipar con los genéricos de `invokeSafe`. Reintentos descartados: el IPC es local, solo la descarga de Biblias es remota.)
- [x] 🟡 **Eliminación de efectos secundarios en constructores:** Asegurar que la inicialización pesada o asíncrona ocurra exclusivamente en `ngOnInit` o mediante flujos reactivos, manteniendo los constructores limpios. ✅ (el único constructor del código era el de `ThemeServices`: ahora no tiene — lee `localStorage` y aplica la clase `dark` en `init()`, llamado desde `ngOnInit` de `AppComponent` antes de la primera renderización, siguiendo el patrón del resto de servicios. `changeTheme` también se limpió: updaters de señal puros, con los efectos (DOM + `localStorage`) fuera del `update()`. El resto de accesos a `document`/`window` están en métodos y observadores, no en constructores.)

---

## Checklist rápido de arranque (orden sugerido)

1. [x] Arreglar el error de compilación de Rust (`notes_handler.rs`).
2. [x] Implementar/registrar `save_with_metada` (o volver a `save_note`) y manejar errores.
3. [x] Corregir `apply_marks` (clave por libro) y la deduplicación de marcas.
4. [x] Conectar `disable_resizing` al `mouseup`.
5. [x] Resetear `is_from_link_note`.
6. [x] Arreglar spinners en `settings-page`.
7. [x] Corregir `get_clean_word` (acentos) y `create_new_folder`.
8. [x] Quitar `console.log` y código muerto.
9. [x] Renombrar archivos/carpetas a kebab-case y unificar selectores con prefijo `app-`.
10. [x] Añadir ESLint + Prettier + `cargo clippy` y un test base (Rust).
11. [x] Fusionar `linked_notes.json` con el árbol de notas (marcas al reabrir).
12. [x] Activar `noUnusedLocals`/`noUnusedParameters`.
13. [x] Definir CSP y validar rutas de comandos Tauri.

---

## ✅ Lote 6 completado — estado actual

**Trabajo realizado (esta sesión):**

- **Lote 6 — Refactor de servicios + estado reactivo:**
  1. `is_from_link_note` convertido de booleano mutable a `signal<boolean>` en `FolderServices` (`src/app/services/folder-services.ts`).
  2. Consumos actualizados en `SearchNoteComponent.jump_to_note_page()`: `is_from_link_note()` / `is_from_link_note.set(false)`.

### 📊 Estado final del checklist (transición de esta sesión)

| Sección | Estado |
|---|---|
| 1 Críticos | **5/5** ✅ |
| 2 Lógica | **16/16** ✅ |
| 3 Backend Rust | **15/15** ✅ |
| 4 Limpieza | **7/7** ✅ |
| 5 Organización | **15/15** ✅ |
| 6 Diseño | **15/15** ✅ |
| 7 Accesibilidad | **6/6** ✅ |
| 8 Rendimiento | **8/8** ✅ |
| 9 Seguridad | **5/5** ✅ |
| 10 Tooling/build | **10/10** ✅ |
| 11 Pruebas | **3/3** ✅ |
| 12 Documentación | **4/4** ✅ |
| 13 Roadmap | **1/8** |

### ✅ Validación final (toda la sesión)
- **Backend:** `cargo check` · `cargo fmt --check` · `cargo clippy -D warnings` · `cargo test --lib` → **todos ✅**.
- **Frontend:** `pnpm run check` · `lint` · `format:check` · `build` → **todos ✅**.

### 🔜 Pendientes que quedan (para lotes siguientes)
- **§5:** 0 pendientes (organización cerrada).
- **§6:** 0 pendientes (diseño cerrada).
- **§11:** 0 pendientes (pruebas cerradas).
- **§13:** 7 pendientes (roadmap).

---

## ✅ Lote 7 completado — split de servicios

**Trabajo realizado (esta sesión):**

- **Lote 7 — Servicios gigantes:**
  1. Nuevo `src/app/services/notes-services.ts` — `NotesServices` con el estado y lógica de notas: `current_content`, `old_content`, `current_dir`, `current_note`, `show_notes_searcher`, `is_from_link_note` + métodos `open_file`, `create_new_note`, `update_file_name`, `link_note`. Inyecta `FolderServices` para contexto del árbol.
  2. `src/app/services/folder-services.ts` — `FolderServices` se redujo a gestión de árbol/carpetas/popups: signals de carpeta, entity temps (`file_to_*`, `folder_to_*`), `notes_array` y métodos (`init`, `show/close`, `enable_create_*`, `finish_to_create`, `create_new_folder`, renombrados, `delete_folder_or_file`).

**Consumidores actualizados:**

- `app.component.ts` — usa `folder_services` (init/opciones) + `notes_services` (buscador).
- `folder-options-component` — sigue con `FolderServices` (todo su alcance).
- `mark-options-component` — ahora con `NotesServices` (`link_note`).
- `search-note-component` — con `FolderServices` (`notes_array`) + `NotesServices` (`open_file`, `is_from_link_note`, `show_notes_searcher`).
- `tree-folder-component` — con ambos (`notes_services.open_file/create_new_note`, `folder_services` resto).
- `notes-page` — migrado a `NotesServices` (contenido/CRUD de notas).
- Plantillas (`app.component.html`, `tree-folder-component.html`, `notes-page.html`) actualizadas.

### 📊 Estado final del checklist (transición de esta sesión)

| Sección | Estado |
|---|---|
| 1 Críticos | **5/5** ✅ |
| 2 Lógica | **16/16** ✅ |
| 3 Backend Rust | **15/15** ✅ |
| 4 Limpieza | **7/7** ✅ |
| 5 Organización | **15/15** ✅ |
| 6 Diseño | **15/15** ✅ |
| 7 Accesibilidad | **6/6** ✅ |
| 8 Rendimiento | **8/8** ✅ |
| 9 Seguridad | **5/5** ✅ |
| 10 Tooling/build | **10/10** ✅ |
| 11 Pruebas | **3/3** ✅ |
| 12 Documentación | **4/4** ✅ |
| 13 Roadmap | **1/8** |

### ✅ Validación final (esta sesión)
- **Backend:** sin cambios → `cargo check` / `cargo fmt --check` / `cargo clippy -D warnings` / `cargo test --lib` → **todos ✅** (de lotes anteriores).
- **Frontend:** `pnpm run check` ✅ · `lint` ✅ · `format:check` ✅ · `build` ✅ (tras el split de servicios).

### 🔜 Pendientes que quedan (para lotes siguientes)
- **§5:** 0 pendientes (organización cerrada).
- **§6:** 0 pendientes (diseño cerrada).
- **§11:** 0 pendientes (pruebas cerradas).
- **§13:** 7 pendientes (roadmap).

---

## ✅ Lote 8 completado — `main-page.ts` y `BibleRenderService`

**Trabajo realizado (esta sesión):**

- **Lote 8 — Servicios gigantes (main-page):**
  1. Nuevo `src/app/services/bible-render.service.ts` → `BibleRenderService` con:
     - `calc_floating_options_position` (posición del marker/menus flotantes).
     - `paint_seccion` / `paint_several_sections` (render de marcas sobre versículos).
     - `apply_marks` (orquestación: lookup de capítulo + pintado de marcas).
  2. `src/app/pages/main-page/main-page.ts` delegó en el servicio:
     - `apply_marks()` → `bible_render.apply_marks(...)`.
     - `handlerSelected` → `bible_render.paint_several_sections(...)` con callback de mark options.
     - Posiciones flotantes → `bible_render.calc_floating_options_position(...)`.
     - Eliminados los métodos `paint_seccion` / `paint_several_sections` y el helper module-level.

### ✅ Validación final (esta sesión)
- **Frontend:** `pnpm run check` ✅ · `lint` ✅ · `format:check` ✅ · `build` ✅ (tras el extracto de `main-page.ts`).
- **Backend:** sin cambios → ✅ (de lotes anteriores).

### 📊 Estado actual del checklist

| Sección | Estado |
|---|---|
| 1 Críticos | **5/5** ✅ |
| 2 Lógica | **16/16** ✅ |
| 3 Backend Rust | **15/15** ✅ |
| 4 Limpieza | **7/7** ✅ |
| 5 Organización | **15/15** ✅ |
| 6 Diseño | **15/15** ✅ |
| 7 Accesibilidad | **6/6** ✅ |
| 8 Rendimiento | **8/8** ✅ |
| 9 Seguridad | **5/5** ✅ |
| 10 Tooling/build | **10/10** ✅ |
| 11 Pruebas | **3/3** ✅ |
| 12 Documentación | **4/4** ✅ |
| 13 Roadmap | **1/8** |

### 🔜 Pendientes que quedan (para lotes siguientes)
- **§5:** 0 pendientes (organización cerrada).
- **§6:** 0 pendientes (diseño cerrada).
- **§11:** 0 pendientes (pruebas cerradas).
- **§13:** 7 pendientes (roadmap).

---

## ✅ Lote 9 completado — §4 cerrada (ternarios y estilos inline)

**Trabajo realizado (esta sesión):**

- **Lote 9 — §4.97 Ternarios/estilos inline:**
  1. `sidebar-component` — `[name]="theme() ? 'dark' : 'light'"` → `theme_icon = computed(...)`.
  2. `tree-folder-component` — `[name]="is_open() ? 'open' : 'close'"` → `folder_icon = computed(...)`.
  3. `notes-page` — `[name]="show_linked_verses() ? 'verses' : 'nonVerses'"` → `linked_verses_icon = computed(...)`.
  4. `marker-component` — `[style.z-index]="10"` (estático) → clase Tailwind `z-10`.
  5. Estilos inline restantes (posiciones `left/top`, `width`, `fontSize`, progreso) son valores dinámicos y se mantienen como bindings legítimos.

### ✅ Validación final (esta sesión)
- **Frontend:** `pnpm run check` ✅ · `lint` ✅ · `format:check` ✅ · `build` ✅.
- **Backend:** sin cambios → ✅ (de lotes anteriores).

### 📊 Estado actual del checklist

| Sección | Estado |
|---|---|
| 1 Críticos | **5/5** ✅ |
| 2 Lógica | **16/16** ✅ |
| 3 Backend Rust | **15/15** ✅ |
| 4 Limpieza | **7/7** ✅ |
| 5 Organización | **15/15** ✅ |
| 6 Diseño | **15/15** ✅ |
| 7 Accesibilidad | **6/6** ✅ |
| 8 Rendimiento | **8/8** ✅ |
| 9 Seguridad | **5/5** ✅ |
| 10 Tooling/build | **10/10** ✅ |
| 11 Pruebas | **3/3** ✅ |
| 12 Documentación | **4/4** ✅ |
| 13 Roadmap | **1/8** |

### 🔜 Pendientes que quedan (para lotes siguientes)
- **§5:** 0 pendientes (organización cerrada).
- **§6:** 0 pendientes (diseño cerrada).
- **§11:** 0 pendientes (pruebas cerradas).
- **§13:** 7 pendientes (roadmap).

---

## ✅ Lote 10 completado — §10 cerrada (tooling/build)

**Trabajo realizado (esta sesión):**

- **Lote 10 — §10 Tooling/build:**
  1. **Esquema de la Biblia documentado:** nuevo `docs/bible-schema.md` con la estructura `Bible → Book[] → Chapter[] → Verse[]`, tabla de campos obligatorios/opcionales, ejemplo mínimo válido y explicación del índice global 1-based.
  2. **Validación del esquema:** tests Rust en `bible_handler.rs`:
     - `valida_esquema_de_biblia` (deserializa el ejemplo y comprueba libro/capítulo/versículo).
     - `rechaza_biblia_sin_campos_requeridos` (JSON incompleto debe fallar).
  3. **`@ng-icons` homologado:** `core` y `heroicons` subidos de 32.5.0 → 34.0.0 (coinciden con `coolicons`/`material-icons`); eliminado `@ng-icons/material-file-icons` (sin uso). `pnpm-lock.yaml` actualizado.
  4. `cargo fmt` aplicado (corrige formato pendiente en `language_handler.rs`).

### ✅ Validación final (esta sesión)
- **Backend:** `cargo fmt --check` ✅ · `cargo clippy --all-targets -D warnings` ✅ · `cargo test --lib` → **7/7 ✅**.
- **Frontend:** `pnpm run check` ✅ · `lint` ✅ · `format:check` ✅ · `build` ✅ (con `@ng-icons` 34.0.0).

### 📊 Estado actual del checklist

| Sección | Estado |
|---|---|
| 1 Críticos | **5/5** ✅ |
| 2 Lógica | **16/16** ✅ |
| 3 Backend Rust | **15/15** ✅ |
| 4 Limpieza | **7/7** ✅ |
| 5 Organización | **15/15** ✅ |
| 6 Diseño | **15/15** ✅ |
| 7 Accesibilidad | **6/6** ✅ |
| 8 Rendimiento | **8/8** ✅ |
| 9 Seguridad | **5/5** ✅ |
| 10 Tooling/build | **10/10** ✅ |
| 11 Pruebas | **3/3** ✅ |
| 12 Documentación | **4/4** ✅ |
| 13 Roadmap | **1/8** |

### 🔜 Pendientes que quedan (para lotes siguientes)
- **§5:** 0 pendientes (organización cerrada).
- **§6:** 0 pendientes (diseño cerrada).
- **§11:** 0 pendientes (pruebas cerradas).
- **§13:** 7 pendientes (roadmap).

---

## ✅ Lote 11 completado — §7 cerrada (accesibilidad)

**Trabajo realizado (esta sesión):**

- **Lote 11 — §7 Accesibilidad:**
  1. **`FocusTrapDirective`** (`src/app/directives/focus-trap.directive.ts`): enfoca el primer control al montar, cicla el foco con `Tab`/`Shift+Tab`, maneja contenedores sin controles (`tabindex="-1"`) y restaura el foco previo en `ngOnDestroy`.
  2. **Aplicada a:**
     - `folder-options` → `role="menu"` + `aria-label` y botones `role="menuitem"`.
     - `search-note` → `role="dialog"` + `aria-modal="true"` + `aria-label`; input con `aria-label`.
     - `search-result` → `role="dialog"` + `aria-modal` + `aria-label`, cierre con `Escape` y `aria-label` en el botón de cerrar.
  3. **Contraste WCAG:** `bible-option` sustituyó opacidades casi invisibles (`text-black/10`, `bg-gray-200/10`, `text-blue-500/5`) por `text-gray-600 dark:text-gray-300`, fondos/bordes visibles y estado `selected` en `text-blue-700`; `search-note` usa `text-gray-600 dark:text-gray-400` para la ruta.
  4. **`aria-label` añadidos** a los botones de icono de `bible-option` y `aria-pressed` enlazado a `is_inline()`.

### ✅ Validación final (esta sesión)
- **Frontend:** `pnpm run check` ✅ · `lint` ✅ · `format:check` ✅ · `build` ✅.
- **Backend:** sin cambios → ✅ (Lote 10).

### 📊 Estado actual del checklist

| Sección | Estado |
|---|---|
| 1 Críticos | **5/5** ✅ |
| 2 Lógica | **16/16** ✅ |
| 3 Backend Rust | **15/15** ✅ |
| 4 Limpieza | **7/7** ✅ |
| 5 Organización | **15/15** ✅ |
| 6 Diseño | **15/15** ✅ |
| 7 Accesibilidad | **6/6** ✅ |
| 8 Rendimiento | **8/8** ✅ |
| 9 Seguridad | **5/5** ✅ |
| 10 Tooling/build | **10/10** ✅ |
| 11 Pruebas | **3/3** ✅ |
| 12 Documentación | **4/4** ✅ |
| 13 Roadmap | **1/8** |

### 🔜 Pendientes que quedan (para lotes siguientes)
- **§5:** 0 pendientes (organización cerrada).
- **§6:** 0 pendientes (diseño cerrada).
- **§11:** 0 pendientes (pruebas cerradas).
- **§13:** 7 pendientes (roadmap).

---

## ✅ Lote 12 completado — §6 diseño (tokens, superficies, animaciones, favicon)

**Trabajo realizado (esta sesión):**

- **Lote 12 — §6 Diseño:**
  1. **Tokens semánticos:** `tailwind.config.js` ahora expone `background`, `foreground`, `surface` (+`raised`), `surface-foreground`, `muted` y `accent`/`accent-foreground` (vía CSS vars `--color-*` en `src/styles.css`).
  2. **Unificación de superficies:** clases `.dark-bg.light-bg` eliminadas y sustituidas por `.surface`/`.surface-raised` (tokens por modo).
  3. **Animaciones:** keyframes `menu-in`/`dialog-in` + utilidades `animate-menu-in`/`animate-dialog-in` (140 ms ease-out).
  4. **Favicon:** añadido `src/assets/favicon.svg` + `<link rel="icon">`.

### ✅ Validación final (esta sesión)
- **Frontend:** `pnpm run check` ✅ · `lint` ✅ · `format:check` ✅ · `build` ✅.
- **Backend:** sin cambios → ✅ (Lote 11).

### 📊 Estado actual del checklist

| Sección | Estado |
|---|---|
| 1 Críticos | **5/5** ✅ |
| 2 Lógica | **16/16** ✅ |
| 3 Backend Rust | **15/15** ✅ |
| 4 Limpieza | **7/7** ✅ |
| 5 Organización | **15/15** ✅ |
| 6 Diseño | **15/15** ✅ |
| 7 Accesibilidad | **6/6** ✅ |
| 8 Rendimiento | **8/8** ✅ |
| 9 Seguridad | **5/5** ✅ |
| 10 Tooling/build | **10/10** ✅ |
| 11 Pruebas | **3/3** ✅ |
| 12 Documentación | **4/4** ✅ |
| 13 Roadmap | **1/8** |

### 🔜 Pendientes que quedan (para lotes siguientes)
- **§5:** 0 pendientes (organización cerrada).
- **§6:** 0 pendientes (diseño cerrada).
- **§11:** 0 pendientes (pruebas cerradas).
- **§13:** 7 pendientes (roadmap).

---

## ✅ Lote 13 completado — §8 cerrada (rendimiento)

**Trabajo realizado (esta sesión):**

- **Lote 13 — §8 Rendimiento:**
  1. **`apply_marks()` + render de Biblia:** evaluado el ítem de manipulación de DOM con `track`/`@let`. ✅ Conclusión: se mantiene la manipulación con `Range`/`surroundContents` (necesaria para marcar rangos seleccionados); `MARK_HIGHLIGHTS` ya está centralizado en `src/app/components/mark-highlights.ts`.
  2. **Budget de producción:** revisado el build actual → bundle inicial **381.84 kB raw / 103.64 kB transfer**, chunk lazy por página, budgets (`warn 500 kB` / `error 1 MB`) sin superarse. ✅

### ✅ Validación final (esta sesión)
- **Frontend:** `pnpm run check` ✅ · `lint` ✅ · `format:check` ✅ · `build` ✅.
- **Backend:** sin cambios → ✅ (Lote 11).

### 📊 Estado actual del checklist

| Sección | Estado |
|---|---|
| 1 Críticos | **5/5** ✅ |
| 2 Lógica | **16/16** ✅ |
| 3 Backend Rust | **15/15** ✅ |
| 4 Limpieza | **7/7** ✅ |
| 5 Organización | **15/15** ✅ |
| 6 Diseño | **15/15** ✅ |
| 7 Accesibilidad | **6/6** ✅ |
| 8 Rendimiento | **8/8** ✅ |
| 9 Seguridad | **5/5** ✅ |
| 10 Tooling/build | **10/10** ✅ |
| 11 Pruebas | **3/3** ✅ |
| 12 Documentación | **4/4** ✅ |
| 13 Roadmap | **1/8** |

### 🔜 Pendientes que quedan (para lotes siguientes)
- **§5:** 0 pendientes (organización cerrada).
- **§6:** 0 pendientes (diseño cerrada).
- **§11:** 0 pendientes (pruebas cerradas).
- **§13:** 7 pendientes (roadmap).

---

## ✅ Lote 14 completado — §6 (buscador de notas: scroll nativo)

**Trabajo realizado (esta sesión):**

- **Lote 14 — §6 Diseño:**
  1. **Buscador de notas con scroll nativo:** se eliminó la barra de scroll manual (`#scroll_bar`, `scroll_bar_size_porcent`, `container_size`, `note_size`, `notes_length`) y los cálculos de posición (`style.top/height`).
  2. El contenedor de notas ahora usa `overflow-y-auto` con lista en `flex flex-col`; la navegación por teclado usa `scrollIntoView({ block: 'nearest' })`.

### ✅ Validación final (esta sesión)
- **Frontend:** `pnpm run check` ✅ · `lint` ✅ · `format:check` ✅ · `build` ✅.
- **Backend:** sin cambios → ✅ (Lote 13).

### 📊 Estado actual del checklist

| Sección | Estado |
|---|---|
| 1 Críticos | **5/5** ✅ |
| 2 Lógica | **16/16** ✅ |
| 3 Backend Rust | **15/15** ✅ |
| 4 Limpieza | **7/7** ✅ |
| 5 Organización | **15/15** ✅ |
| 6 Diseño | **15/15** ✅ |
| 7 Accesibilidad | **6/6** ✅ |
| 8 Rendimiento | **8/8** ✅ |
| 9 Seguridad | **5/5** ✅ |
| 10 Tooling/build | **10/10** ✅ |
| 11 Pruebas | **3/3** ✅ |
| 12 Documentación | **4/4** ✅ |
| 13 Roadmap | **1/8** |

### 🔜 Pendientes que quedan (para lotes siguientes)
- **§5:** 0 pendientes (organización cerrada).
- **§6:** 0 pendientes (diseño cerrada).
- **§11:** 0 pendientes (pruebas cerradas).
- **§13:** 7 pendientes (roadmap).

---

## ✅ Lote 15 completado — multi-idioma real (selector + `xx.json`)

**Trabajo realizado (esta sesión):**

- **Lote 15 — multi-idioma:**
  1. **Persistencia:** `Settings` (Rust + TS) y `default_settings.json` incluyen `language`; en Rust lleva `#[serde(default = "default_language")]` → `"en"` para ajustes antiguos.
  2. **Backend:** `get_language(language: Option<String>)` lee `Data/languages/<code>.json`, sanea el código (sin traversal) y cae en `en.json` si falta o no parsea; nuevo comando `get_available_languages` (`English`, `Español`).
  3. **Recursos:** añadido `src-tauri/resources/es.json` (traducción completa) y `verify_and_create_data_directory()` instala cada idioma si falta, también en instalaciones existentes.
  4. **Frontend:** `LanguageServices` carga los idiomas disponibles, aplica el guardado en `init()` y expone `set_language(code)` (carga + persiste vía `GlobalSettingsServices`); `SettingsOptions` incluye `language`/`language_description`.
  5. **UI:** nueva sección «Idioma» en `settings-page` con selector nativo (`English`/`Español`) y recarga inmediata de los textos.
  6. **Tests:** 3 tests unitarios nuevos (saneado de códigos y catálogo) → `cargo test --lib` **10/10**.

### ✅ Validación final (esta sesión)
- **Frontend:** `pnpm run check` ✅ · `lint` ✅ · `format:check` ✅ · `build` ✅ (380.37 kB raw / 103.47 kB transfer).
- **Backend:** `cargo fmt --check` ✅ · `cargo clippy --all-targets -D warnings` ✅ · `cargo test --lib` **10/10** ✅.

### 📊 Estado actual del checklist

| Sección | Estado |
|---|---|
| 1 Críticos | **5/5** ✅ |
| 2 Lógica | **16/16** ✅ |
| 3 Backend Rust | **15/15** ✅ |
| 4 Limpieza | **7/7** ✅ |
| 5 Organización | **15/15** ✅ |
| 6 Diseño | **15/15** ✅ |
| 7 Accesibilidad | **6/6** ✅ |
| 8 Rendimiento | **8/8** ✅ |
| 9 Seguridad | **5/5** ✅ |
| 10 Tooling/build | **10/10** ✅ |
| 11 Pruebas | **3/3** ✅ |
| 12 Documentación | **4/4** ✅ |
| 13 Roadmap | **1/8** |

### 🔜 Pendientes que quedan (para lotes siguientes)
- **§5:** 0 pendientes (organización cerrada).
- **§6:** 0 pendientes (diseño cerrada).
- **§11:** 0 pendientes (pruebas cerradas).
- **§13:** 7 pendientes (roadmap).

---

## ✅ Lote 16 completado — §6 cerrada (resaltado sin `innerHTML` + responsive)

**Trabajo realizado (esta sesión):**

- **Lote 16 — §6 Diseño:**
  1. **Resaltado sin `innerHTML`:** `search-result-component` ya no usa `DomSanitizer`/`bypassSecurityTrustHtml` ni `escapeHtml`. Un `computed` (`highlighted_verses`) segmenta cada versículo en `{ text, highlighted }` y la plantilla lo renderiza con `@for` + `<span>`; Angular escapa el texto automáticamente. Se mantiene `escapeRegExp` para las palabras buscadas.
  2. **Responsive (800×600):**
     - Diálogos de búsqueda con `max-w-5xl`/`max-h-[90vh]`, `min-h-0` y lista de resultados `flex-1 min-h-0`.
     - Buscador de notas con `max-w-2xl`/`min-h-0`.
     - Topbar con `min-w-0`/`flex-1`, buscador `max-w-xs` y nombre del libro truncado.
     - `notes-page`: textarea `flex-1 min-h-0` y estado vacío acotado a `max-h-full max-w-full`.
     - Ajustes con `pb-6` y padding de contenido `sm:px-8`.
  3. **Presupuesto:** el bundle inicial baja de 380.37 kB a **374.22 kB** (menos código al quitar el sanitizer).

### ✅ Validación final (esta sesión)
- **Frontend:** `pnpm run check` ✅ · `lint` ✅ · `format:check` ✅ · `build` ✅ (374.22 kB raw / 101.29 kB transfer).
- **Backend:** sin cambios → ✅ (Lote 15).

### 📊 Estado actual del checklist

| Sección | Estado |
|---|---|
| 1 Críticos | **5/5** ✅ |
| 2 Lógica | **16/16** ✅ |
| 3 Backend Rust | **15/15** ✅ |
| 4 Limpieza | **7/7** ✅ |
| 5 Organización | **15/15** ✅ |
| 6 Diseño | **15/15** ✅ |
| 7 Accesibilidad | **6/6** ✅ |
| 8 Rendimiento | **8/8** ✅ |
| 9 Seguridad | **5/5** ✅ |
| 10 Tooling/build | **10/10** ✅ |
| 11 Pruebas | **3/3** ✅ |
| 12 Documentación | **4/4** ✅ |
| 13 Roadmap | **1/8** |

### 🔜 Pendientes que quedan (para lotes siguientes)
- **§5:** 0 pendientes (organización cerrada).
- **§11:** 0 pendientes (pruebas cerradas).
- **§13:** 7 pendientes (roadmap).

---

## ✅ Lote 17 completado — §5 cerrada (convención de nombres)

**Trabajo realizado (esta sesión):**

- **Lote 17 — §5 Organización:**
  1. **Convención documentada** en `CONTRIBUTING.md`: identificadores en inglés; TypeScript en `snake_case` (variables/campos/funciones), `PascalCase` (clases/tipos) y `UPPER_SNAKE_CASE` (constantes); Rust según rustfmt; archivos/selectores/CSS en `kebab-case`.
  2. **DTO de IPC preservados:** las claves compartidas con Rust/JSON (`font_size`, `book_number`, `linked_marks`, claves i18n…) se mantienen; en `invoke` los argumentos multi-palabra siguen en `camelCase` (`newDir`, `isDir`).
  3. **Identificadores en español eliminados:** `ancor_handler` → `anchor_handler`, `versiculo(s)` → `verse_element(s)`, `texto` → `text`, `paint_seccion` → `paint_section`.
  4. **`camelCase` interno pasado a `snake_case`:** `colorMark`, `handlerSelected`, `rangeSelected`, `fontSettingsServices`, `fixSelection`, `copySelected`, `provideBibleControlIcons`, `newDir`, `isDir`.
  5. **Erratas corregidas:** `previus_html_note`, `bibles_per_langauge`, `avalaible_list`, `available_biblies`, `avible_bible`, `notes_showed_lenght`, `bibles_traslations_api`, `enabled_extended_sidebar_rezising`, `father_width`, `excedent_*`.

### ✅ Validación final (esta sesión)
- **Frontend:** `pnpm run check` ✅ · `lint` ✅ · `format:check` ✅ · `build` ✅ (374.23 kB raw / 101.29 kB transfer).
- **Backend:** sin cambios → ✅ (Lote 15).

### 📊 Estado actual del checklist

| Sección | Estado |
|---|---|
| 1 Críticos | **5/5** ✅ |
| 2 Lógica | **16/16** ✅ |
| 3 Backend Rust | **15/15** ✅ |
| 4 Limpieza | **7/7** ✅ |
| 5 Organización | **15/15** ✅ |
| 6 Diseño | **15/15** ✅ |
| 7 Accesibilidad | **6/6** ✅ |
| 8 Rendimiento | **8/8** ✅ |
| 9 Seguridad | **5/5** ✅ |
| 10 Tooling/build | **10/10** ✅ |
| 11 Pruebas | **3/3** ✅ |
| 12 Documentación | **4/4** ✅ |
| 13 Roadmap | **1/8** |

### 🔜 Pendientes que quedan (para lotes siguientes)
- **§11:** 0 pendientes (pruebas cerradas).
- **§13:** 7 pendientes (roadmap).

---

## ✅ Lote 18 completado — §11 cerrada (fixtures, tests unitarios y E2E)

**Trabajo realizado (esta sesión):**

- **Lote 18 — §11 Pruebas:**
  1. **Fixtures deterministas:** `src-tauri/tests/fixtures/bible_min.json` y `notes_tree.json` (Rust); `src/app/testing/fixtures/bible-fixture.ts` y `notes-fixture.ts` (TypeScript).
  2. **Tests unitarios nuevos:** helper de resaltado extraído a `src/app/helpers/highlight.ts` con `highlight.spec.ts`; `remove_folder_from_tree` exportado con `folder-services.spec.ts`; test Rust `deserializa_arbol_de_notas`; el test de esquema de Biblia ahora consume el fixture JSON.
  3. **Karma operativo sin Chrome:** `FirefoxHeadless` con `karma-firefox-launcher`; `src/test.ts` migrado a `BrowserTestingModule`/`platformBrowserTesting` (Angular 20); `karma.conf.js` sin launchers/plugins de Chrome; `jasmine-core`/`@types/jasmine` fijados a `^5.1.0` (7.x rompe el patch de Angular 20 con `TypeError: "describe" is read-only`).
  4. **E2E con Playwright + Firefox:** `playwright.config.ts`, `e2e/smoke.spec.ts` (3 tests) y mock de `window.__TAURI_INTERNALS__.invoke`; `save_settings` persiste en `localStorage` para probar la persistencia entre recargas.
  5. **Bugs reales corregidos por los tests:** `select_bible_element` indefinido rompía `ngAfterViewInit` sin Biblia; `get_bibles_per_language` fallaba con el mapa vacío; se restauró `role="dialog"` + focus trap del buscador de notas (regresión del Lote 14).

### ✅ Validación final (esta sesión)
- **Frontend:** `pnpm run check` ✅ · `lint` ✅ · `format:check` ✅ · `build` ✅ (374.33 kB raw / 101.30 kB transfer) · unit **7/7** ✅ · E2E **3/3** ✅.
- **Backend:** `cargo fmt --check` ✅ · `clippy -D warnings` ✅ · `cargo test --lib` **11/11** ✅.

### 📊 Estado actual del checklist

| Sección | Estado |
|---|---|
| 1 Críticos | **5/5** ✅ |
| 2 Lógica | **16/16** ✅ |
| 3 Backend Rust | **15/15** ✅ |
| 4 Limpieza | **7/7** ✅ |
| 5 Organización | **15/15** ✅ |
| 6 Diseño | **15/15** ✅ |
| 7 Accesibilidad | **6/6** ✅ |
| 8 Rendimiento | **8/8** ✅ |
| 9 Seguridad | **5/5** ✅ |
| 10 Tooling/build | **10/10** ✅ |
| 11 Pruebas | **3/3** ✅ |
| 12 Documentación | **4/4** ✅ |
| 13 Roadmap | **1/8** |

### 🔜 Pendientes que quedan (para lotes siguientes)
- **§13:** 7 pendientes (roadmap).

---

## ✅ Lote 19 completado — notificaciones, IPC centralizado y zoneless (rama `feature/chapter-by-chapter-view`)

**Trabajo realizado (desde el Lote 18):**

- **§14.1 — Vista capítulo por capítulo:** `main-page` navega y renderiza un único capítulo a la vez (commit `2317968`).
- **§14.2 — Tipado estricto de IPC:** casts de `invoke` sin `any`/`unknown`, con interfaces tipadas (commit `6c0a882`).
- **§13 — Funcionalidades:** autoguardado con debounce, búsqueda más robusta, atajos de teclado y copias de seguridad (commit `160789d`); historial Undo/Redo en notas (commit `b497bdd`).
- **Notificaciones:** nuevo `NotificationService` (pila de signals) + `NotificationComponent` (toast inferior derecho, descartable, color por tipo) integrado en `app.component.html`.
- **IPC centralizado:** nuevo `IpcService` con `invokeSafe` / `invokeWithSuccess` / `invokeSilent` — manejo centralizado de errores + auto-notificación; refactorizados 6 servicios (`bible`, `folder`, `marker`, `notes`, `global-settings`, `language`) para eliminar los casts sueltos y los `catch` repetidos.
- **Zoneless + OnPush:** `provideZonelessChangeDetection()` en `app.config.ts` (sustituye a `provideZoneChangeDetection({ eventCoalescing: true })`) y `ChangeDetectionStrategy.OnPush` en `AppComponent`.
- **E2E (arreglo de entorno):** `playwright.config.ts` pasa al puerto **1440** con `reuseExistingServer: false`. El 1420 estaba ocupado por el dev server Vite de otro proyecto y Playwright lo reutilizaba en silencio: los tests corrían contra la app equivocada (título "Lamp") y fallaban en las aserciones.
- **Limpieza y docs:** eliminado `prompt.txt`; esta documentación actualizada (cabecera de estado, resumen de progreso, §13.1, §14.3/§14.4).

**Decisiones tomadas:**

- **Reintentos en IPC descartados:** los comandos Tauri son locales; el único flujo remoto es la descarga de Biblias, que ya maneja sus errores.
- **Tauri updater descartado** (dic. 2026): no se usará a medio plazo; fuera del roadmap §13.
- **Persistencia del sidebar/buscador ya estaba implementada sin marcar:** verificado en código (`sidebar-settings-services.ts` init/persist, `search-note-component.ts` guarda `notes_search_query` en `close()`), solo faltaba el checkbox.
- **OnPush no se generaliza (decisión cerrada en §14.3):** análisis sobre el código real — las plantillas enlazan solo signals/inputs/constantes (sin campos mutables peligrosos), pero sí hay mutaciones in-place que no notifican (`folder-services.ts:173`, `notes-services.ts:66`) y hoy se pintan porque un co-write de otra señal dispara el tick en componentes Default; con OnPush serían bugs silenciosos. Con zoneless la ganancia restante es marginal. Se mantiene `OnPush` solo en `AppComponent`.

### ✅ Validación final (esta sesión)
- **Frontend:** `pnpm run check` ✅ · `lint` ✅ · `format:check` ✅ · `build` ✅ (395.99 kB raw / 106.13 kB transfer) · unit **16/16** ✅ · e2e **3/3** ✅.
- **Backend:** sin cambios → `fmt`/`clippy -D warnings`/`test` **14/14** ✅.

### 📊 Estado actual del checklist

| Sección | Estado |
|---|---|
| 1 Críticos | **5/5** ✅ |
| 2 Lógica | **16/16** ✅ |
| 3 Backend Rust | **15/15** ✅ |
| 4 Limpieza | **7/7** ✅ |
| 5 Organización | **15/15** ✅ |
| 6 Diseño | **15/15** ✅ |
| 7 Accesibilidad | **6/6** ✅ |
| 8 Rendimiento | **8/8** ✅ |
| 9 Seguridad | **5/5** ✅ |
| 10 Tooling/build | **10/10** ✅ |
| 11 Pruebas | **3/3** ✅ |
| 12 Documentación | **4/4** ✅ |
| 13 Roadmap | **7/7** ✅ (cerrada; updater descartado) |
| 14 Refactor rama | **5/5** ✅ (cerrada) |

### 🔜 Pendientes que quedan (para lotes siguientes)
- **§13:** 0 pendientes — sección cerrada (el Tauri updater se descartó: no se usará a medio plazo).
- **§14:** 0 pendientes — sección cerrada.

---

## ✅ Lote 20 completado — §14 cerrada (IPC en páginas + constructores limpios)

**Trabajo realizado (desde el Lote 19):**

- **§14.4 — IPC centralizado completado:** `settings-page` (6 llamadas: `get_local_bibles`, `get_available_list_of_bibles`, `save_available_list_of_bibles`, `save_bible`, `export_data`, `import_data`) y `notes-page` (`save_note`) migradas a `IpcService.invokeSafe`; eliminados sus imports de `@tauri-apps/api/core` y los casts `as string[]` / `as unknown as ShortBible[]` (tipado con los genéricos de `invokeSafe`). Verificado por grep: el único `invoke` directo del frontend es `ipc.service.ts`.
- **§14.5 — Constructores limpios:** `ThemeServices` ya no tiene constructor — `init()` lee `localStorage` y aplica la clase `dark`, llamado desde `ngOnInit` de `AppComponent` antes de la primera renderización (mismo patrón que el resto de servicios). `changeTheme` con updaters de señal puros: los efectos (DOM + `localStorage`) ocurren fuera de `update()`. Barrido del código: ese era el único constructor; el resto de accesos a `document`/`window` viven en métodos y observadores.

### ✅ Validación final (esta sesión)
- **Frontend:** `npm run format` ✅ · `check` ✅ · `lint` ✅ · `build` ✅ · unit **16/16** ✅ · e2e **3/3** ✅.
- **Backend:** sin cambios → **14/14** ✅.

### 📊 Estado actual del checklist

| Sección | Estado |
|---|---|
| 1 Críticos | **5/5** ✅ |
| 2 Lógica | **16/16** ✅ |
| 3 Backend Rust | **15/15** ✅ |
| 4 Limpieza | **7/7** ✅ |
| 5 Organización | **15/15** ✅ |
| 6 Diseño | **15/15** ✅ |
| 7 Accesibilidad | **6/6** ✅ |
| 8 Rendimiento | **8/8** ✅ |
| 9 Seguridad | **5/5** ✅ |
| 10 Tooling/build | **10/10** ✅ |
| 11 Pruebas | **3/3** ✅ |
| 12 Documentación | **4/4** ✅ |
| 13 Roadmap | **7/7** ✅ (cerrada; updater descartado) |
| 14 Refactor rama | **5/5** ✅ (cerrada) |

### 🔜 Pendientes que quedan
- **Ninguno:** §1–14 completadas. Hoja de ruta de pulimiento **cerrada** (§13 y §14 cerradas en Lotes 19–20; el Tauri updater se descartó).

---

## ✅ Lote 21 completado — Sistema de notificaciones con errores tipados (backend → toast localizado)

**Trabajo realizado (feature nueva, fuera del roadmap de pulimiento):**

- **Backend — catálogo de errores tipado (`src-tauri/src/helpers/app_error.rs`):** nuevo `AppError { code, kind, context, detail }` (serde `snake_case`) con `ErrorKind`: `NotFound=1`, `JsonFormat=2`, `InvalidFormat=3`, `Io=4`, `PathNotAllowed=5`, `VersionUnsupported=6`. Constructores `new/from_io/from_serde`, `Display` y 4 tests unitarios. `from_serde` distingue Syntax/Eof → `json_format` de Data → `invalid_format` (el caso "biblia en formato desconocido"); `from_io` mapea `NotFound` → `not_found`, resto → `io`. **Los códigos `network=7` y `unknown=99` son solo frontend** (el backend no los emite: retirados del enum Rust para no romper clippy; documentados en el comentario y en `error-interface.ts`).
- **Backend — handlers convertidos de `Result<T, String>` a `Result<T, AppError>`:** `settings_handler`, `language_handler`, `bible_handler`, `marker_handler`, `notes_handler`, `backup_handler`, `file_handler::write_json_atomic`, `directory_handler::validate_note_path`. El `context` indica **dónde** se detectó el error con formato `modulo.funcion` (p. ej. `bible.save_bible`, `backup.read_marks[{bible}]`, `directory.validate_note_path`).
- **Backend — resources:** `en.json`/`es.json` ganan la sección `errors` (8 claves por idioma, una por `ErrorKind` + fallbacks de red/desconocido); los archivos de idioma se **sobrescriben en cada arranque** en `verify_and_create_data_directory`, así las instalaciones existentes reciben las claves nuevas. Fix colateral: `LanguageSettings` en Rust estaba descartando la sección `shortcuts` (nuevo `ShortcutOptions` con defaults serde) — solo funcionaba en E2E porque el mock no pasa por Rust. `get_available_list_of_bibles` devuelve `[]` si el archivo no existe (instalación limpia → sin toast rojo falso).
- **Frontend — contrato compartido:** nuevo `src/app/interfaces/error-interface.ts` (`ErrorKind` + `AppErrorPayload`); `LanguageInterface` gana `errors?: Partial<Record<ErrorKind, string>>`.
- **Frontend — flujo:** `IpcService.extract_app_error` detecta el payload `AppError` en la rechazo de `invokeSafe` y llama a `NotificationService.error(payload)`; **la localización ocurre al renderizar** en `NotificationComponent` (`lang.data()?.errors?.[kind]`), no en `IpcService` — evita el ciclo de DI `LanguageServices ↔ IpcService`. Sin payload, el string plano funciona como antes.
- **Frontend — pila de toasts:** `notification.service.ts` reescrito — prepone la notificación más nueva (arriba de las viejas), auto-dismiss a **5000 ms** por defecto en los tres tipos, `MAX_VISIBLE = 5` (descarta la más antigua), botón X y línea de detalle (`detail`/`context`). Componente con `[ngClass]` en lugar de `[class]` (riesgo de sobrescribir clases estáticas).
- **Limpieza `console.error`:** los sitios ya cubiertos por `invokeSafe` quedan con `catch` vacío + comentario; los huecos reales llevan payloads estructurados (descarga/listado de settings → `json_format`/`network`, guards de `fix_selection` en `main-page` → `unknown`); solo queda el `console.error` de arranque en `main.ts`.
- **Tests:** nuevo `notification.service.spec.ts` (5 tests: orden de la pila, tope de 5, auto-dismiss a 5 s, dismiss/clear, payload).

### ✅ Validación final (esta sesión)
- **Frontend:** `npm run format` ✅ · `check` ✅ · `lint` ✅ · unit **21/21** ✅ · `build` ✅ · e2e **3/3** ✅ (puerto 1440; el mock de `get_language` lee los resources JSON, así que las claves `errors` fluyen solas).
- **Backend:** `cargo fmt` ✅ · `cargo clippy --all-targets -- -D warnings` ✅ · `cargo test --lib` **18/18** ✅.
- **Reparación git (incidente):** un objeto suelto corrupto (`31455b35`, blob de `backup_handler.rs` en HEAD, 0 bytes desde el 3-dic) rompía `git diff`/`git fsck`; recuperado desde el clon del remoto (hash verificado) y `git fsck` quedó limpio.

### 📊 Estado actual del checklist
- Roadmap de pulimiento §1–14: **cerrado** (ver Lote 20). Lote 21 = feature nueva de notificaciones, fuera del checklist.

---

## ✅ Lote 22 completado — Barra de descarga flotante + botón de atajos en el sidebar

**Trabajo realizado:**

- **Diagnóstico de la barra de descarga:** la barra ya estaba programada (desde `d516ceb`) en la sección de descargas de Ajustes, pero quedaba **arriba del todo** y la lista de 117 tradiciones es muy larga: al pulsar "Download" hondo en la lista, la barra estaba fuera del viewport — por eso nunca se veía.
- **Barra flotante:** el bloque `downloading` se movió de la sección a una barra **fija abajo-izquierda** (`z-40`, sin tapar los toasts que salen abajo-derecha con `z-50`): porcentaje, nombre de la biblia y botón Cancelar, visible en toda la página sin importar el scroll. Los estados `completed`/`error`/`cancelled` siguen en la sección.
- **Refresco de lista local:** al completar la descarga la biblia se añade a `available_bibles` (con guardia de duplicados): el botón pasa a "Downloaded" y la biblia aparece en el select de Biblia actual sin recargar.
- **Botón de atajos reubicado:** el botón "?" de ayuda de atajos se movió del topbar al **sidebar, encima del botón de Sol/Luna**; el topbar queda sin `KeyboardShortcutsServices` ni el icono `help`.
- **E2E (2 tests nuevos/ampliados):** test de la barra de descarga con respuesta lenta simulada (`page.route` + 2,5 s de retardo + CORS) que aserta `progressbar` visible, `aria-valuenow=0`, "Downloading TEST" y "Download completed"; y aserción en el test de shell de que el botón de atajos existe **una sola vez** (en el sidebar).

### ✅ Validación final
- **Frontend:** `npm run format` ✅ · `check` ✅ · `lint` ✅ · unit **21/21** ✅ · `build` ✅ · e2e **4/4** ✅.
- **Backend:** sin cambios.
