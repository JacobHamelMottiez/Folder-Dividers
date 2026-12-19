import test from 'node:test';
import assert from 'node:assert/strict';
import { place, readDividers, relocate } from '../src/dividers.ts';

const native = path => ({ path, group: '' });

test('native rows, duplicate folder shortcuts, and group headings are independent', () => {
    const entries = [];
    assert.ok(place(entries, native('Projects')));
    assert.ok(place(entries, { group: 'work', path: 'Projects' }));
    assert.ok(place(entries, { group: 'work', path: '' }));
    assert.ok(!place(entries, native('Projects')));
    const [line, shortcut, heading] = entries;
    line.label = 'In progress';
    assert.ok(!place(entries, heading, line));
    assert.ok(place(entries, native('Drafts'), line));
    assert.equal(line.label, 'In progress');
    assert.equal(shortcut.path, 'Projects');
    assert.equal(heading.path, '');
    assert.deepEqual(readDividers({ dividers: JSON.parse(JSON.stringify(entries)) }), entries);
});

test('renames track descendants and deletes leave similar folder names untouched', () => {
    const lines = [];
    for (const path of ['Drafts', 'Drafts/Notes.md', 'Drafts-old', 'Other']) place(lines, native(path));
    assert.ok(relocate(lines, 'Drafts', 'Writing/Drafts'));
    assert.deepEqual(lines.map(line => line.path), ['Writing/Drafts', 'Writing/Drafts/Notes.md', 'Drafts-old', 'Other']);
    assert.ok(relocate(lines, 'Writing'));
    assert.deepEqual(lines.map(line => line.path), ['Drafts-old', 'Other']);
    assert.ok(!relocate(lines, 'Drafts'));
});

test('invalid saved rows, stale drag references, and duplicate destinations are safe', () => {
    const lines = readDividers({ dividers: [null, {}, native(''), native('/'), native('A'), native('A'), native('B')] });
    assert.equal(lines.length, 2);
    assert.ok(!place(lines, native('C'), { ...lines[0] }));
    relocate(lines, 'A', 'B');
    assert.equal(lines.length, 1);
    assert.equal(lines[0].path, 'B');
});

test('duplicate or malformed ids are repaired while valid group ids and labels survive', () => {
    const lines = readDividers({ dividers: [
        { ...native('Inbox'), id: 'good-id-1', label: '  Today  ' },
        { group: 'work', path: 'Inbox', id: 'good-id-1', label: 123 },
        { group: 'work', path: '', id: 'unsafe selector', label: '<example>' }
    ] });
    assert.equal(lines[0].id, 'good-id-1');
    assert.equal(new Set(lines.map(line => line.id)).size, 3);
    assert.ok(lines.every(line => /^[a-z0-9-]+$/i.test(line.id)));
    assert.deepEqual(lines.map(line => line.label), ['Today', '', '<example>']);
    assert.deepEqual(lines.map(line => line.group), ['', 'work', 'work']);
});

test('a moved folder updates all its shortcuts and preserves the group heading', () => {
    const lines = [];
    for (const group of ['', 'home', 'work']) place(lines, { group, path: 'Ideas' });
    place(lines, { group: 'home', path: '' });
    assert.ok(relocate(lines, 'Ideas', 'Archive/Ideas'));
    assert.deepEqual(lines.map(line => line.path), ['Archive/Ideas', 'Archive/Ideas', 'Archive/Ideas', '']);
    assert.ok(relocate(lines, 'Archive'));
    assert.equal(lines.length, 1);
    assert.equal(lines[0].group, 'home');
    assert.equal(lines[0].path, '');
});
