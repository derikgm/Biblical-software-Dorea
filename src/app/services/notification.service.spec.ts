import { fakeAsync, TestBed, tick } from '@angular/core/testing';
import { NotificationService } from './notification.service';

describe('NotificationService', () => {
  let service: NotificationService;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(NotificationService);
  });

  it('apila la notificación más nueva arriba de las anteriores', () => {
    service.error('primera');
    service.error('segunda');
    service.error('tercera');

    const messages = service.notifications().map((n) => n.message);
    expect(messages).toEqual(['tercera', 'segunda', 'primera']);
  });

  it('mantiene como máximo 5 visibles descartando la más antigua', () => {
    for (let i = 1; i <= 7; i++) {
      service.error(`error ${i}`);
    }

    const messages = service.notifications().map((n) => n.message);
    expect(messages.length).toBe(5);
    expect(messages[0]).toBe('error 7');
    expect(messages[4]).toBe('error 3');
  });

  it('auto-cierra todas las notificaciones a los 5 segundos', fakeAsync(() => {
    service.error('uno');
    service.success('dos');
    service.warning('tres');

    expect(service.notifications().length).toBe(3);

    tick(5000);

    expect(service.notifications().length).toBe(0);
  }));

  it('cierra por id y limpia todo', () => {
    const id = service.error('uno');
    service.error('dos');

    service.dismiss(id);

    expect(service.notifications().map((n) => n.message)).toEqual(['dos']);

    service.clear();
    expect(service.notifications().length).toBe(0);
  });

  it('guarda el error tipado del backend como payload', () => {
    const payload = {
      code: 1,
      kind: 'not_found' as const,
      context: 'bible.get_all_bible',
      detail: 'No such file or directory (os error 2)',
    };

    service.error(payload);

    const [notification] = service.notifications();
    expect(notification.error).toEqual(payload);
    // De respaldo, el mensaje es el detalle técnico original.
    expect(notification.message).toBe(payload.detail);
    expect(notification.type).toBe('error');
  });
});
