import { NoteHistoryService } from './note-history-service';

describe('NoteHistoryService', () => {
  let service: NoteHistoryService;

  beforeEach(() => {
    service = new NoteHistoryService();
    service.reset('v0');
  });

  it('registra cambios y permite deshacer y rehacer', () => {
    expect(service.can_undo()).toBeFalse();
    expect(service.can_redo()).toBeFalse();

    service.record('v1');
    expect(service.can_undo()).toBeTrue();
    expect(service.can_redo()).toBeFalse();

    service.record('v2');

    expect(service.undo()).toBe('v1');
    expect(service.can_redo()).toBeTrue();

    expect(service.undo()).toBe('v0');
    expect(service.can_undo()).toBeFalse();

    expect(service.redo()).toBe('v1');
    expect(service.redo()).toBe('v2');
    expect(service.can_redo()).toBeFalse();
  });
});
