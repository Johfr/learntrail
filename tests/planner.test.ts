import { test } from 'node:test';
import assert from 'node:assert/strict';
import { arrangeWeeks, daysBetween, validRange, weeksFor } from '../src/utils/dates.ts';
import { blankDay, deleteSubject, effectiveSegments, makeProject, progress } from '../src/utils/project.ts';
test('112 jours inclusifs et 16 semaines, ordre en colonnes', () => {
    const weeks = weeksFor('2026-12-07', '2027-03-28');
    assert.equal(daysBetween('2026-12-07', '2027-03-28'), 112);
    assert.equal(weeks.length, 16);
    assert.deepEqual(arrangeWeeks(weeks, 2, 'column').slice(0, 4).map(w => w?.number), [1, 9, 2, 10]);
    assert.equal(weeks.flatMap(w => w.dates).filter(Boolean).length, 112);
});
test('semaines incomplètes, DST et dates invalides', () => {
    const weeks = weeksFor('2027-03-27', '2027-03-30');
    assert.equal(weeks.length, 2);
    assert.equal(weeks.flatMap(w => w.dates).filter(Boolean).length, 4);
    assert.equal(daysBetween('2027-03-27', '2027-03-30'), 4);
    assert.equal(validRange('2027-02-30', '2027-03-01'), false);
    assert.equal(validRange('2027-03-02', '2027-03-01'), false);
});
test('paramètres indépendants et valeurs des zones masquées conservées', () => {
    const a = makeProject({ title: 'A', start: '2027-01-01', end: '2027-01-02' }), b = makeProject({ title: 'B', start: a.start, end: a.end });
    a.settings.segments = 3;
    assert.equal(b.settings.segments, 2);
    a.days[a.start] = blankDay();
    a.days[a.start].slots = [a.subjects[0].id, null, a.subjects[1].id];
    a.days[a.start].segments = 1;
    assert.equal(effectiveSegments(a, a.start), 1);
    assert.deepEqual(progress(a), { filled: 1, total: 4, days: 1 });
    delete a.days[a.start].segments;
    assert.equal(progress(a).filled, 2);
});
test('supprimer une matière nettoie les affectations', () => {
    const a = makeProject({ title: 'A', start: '2027-01-01', end: '2027-01-01' });
    const id = a.subjects[0].id;
    a.days[a.start] = { slots: [id, null, id] };
    deleteSubject(a, id);
    assert.deepEqual(a.days[a.start].slots, [null, null, null]);
    assert.equal(a.subjects.some(s => s.id === id), false);
});
test('la répartition sur trois colonnes gère une dernière colonne incomplète', () => {
    assert.deepEqual(arrangeWeeks([1, 2, 3, 4, 5, 6, 7], 3, 'column'), [1, 4, 7, 2, 5, null, 3, 6, null]);
    assert.deepEqual(arrangeWeeks([1, 2, 3], 2, 'row'), [1, 2, 3]);
});
