import { test } from 'node:test';
import assert from 'node:assert/strict';
import { arrangeWeeks, daysBetween, validRange, weeksFor } from '../src/utils/dates.ts';
import { blankDay, deleteSubject, deleteSubjects, effectiveSegments, makeProject, progress, reorderSubjects, updateDay } from '../src/utils/project.ts';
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
    a.days[a.start].slots = [[a.subjects[0].id], [], [a.subjects[1].id]];
    a.days[a.start].segments = 1;
    assert.equal(effectiveSegments(a, a.start), 1);
    assert.deepEqual(progress(a), { filled: 1, total: 4, days: 1 });
    delete a.days[a.start].segments;
    assert.equal(progress(a).filled, 2);
});
test('supprimer une matière nettoie les affectations', () => {
    const a = makeProject({ title: 'A', start: '2027-01-01', end: '2027-01-01' });
    const id = a.subjects[0].id;
    a.days[a.start] = { slots: [[id, a.subjects[1].id], [], [id]] };
    deleteSubject(a, id);
    assert.deepEqual(a.days[a.start].slots, [[a.subjects[0].id], [], []]);
    assert.equal(a.subjects.some(s => s.id === id), false);
});
test('la répartition sur trois à cinq colonnes gère une dernière colonne incomplète', () => {
    assert.deepEqual(arrangeWeeks([1, 2, 3, 4, 5, 6, 7], 3, 'column'), [1, 4, 6, 2, 5, 7, 3, null, null]);
    assert.deepEqual(arrangeWeeks([1, 2, 3, 4, 5, 6, 7, 8, 9], 4, 'column'), [1, 4, 6, 8, 2, 5, 7, 9, 3, null, null, null]);
    assert.deepEqual(arrangeWeeks([1, 2, 3, 4, 5, 6, 7, 8, 9], 5, 'column'), [1, 3, 5, 7, 9, 2, 4, 6, 8, null]);
    assert.deepEqual(arrangeWeeks([1, 2, 3], 2, 'row'), [1, 2, 3]);
});

test('seize semaines occupent les cinq colonnes en ordre vertical sans perdre ni dupliquer de semaine', () => {
    const weeks = Array.from({ length: 16 }, (_, index) => index + 1);
    const arranged = arrangeWeeks(weeks, 5, 'column');
    assert.deepEqual(arranged.slice(0, 5), [1, 5, 8, 11, 14]);
    const columns = Array.from({ length: 5 }, (_, column) => arranged.filter((week, index) => index % 5 === column && week !== null));
    assert.deepEqual(columns.flat(), weeks);
    assert.deepEqual(columns.map(column => column.length), [4, 3, 3, 3, 3]);
});

test('réordonner une huitième matière préserve les matières, les affectations et la progression', () => {
    const project = makeProject({ title: 'Ordre', start: '2027-01-01', end: '2027-01-02' });
    project.subjects = Array.from({ length: 8 }, (_, index) => ({
        ...project.subjects[index % project.subjects.length], id: `subject-${index + 1}`, name: `Matière ${index + 1}`,
    }));
    const initialSubjects = [...project.subjects];
    project.days[project.start] = { segments: 1, slots: [[initialSubjects[0].id], [], ['subject-8']] };
    const initialDays = JSON.stringify(project.days);
    const initialProgress = progress(project);
    const order = ['subject-8', ...initialSubjects.slice(0, -1).map(subject => subject.id)];

    reorderSubjects(project, order);

    assert.deepEqual(project.subjects.map(subject => subject.id), order);
    assert.equal(project.subjects[0], initialSubjects[7]);
    assert.deepEqual(project.subjects.slice(1), initialSubjects.slice(0, -1));
    assert.equal(JSON.stringify(project.days), initialDays);
    assert.deepEqual(progress(project), initialProgress);
});

test('un ordre incomplet, dupliqué ou inconnu ne retire ni ne remplace de matière', () => {
    const project = makeProject({ title: 'Ordre invalide', start: '2027-01-01', end: '2027-01-01' });
    const original = JSON.stringify(project);
    const ids = project.subjects.map(subject => subject.id);
    for (const order of [ids.slice(1), [...ids, 'unknown'], [ids[0], ...ids.slice(0, -1)], ['unknown', ...ids.slice(1)]]) {
        reorderSubjects(project, order);
        assert.equal(JSON.stringify(project), original);
    }
});

test('enregistrer toute une journée conserve les moments masqués et compte les moments, pas les matières', () => {
    const project = makeProject({ title: 'Journée', start: '2027-01-01', end: '2027-01-01' });
    project.subjects.push({ id: 'subject-4', name: 'Quatrième', symbol: 'star', color: '#f4e3a7' });
    const ids = project.subjects.slice(0, 4).map(subject => subject.id);
    const day = { segments: 1 as const, slots: [[...ids], [...ids], [...ids]] as [string[], string[], string[]] };
    updateDay(project, project.start, day);
    day.slots[0].pop();
    assert.equal(project.days[project.start].slots[0].length, 4);
    assert.deepEqual(progress(project), { filled: 1, total: 1, days: 1 });
    updateDay(project, project.start, { ...project.days[project.start], segments: 3 });
    assert.deepEqual(project.days[project.start].slots, [ids, ids, ids]);
    assert.deepEqual(progress(project), { filled: 3, total: 3, days: 1 });
});

test('une sélection invalide ne modifie aucun moment de la journée', () => {
    const project = makeProject({ title: 'Limites', start: '2027-01-01', end: '2027-01-01' });
    project.subjects.push(
        { id: 'subject-4', name: 'Quatrième', symbol: 'star', color: '#f4e3a7' },
        { id: 'subject-5', name: 'Cinquième', symbol: 'bars', color: '#c7c6f5' },
    );
    const ids = project.subjects.map(subject => subject.id);
    updateDay(project, project.start, { slots: [[ids[0]], [], []] });
    const before = JSON.stringify(project);
    for (const invalid of [ids.slice(0, 5), [ids[0], ids[0]], ['inconnue']]) {
        updateDay(project, project.start, { slots: [[ids[1]], invalid, []] });
        assert.equal(JSON.stringify(project), before);
    }
    updateDay(project, '2026-12-31', blankDay());
    assert.equal(JSON.stringify(project), before);
    updateDay(project, project.start, blankDay());
    assert.equal(project.days[project.start], undefined);
});

test('les nouveaux tableaux ont trois matières indépendantes : Révision, Exercices et Autres', () => {
    const a = makeProject({ title: 'A', start: '2027-01-01', end: '2027-01-01' });
    const b = makeProject({ title: 'B', start: a.start, end: a.end });
    assert.deepEqual(a.subjects.map(subject => subject.name), ['Révision', 'Exercices', 'Autres']);
    assert.ok(a.subjects.every(subject => !b.subjects.some(other => other.id === subject.id)));
});

test('la suppression multiple préserve les autres matières et nettoie les moments masqués et hors période', () => {
    const project = makeProject({ title: 'Suppression', start: '2027-01-01', end: '2027-01-01' });
    const [a, b, keep] = project.subjects;
    project.days[project.start] = {
        segments: 1, slots: [[a.id, keep.id], [b.id], [a.id, b.id, keep.id]],
        durations: [{ [a.id]: 30, [keep.id]: 45 }, { [b.id]: 60 }, { [a.id]: 15, [b.id]: 20, [keep.id]: 10 }],
    };
    project.days['2026-12-31'] = { slots: [[a.id], [b.id], []], durations: [{ [a.id]: 30 }, { [b.id]: 60 }, {}] };
    deleteSubjects(project, [a.id, b.id]);
    assert.deepEqual(project.subjects, [keep]);
    assert.deepEqual(project.days[project.start], {
        segments: 1, slots: [[keep.id], [], [keep.id]], durations: [{ [keep.id]: 45 }, {}, { [keep.id]: 10 }],
    });
    assert.deepEqual(project.days['2026-12-31'], { slots: [[], [], []] });
    deleteSubjects(project, [keep.id]);
    assert.deepEqual(project.subjects, []);
    assert.equal(project.days[project.start].durations, undefined);
});

test('une sélection de suppression vide ou périmée ne produit pas de suppression partielle', () => {
    const project = makeProject({ title: 'Validation', start: '2027-01-01', end: '2027-01-01' });
    const before = JSON.stringify(project);
    deleteSubjects(project, []);
    deleteSubjects(project, [project.subjects[0].id, 'inconnue']);
    assert.equal(JSON.stringify(project), before);
});
