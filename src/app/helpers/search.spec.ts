import { folder_label, folder_of, matches_search, normalize_search_text } from './search';

describe('búsqueda de notas', () => {
  it('normaliza mayúsculas y acentos', () => {
    expect(normalize_search_text('Génesis ÁRBOL')).toBe('genesis arbol');
  });

  it('encuentra coincidencias sin distinguir mayúsculas ni acentos', () => {
    expect(matches_search('Estudio de Génesis', 'genesis')).toBeTrue();
    expect(matches_search('Estudio de Génesis', 'GÉNESIS')).toBeTrue();
    expect(matches_search('Estudio de Génesis', 'éxodo')).toBeFalse();
  });

  it('considera una consulta vacía como coincidencia', () => {
    expect(matches_search('cualquier nota', '   ')).toBeTrue();
  });

  it('extrae la carpeta contenedora de una ruta', () => {
    expect(folder_of('./Data/notes/Estudios/nota.txt')).toBe('./Data/notes/Estudios');
    expect(folder_of('nota.txt')).toBe('');
  });

  it('muestra solo el último segmento de la carpeta', () => {
    expect(folder_label('./Data/notes/Estudios')).toBe('Estudios');
    expect(folder_label('')).toBe('');
  });
});
