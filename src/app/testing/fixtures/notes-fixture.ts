import { Folder } from '../../interfaces/tree-folder-interfaces';

/** Árbol de notas mínimo y determinista para tests de frontend. */
export const NOTES_FIXTURE: Folder = {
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
      linked_marks: [
        {
          style: 0,
          start: 0,
          end: 10,
          book: 1,
          chapter: 1,
          start_verse: 1,
          end_verse: 1,
        },
      ],
    },
  ],
};
