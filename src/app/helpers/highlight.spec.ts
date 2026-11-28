import { build_highlight_segments, escape_reg_exp } from './highlight';
import { BIBLE_FIXTURE } from '../testing/fixtures/bible-fixture';

describe('build_highlight_segments', () => {
  const genesis_1_1 = BIBLE_FIXTURE.books[0].chapters[0].verses[0].text;

  it('marca las coincidencias sin perder texto', () => {
    const segments = build_highlight_segments(genesis_1_1, ['Dios']);

    expect(
      segments.filter((segment) => segment.highlighted).map((segment) => segment.text),
    ).toEqual(['Dios']);
    expect(segments.map((segment) => segment.text).join('')).toBe(genesis_1_1);
  });

  it('no resalta nada si no hay palabras', () => {
    expect(build_highlight_segments(genesis_1_1, [])).toEqual([
      { text: genesis_1_1, highlighted: false },
    ]);
  });

  it('ignora mayúsculas/minúsculas y respeta límites de palabra', () => {
    const segments = build_highlight_segments('Dios creó; dioses no.', ['dios']);

    expect(
      segments.filter((segment) => segment.highlighted).map((segment) => segment.text),
    ).toEqual(['Dios']);
  });

  it('escapa metacaracteres de RegExp', () => {
    expect(escape_reg_exp('a+b(c)')).toBe('a\\+b\\(c\\)');
  });
});
