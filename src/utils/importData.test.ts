import { describe, expect, it } from 'vitest';
import { parseImportedData } from './importData';

describe('cost import', () => {
  it('retains zero costs in both formats', () => {
    for (const [input, file] of [['name,hourlyCost,totalSpend\nfree,0,0', 'a.csv'],
      ['[{"name":"free","hourlyCost":0,"totalSpend":"0"}]', 'b.JSON']]) {
      expect(parseImportedData(input, file).resources[0]).toMatchObject({ hourlyCost: 0, totalSpend: 0 });
    }
  });
  it('handles multiline labels, apostrophes, commas and escaped quotes', () => {
    const csv = `name,rate\r\n"O'Brien, ""west""\ncluster",0.25`;
    expect(parseImportedData(csv, 'file.csv').resources[0]).toMatchObject({
      name: `O'Brien, "west"\ncluster`, hourlyCost: 0.25
    });
  });
  it('estimates only from an explicit rate and rejects partial batches', () => {
    expect(parseImportedData('name,rate\nx,0.25', 'a.csv').resources[0].totalSpend).toBe(180);
    expect(parseImportedData('[{"name":"x","hourlyCost":1},{}]', 'a.json').resources).toEqual([]);
  });
  it.each(['{}', 'foo,bar\nx,y', 'name,rate\nx,', '{"name":"x"}', 'name,rate\n"unterminated,1', 'name,rate\nx,1usd', 'name,rate\nx,Infinity',
    'name,rate\nx', 'name,name\na,b', '[]', '[null]'])('rejects malformed input %s', input => {
    expect(parseImportedData(input, 'data.csv').success).toBe(false);
  });
});
