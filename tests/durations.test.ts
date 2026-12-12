import { test } from 'node:test';
import assert from 'node:assert/strict';
import { blankDay, deleteSubject, makeProject, progress, updateDay } from '../src/utils/project.ts';
import { formatWorkDuration, pruneDayDurations, setWorkDuration, workedTimeBySubject } from '../src/utils/durations.ts';

test('1h30 puis 45 minutes donnent un cumul de 2h15min sans changer la progression', () => {
    const project = makeProject({ title: 'Temps travaillé', start: '2027-01-01', end: '2027-01-02' });
    const maths = project.subjects[0].id;
    for (const date of [project.start, project.end]) project.days[date] = { slots: [[maths], [], []] };
    const initialProgress = progress(project);
    setWorkDuration(project.days[project.start], 0, maths, 90);
    setWorkDuration(project.days[project.end], 0, maths, 45);
    assert.deepEqual(workedTimeBySubject(project), [{ subject: project.subjects[0], minutes: 135 }]);
    assert.equal(formatWorkDuration(135), '2h15min');
    assert.equal(formatWorkDuration(45), '45min');
    assert.equal(formatWorkDuration(60), '1h');
    assert.equal(formatWorkDuration(1505), '25h05min');
    assert.deepEqual(progress(project), initialProgress);
});

test('une durée est propre à un moment ; effacer ou désélectionner nettoie seulement les valeurs concernées', () => {
    const day = { ...blankDay(), slots: [['maths'], ['maths'], []] as [string[], string[], string[]] };
    setWorkDuration(day, 0, 'maths', 90);
    setWorkDuration(day, 1, 'maths', 45);
    setWorkDuration(day, 0, 'maths', undefined);
    assert.deepEqual(day.durations, [{}, { maths: 45 }, {}]);
    day.slots[1] = [];
    pruneDayDurations(day);
    assert.equal(day.durations, undefined);
    assert.deepEqual(day.slots, [['maths'], [], []]);
    setWorkDuration(day, 0, 'maths', 30);
    setWorkDuration(day, 0, 'maths', 0);
    assert.equal(day.durations, undefined);
});

test('les durées invalides ou associées à une matière non sélectionnée sont rejetées sans enregistrement partiel', () => {
    const project = makeProject({ title: 'Validation', start: '2027-01-01', end: '2027-01-01' });
    const maths = project.subjects[0].id;
    const day = { ...blankDay(), slots: [[maths], [], []] as [string[], string[], string[]] };
    updateDay(project, project.start, day);
    const before = JSON.stringify(project);
    for (const value of [-1, 0, 1.5, 1440, NaN, Infinity]) {
        updateDay(project, project.start, { ...day, segments: 3, durations: [{ [maths]: value }, {}, {}] });
        assert.equal(JSON.stringify(project), before);
    }
    updateDay(project, project.start, { ...day, durations: [{ inconnue: 30 }, {}, {}] });
    assert.equal(JSON.stringify(project), before);
    setWorkDuration(day, 1, maths, 60);
    setWorkDuration(day, 0, maths, -5);
    assert.equal(day.durations, undefined);
});

test('le temps travaillé reste lié aux identifiants, inclut les moments masqués et suit la période du tableau', () => {
    const project = makeProject({ title: 'Période', start: '2027-01-01', end: '2027-01-02' });
    const subject = project.subjects[0];
    project.days[project.start] = { segments: 1, slots: [[subject.id], [], [subject.id]] };
    setWorkDuration(project.days[project.start], 0, subject.id, 90);
    setWorkDuration(project.days[project.start], 2, subject.id, 45);
    project.days['2026-12-31'] = { slots: [[subject.id], [], []], durations: [{ [subject.id]: 600 }, {}, {}] };
    subject.name = 'Maths renommées';
    project.subjects.reverse();
    assert.deepEqual(workedTimeBySubject(project), [{ subject, minutes: 135 }]);
    deleteSubject(project, subject.id);
    assert.deepEqual(workedTimeBySubject(project), []);
    assert.equal(project.days[project.start].durations, undefined);
    assert.equal(project.days['2026-12-31'].durations, undefined);
});
