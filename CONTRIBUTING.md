# Contribución — Dorea

Gracias por tu interés en contribuir a **Dorea**.

## Requisitos

- **Frontend:** Node.js 20+ y pnpm (`corepack enable pnpm`).
- **Backend:** Rust (stable) y las dependencias de Tauri para el sistema.
- **Linux:** `webkit2gtk`, `libgtk-3-dev`, `librsvg2-dev`, `build-essential`, `libssl-dev`.

## Comandos básicos

```bash
pnpm install

# Frontend
pnpm run start         # app en navegador (puerto 1420)
pnpm run check         # type-check del frontend (sin emitir)
pnpm run lint          # ESLint
pnpm run format:check # Prettier
pnpm run build         # bundle del frontend

# Backend
cd src-tauri && cargo check
cargo clippy -- -D warnings
cargo fmt --check
cargo test --lib

# Pruebas
pnpm test              # unitarios (Karma + FirefoxHeadless)
pnpm run e2e           # E2E (Playwright + Firefox)

# App de escritorio completa
pnpm run tauri:dev
pnpm run tauri:build
```

## Convenciones

- **Commits / ramas:** ramas tipo `feat/...`, `fix/...`, `docs/...`, `chore/...`; mensajes descriptivos (conventional commits si el historial lo permite).
- **Código:** Angular 20 standalone + signals + Tailwind CSS 3; backend Tauri 2 con comandos Rust (`Result<T, String>`).
- **Nomenclatura:**
  - **Idioma:** identificadores siempre en **inglés**; los textos visibles van en `src-tauri/resources/*.json` (i18n).
  - **TypeScript:** `snake_case` para variables, campos, funciones y métodos; `PascalCase` para clases, interfaces y tipos; `UPPER_SNAKE_CASE` para constantes.
  - **Rust:** `snake_case` para funciones/variables y `PascalCase` para tipos (rustfmt).
  - **DTO de IPC:** las claves que comparten frontend y backend conservan el nombre que serializa Rust (`font_size`, `book_number`, etc.). Al llamar `invoke`, los argumentos multi-palabra van en `camelCase` (`newDir`, `isDir`).
  - **Archivos y selectores:** archivos en `kebab-case`; selectores de componentes/directivas con prefijo `app-`/`appX`; clases CSS en `kebab-case`.
- **Validación antes de abrir un PR:** `pnpm run check`, `pnpm run lint`, `pnpm run format:check`, `pnpm run build` y, en el backend, `cargo check`, `cargo clippy -- -D warnings`, `cargo test --lib`.

## Documentación del proyecto

- `README.md`: visión general, requisitos, instalación y comandos.
- `docs/comandos-tauri.md`: contratos de los comandos IPC frontend ⇄ backend.
- `pulimiento.md`: hoja de ruta, errores conocidos y estado de avance.

## Reporte de bugs / contribución de código

- Abre un issue describiendo el bug o la propuesta, con pasos de reproducción y contexto.
- Para cambios de UI, mantén la accesibilidad (labels, roles, foco) y el idioma de los textos (recursos i18n).
- Para cambios de backend, actualiza `docs/comandos-tauri.md` si cambian firmas o payloads.
