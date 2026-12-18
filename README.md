# Dorea

Aplicación de escritorio para **leer la Biblia y tomar notas**, con vinculación de notas a versículos concretos.

- **Frontend:** Angular 20 (standalone components, signals) + Tailwind CSS 3.
- **Backend:** Tauri 2 con comandos en Rust.
- **Datos:** en desarrollo, `src-tauri/Data/`; en producción, el directorio de datos de la app.
- **Documentación:** comandos del puente Tauri en [`docs/comandos-tauri.md`](./docs/comandos-tauri.md).

## Requisitos

- Node.js 20+ y pnpm (`corepack enable pnpm`).
- Rust (stable) y las dependencias de Tauri para tu sistema.
- Linux: `webkit2gtk`, `libgtk-3-dev`, `librsvg2-dev`, `build-essential`, `libssl-dev`.

## Instalación

```bash
pnpm install
```

## Desarrollo

```bash
# Solo el frontend (navegador, puerto 1420)
pnpm run start

# App completa de escritorio (compila Angular + Rust)
pnpm run tauri:dev
```

## Compilar / empaquetar

```bash
# Bundle del frontend
pnpm run build

# Ejecutable de escritorio (instaladores)
pnpm run tauri:build
```

## Comprobaciones

```bash
# Tipado del frontend (sin emitir)
pnpm run check

# Lint y formato del frontend
pnpm run lint
pnpm run format:check

# Compilación del backend Rust
cd src-tauri && cargo check

# Formato y lints de Rust
pnpm run rust:fmt
pnpm run rust:clippy

# Tests unitarios de Rust
cd src-tauri && cargo test --lib
```

## Pruebas

```bash
# Tests unitarios del frontend (Karma + FirefoxHeadless)
pnpm test

# En modo vigilancia
pnpm run test:watch

# Tests E2E (Playwright + Firefox)
pnpm run e2e
```

Requisitos de pruebas: **Firefox** instalado para Karma y el navegador de Playwright
(`pnpm exec playwright install firefox`). Los E2E mockean la capa IPC de Tauri, así
que no necesitan compilar el backend.

## Atajos de teclado

- `Ctrl+P`: buscar notas.
- `Ctrl+S`: guardar la nota actual (también se autoguarda al dejar de escribir).
- `F1`: abrir o cerrar la ayuda de atajos.

Los atajos se pueden cambiar desde **Ajustes → Atajos de teclado**.

## Copias de seguridad

En **Ajustes → Copia de seguridad** puedes exportar notas, vínculos nota↔versículo y
resaltados a un único JSON, o importarlos de nuevo. Al importar se sobrescriben las
notas con la misma ruta y se conservan las demás.

## Estructura

```
src/                      Frontend Angular
  app/
    components/           Componentes reutilizables (sidebar, topbar, mark, ...)
    pages/                Páginas enrutadas (main, notes, settings)
    services/             Estado y acceso a Tauri (signals)
    interfaces/           Tipos compartidos
    directives/           Directivas propias
src-tauri/                Backend Tauri/Rust
  src/
    bible/                Lectura de biblias, índice de búsqueda y marcas
    notes/                CRUD de notas y carpetas, notas vinculadas
    settings/             Ajustes e idioma
    helpers/              Rutas de datos y utilidades
  Data/                   Datos de usuario (biblias, notas, marcas, idioma)
  resources/              Recursos de la app (idioma por defecto, plantillas)
```

## Estado del proyecto

Las 14 secciones de [`pulimiento.md`](./pulimiento.md) están cerradas (hoja de ruta de pulimiento completada; el Tauri updater se descartó). Decisiones, lotes y validaciones quedan registrados allí.
