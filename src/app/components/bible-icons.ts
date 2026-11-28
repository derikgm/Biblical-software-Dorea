import { provideIcons } from '@ng-icons/core';
import { heroBars3, heroBars3CenterLeft, heroEquals, heroPause } from '@ng-icons/heroicons/outline';

/**
 * Iconos compartidos del control de la Biblia (barras de formato y posición).
 * Se centralizan aquí para no registrar el mismo `provideIcons` en cada componente.
 */
export const BIBLE_CONTROL_ICONS = {
  row: heroBars3,
  lineal: heroBars3CenterLeft,
  right: heroEquals,
  top: heroPause,
};

export function provide_bible_control_icons() {
  return provideIcons(BIBLE_CONTROL_ICONS);
}
