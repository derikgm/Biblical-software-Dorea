# Esquema de datos de la Biblia

Dorea carga cada traducción desde un archivo JSON en el directorio de datos de la app
(`src-tauri/Data/bibles/<abreviatura>.json`). Este documento fija el contrato entre el
JSON y las estructuras Rust (`src-tauri/src/bible/bible_handler.rs`) y TypeScript
(`src/app/interfaces/bible-interface.ts`).

## Estructura

```
Bible
└── books: Book[]
    └── chapters: Chapter[]
        └── verses: Verse[]
```

### `Bible`

| Campo | Tipo | Obligatorio | Descripción |
|---|---|---|---|
| `translation` | `string` | ✅ | Nombre de la traducción (p. ej. `"Reina Valera 1909"`). |
| `abbreviation` | `string` | ✅ | Identificador único; coincide con el nombre del archivo (`RVR1909`). |
| `description` | `string` | ✅ | Descripción libre de la traducción. |
| `lang` | `string` | ✅ | Código de idioma (`"es"`). |
| `language` | `string` | ✅ | Nombre del idioma (`"Español"`). |
| `direction` | `"LTR"` \| `"RTL"` | ✅ | Dirección de lectura. |
| `encoding` | `string` | ✅ | Codificación del texto (`"UTF-8"`). |
| `books` | `Book[]` | ✅ | Libros en orden canónico. |
| `distribution_*` | `string` / `Record<string,string>` | ❌ | Metadatos de distribución opcionales (`lcsh`, `version`, `version_date`, `abbreviation`, `about`, `license`, `sourcetype`, `source`, `versification`, `history`). |

### `Book`

| Campo | Tipo | Descripción |
|---|---|---|
| `nr` | `number` | Número de libro **1-based** (Génesis = 1). |
| `name` | `string` | Nombre del libro. |
| `chapters` | `Chapter[]` | Capítulos del libro. |

### `Chapter`

| Campo | Tipo | Descripción |
|---|---|---|
| `chapter` | `number` | Número de capítulo **1-based**. |
| `name` | `string` | Título del capítulo. |
| `verses` | `Verse[]` | Versículos del capítulo. |

### `Verse`

| Campo | Tipo | Descripción |
|---|---|---|
| `chapter` | `number` | Capítulo al que pertenece (1-based). |
| `verse` | `number` | Número de versículo (1-based). |
| `name` | `string` | Referencia legible (`"Génesis 1:1"`). Se usa como `verse_string` en el índice. |
| `text` | `string` | Texto del versículo. |

## Ejemplo mínimo válido

```json
{
  "translation": "Biblia de prueba",
  "abbreviation": "TST",
  "description": "Traducción de ejemplo para tests",
  "lang": "es",
  "language": "Español",
  "direction": "LTR",
  "encoding": "UTF-8",
  "books": [
    {
      "nr": 1,
      "name": "Génesis",
      "chapters": [
        {
          "chapter": 1,
          "name": "Capítulo 1",
          "verses": [
            {
              "chapter": 1,
              "verse": 1,
              "name": "Génesis 1:1",
              "text": "En el principio creó Dios los cielos y la tierra."
            }
          ]
        }
      ]
    }
  ]
}
```

## Índice de búsqueda

`index_the_bible` recorre los versículos en orden y les asigna un índice global
**1-based** (`cont` empieza en 1). Ese índice es el que devuelve `search_in_bible`
y el que usan `IndexedVerse.book_number`, `chapter_number` y `verse_number` para
reconstruir la referencia.

## Validación

El contrato se comprueba automáticamente en `cargo test --lib`:

- `valida_esquema_de_biblia` deserializa el ejemplo mínimo y verifica libros,
  capítulos y versículos.
- `rechaza_biblia_sin_campos_requeridos` garantiza que un JSON incompleto falla.

Cualquier cambio en las estructuras debe acompañarse de la actualización de este
documento y de dichos tests.
