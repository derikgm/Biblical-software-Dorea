import { combo_from_event } from './keyboard-shortcuts-services';

function key_event(init: KeyboardEventInit): KeyboardEvent {
  return new KeyboardEvent('keydown', init);
}

describe('combo_from_event', () => {
  it('compone modificadores y tecla en mayúsculas', () => {
    expect(combo_from_event(key_event({ key: 'p', ctrlKey: true }))).toBe('Ctrl+P');
    expect(combo_from_event(key_event({ key: 'S', ctrlKey: true, shiftKey: true }))).toBe(
      'Ctrl+Shift+S',
    );
    expect(combo_from_event(key_event({ key: 'F1' }))).toBe('F1');
  });

  it('trata Meta (Cmd) como Ctrl', () => {
    expect(combo_from_event(key_event({ key: 'p', metaKey: true }))).toBe('Ctrl+P');
  });

  it('ignora pulsaciones de solo modificador', () => {
    expect(combo_from_event(key_event({ key: 'Control', ctrlKey: true }))).toBe('');
    expect(combo_from_event(key_event({ key: 'Shift', shiftKey: true }))).toBe('');
  });
});
