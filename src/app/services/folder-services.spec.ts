import { NOTES_FIXTURE } from '../testing/fixtures/notes-fixture';
import { remove_folder_from_tree } from './folder-services';

describe('remove_folder_from_tree', () => {
  it('elimina una carpeta hija por referencia', () => {
    const tree = structuredClone(NOTES_FIXTURE);
    const target = tree.folders[0];

    expect(remove_folder_from_tree(tree, target)).toBeTrue();
    expect(tree.folders.length).toBe(0);
  });

  it('devuelve false si la carpeta no pertenece al árbol', () => {
    const tree = structuredClone(NOTES_FIXTURE);
    const orphan = structuredClone(NOTES_FIXTURE.folders[0]);

    expect(remove_folder_from_tree(tree, orphan)).toBeFalse();
  });
});
