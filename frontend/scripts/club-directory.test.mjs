import assert from 'node:assert/strict';
import test from 'node:test';
import { readFile } from 'node:fs/promises';
import ts from 'typescript';

const source = await readFile(new URL('../src/lib/clubDirectory.ts', import.meta.url), 'utf8');
const { outputText } = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2023 } });
const { clubDirectory, memberLabel, pageSize } = await import(`data:text/javascript;base64,${Buffer.from(outputText).toString('base64')}`);

test('club list uses server default ranking and limit/offset pagination', () => {
  const result = clubDirectory(new URLSearchParams());
  assert.equal(result.ordering, '-member_count');
  assert.equal(result.page, 1);
  assert.equal(result.url, `/anime/clubs/?limit=${pageSize}&offset=0`);
});

test('club search preserves special characters when paging and sorting', () => {
  const search = 'Аниме + манга & кино?';
  for (const ordering of ['member_count', 'created_at', '-created_at']) {
    const params = new URLSearchParams({ search: '  ' + search + ' ', ordering, page: '3' });
    const result = clubDirectory(params);
    const query = new URL(result.url, 'http://localhost').searchParams;
    assert.equal(query.get('search'), search);
    assert.equal(query.get('ordering'), ordering);
    assert.equal(query.get('offset'), String(pageSize * 2));
    assert.equal(result.page, 3);
  }
});

test('invalid page and unsupported ordering fall back to the first ranked page', () => {
  const defaults = clubDirectory(new URLSearchParams());
  for (const page of ['0', '-5', '1.5', 'no', 'Infinity', '9007199254740991']) {
    assert.deepEqual(clubDirectory(new URLSearchParams({ page, ordering: 'owner', search: '  ' })), defaults);
  }
});

test('member labels use the Russian numeral forms', () => {
  for (const count of [1, 21, 101]) assert.equal(memberLabel(count), 'участник');
  for (const count of [2, 3, 4, 22, 104]) assert.equal(memberLabel(count), 'участника');
  for (const count of [0, 5, 11, 12, 14, 20, 111, 113]) assert.equal(memberLabel(count), 'участников');
});
