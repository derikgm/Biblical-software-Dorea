import { expect, test, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const read_json = (path: string) => JSON.parse(readFileSync(resolve(process.cwd(), path), 'utf-8'));

const LANGUAGE_EN = read_json('src-tauri/resources/en.json');
const LANGUAGE_ES = read_json('src-tauri/resources/es.json');

const SETTINGS = {
  font_size: 16,
  bible_form_lineal: false,
  current_book: 0,
  current_chapter: 1,
  current_bible: '',
  language: 'en',
};

const NOTES_TREE = {
  folder_name: 'notes',
  dir: './Data/notes',
  open: true,
  folders: [
    {
      folder_name: 'Estudios',
      dir: './Data/notes/Estudios',
      open: false,
      folders: [],
      files: [],
    },
  ],
  files: [
    {
      title: 'nota-ejemplo',
      extension: 'txt',
      dir: './Data/notes/nota-ejemplo.txt',
      linked_marks: [],
    },
  ],
};

/**
 * Instala un mock de la capa IPC de Tauri para poder ejecutar la app Angular
 * en un navegador. `save_settings` persiste en localStorage para poder probar
 * la persistencia entre recargas.
 */
async function mock_tauri(page: Page) {
  await page.addInitScript(
    ({ settings, language_en, language_es, notes_tree }) => {
      const storage_key = 'e2e_settings';
      const stored = window.localStorage.getItem(storage_key);
      const current_settings = stored ? JSON.parse(stored) : settings;

      const responses: Record<string, unknown> = {
        get_settings: current_settings,
        get_language: (args?: { language?: string }) =>
          args?.language === 'es' ? language_es : language_en,
        get_available_languages: [
          { code: 'en', name: 'English' },
          { code: 'es', name: 'Español' },
        ],
        get_local_bibles: [],
        get_available_list_of_bibles: [],
        get_notes_folders: notes_tree,
        get_marks: [],
        verify_and_create_data_directory: null,
        save_settings: (args?: { settings?: unknown }) => {
          window.localStorage.setItem(storage_key, JSON.stringify(args?.settings));
          return true;
        },
      };

      let callback_id = 0;

      (window as unknown as { __TAURI_INTERNALS__: unknown }).__TAURI_INTERNALS__ = {
        invoke: async (cmd: string, args?: unknown) => {
          const value = responses[cmd];

          if (typeof value === 'function') return value(args);
          if (value === undefined) throw new Error(`Comando IPC no mockeado: ${cmd}`);

          return value;
        },
        transformCallback: (callback: unknown) => {
          callback_id += 1;
          (window as unknown as Record<number, unknown>)[callback_id] = callback;
          return callback_id;
        },
        unregisterCallback: () => undefined,
        convertFileSrc: (path: string) => path,
      };
    },
    {
      settings: SETTINGS,
      language_en: LANGUAGE_EN,
      language_es: LANGUAGE_ES,
      notes_tree: NOTES_TREE,
    },
  );
}

test.beforeEach(async ({ page }) => {
  await mock_tauri(page);
});

test('carga el shell, el estado vacío de Biblia y la navegación', async ({ page }) => {
  await page.goto('/');

  await expect(page).toHaveTitle('Dorea');
  await expect(page.getByText('There is no Bible available', { exact: false })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Biblia' })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Notas' })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Ajustes' })).toBeVisible();

  // El botón de ayuda de atajos vive en el sidebar, encima del tema.
  await expect(page.getByRole('button', { name: 'Atajos de teclado' })).toHaveCount(1);
});

test('cambia el idioma a español y lo conserva tras recargar', async ({ page }) => {
  await page.goto('/settings');

  await expect(page.getByRole('heading', { name: 'Settings' })).toBeVisible();

  await page.locator('#language-select').selectOption('es');

  await expect(page.getByRole('heading', { name: 'Ajustes' })).toBeVisible();
  await expect(page.getByText('Elige el idioma de la interfaz')).toBeVisible();

  await page.reload();

  await expect(page.getByRole('heading', { name: 'Ajustes' })).toBeVisible();
  await expect(page.locator('#language-select')).toHaveValue('es');
});

test('muestra las notas del fixture y permite buscarlas', async ({ page }) => {
  await page.goto('/notes');

  await expect(page.getByRole('button', { name: 'Add new note' })).toBeVisible();

  await page.keyboard.press('Control+p');

  await expect(page.getByRole('dialog', { name: 'Buscar nota' })).toBeVisible();

  const filter = page.getByLabel('Filtrar notas por título');
  await filter.pressSequentially('ejemplo');

  await expect(page.getByRole('button', { name: /nota-ejemplo/ })).toBeVisible();
});

test('muestra la barra de descarga mientras se descarga una biblia', async ({ page }) => {
  // Lista de descargables con una biblia de prueba y save_bible respondiendo.
  await page.addInitScript(() => {
    const internals = (
      window as unknown as {
        __TAURI_INTERNALS__: { invoke: (cmd: string, args?: unknown) => Promise<unknown> };
      }
    ).__TAURI_INTERNALS__;

    const original_invoke = internals.invoke;

    internals.invoke = (cmd: string, args?: unknown) => {
      if (cmd === 'get_available_list_of_bibles') {
        return Promise.resolve([
          {
            abbreviation: 'TEST',
            translation: 'Test Bible',
            url: 'https://api.getbible.net/v2/test-bible.json',
            lang: 'en',
            language: 'English',
          },
        ]);
      }

      if (cmd === 'save_bible') return Promise.resolve(true);

      return original_invoke(cmd, args);
    };
  });

  // Respuesta lenta para que la barra se pueda ver durante la descarga.
  await page.route('https://api.getbible.net/v2/test-bible.json', async (route) => {
    await new Promise((r) => setTimeout(r, 2500));
    await route.fulfill({
      contentType: 'application/json',
      headers: { 'access-control-allow-origin': '*' },
      body: JSON.stringify({ abbreviation: 'TEST', translation: 'Test Bible' }),
    });
  });

  await page.goto('/settings');

  await page.getByRole('button', { name: 'Download', exact: true }).click();

  const progressbar = page.getByRole('progressbar');
  await expect(progressbar).toBeVisible();
  await expect(progressbar).toHaveAttribute('aria-valuenow', '0');
  await expect(page.getByText('Downloading TEST')).toBeVisible();

  await expect(page.getByText('Download completed')).toBeVisible({ timeout: 10_000 });
});
