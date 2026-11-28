import { Bible } from '../../interfaces/bible-interface';

/** Biblia mínima y determinista para tests de frontend. */
export const BIBLE_FIXTURE: Bible = {
  translation: 'Biblia de prueba',
  abbreviation: 'TST',
  description: 'Traducción de ejemplo para tests',
  lang: 'es',
  language: 'Español',
  direction: 'LTR',
  encoding: 'UTF-8',
  books: [
    {
      nr: 1,
      name: 'Génesis',
      chapters: [
        {
          chapter: 1,
          name: 'Capítulo 1',
          verses: [
            {
              chapter: 1,
              verse: 1,
              name: 'Génesis 1:1',
              text: 'En el principio creó Dios los cielos y la tierra.',
            },
            {
              chapter: 1,
              verse: 2,
              name: 'Génesis 1:2',
              text: 'Y la tierra estaba desordenada y vacía.',
            },
          ],
        },
      ],
    },
    {
      nr: 2,
      name: 'Éxodo',
      chapters: [
        {
          chapter: 1,
          name: 'Capítulo 1',
          verses: [
            {
              chapter: 1,
              verse: 1,
              name: 'Éxodo 1:1',
              text: 'Estos son los nombres de los hijos de Israel.',
            },
          ],
        },
      ],
    },
  ],
};
