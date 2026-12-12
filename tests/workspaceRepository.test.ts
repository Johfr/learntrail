import { test } from 'node:test';
import assert from 'node:assert/strict';
import { emptyWorkspace, LocalWorkspaceRepository } from '../src/services/workspaceRepository.ts';
import { makeProject } from '../src/utils/project.ts';
import { setWorkDuration } from '../src/utils/durations.ts';

function localStorageWith(data: unknown): Storage {
    const values = new Map([['learntrail.workspace.v1', JSON.stringify(data)]]);
    return {
        get length() { return values.size; },
        key: index => [...values.keys()][index] ?? null,
        getItem: key => values.get(key) ?? null,
        setItem: (key, value) => { values.set(key, value); },
        removeItem: key => { values.delete(key); },
        clear: () => values.clear(),
    };
}

test('la migration reprend les anciennes affectations visibles, masquées et hors période sans écrire au chargement', async () => {
    const project = makeProject({ title: 'Ancien tableau', start: '2027-01-01', end: '2027-01-02' });
    const ids = project.subjects.map(subject => subject.id);
    const legacy = {
        ...emptyWorkspace(), version: 1,
        projects: [{ ...project, days: {
            '2027-01-01': { segments: 1, slots: [ids[0], null, ids[1]] },
            '2026-12-31': { slots: [null, ids[2], null] },
        } }],
    };
    const storage = localStorageWith(legacy);
    const original = storage.getItem('learntrail.workspace.v1');
    const repository = new LocalWorkspaceRepository(storage);
    const workspace = await repository.load();
    assert.equal(workspace?.version, 2);
    assert.deepEqual(workspace?.projects[0].days['2027-01-01'], { segments: 1, slots: [[ids[0]], [], [ids[1]]] });
    assert.deepEqual(workspace?.projects[0].days['2026-12-31'].slots, [[], [ids[2]], []]);
    assert.equal(storage.getItem('learntrail.workspace.v1'), original);
    await repository.save(workspace!);
    assert.deepEqual(await repository.load(), workspace);
});

test('les sélections multiples survivent au rechargement ; une version inconnue reste protégée', async () => {
    const workspace = emptyWorkspace();
    const project = makeProject({ title: 'Nouveau tableau', start: '2027-01-01', end: '2027-01-01' });
    project.days[project.start] = { slots: [project.subjects.slice(0, 4).map(subject => subject.id), [], []] };
    setWorkDuration(project.days[project.start], 0, project.subjects[0].id, 90);
    workspace.projects.push(project);
    const repository = new LocalWorkspaceRepository(localStorageWith(workspace));
    assert.deepEqual(await repository.load(), workspace);
    const future = new LocalWorkspaceRepository(localStorageWith({ ...workspace, version: 3 }));
    await assert.rejects(() => future.load(), /incompatibles/);
});
