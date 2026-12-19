import { sites } from '../src/sites';

describe('site registry', () => {
  it('does not register the same site name twice', () => {
    const names = sites.map(site => site.name);
    const duplicates = names.filter((name, index) => names.indexOf(name) !== index);
    expect(duplicates).toEqual([]);
  });
});
