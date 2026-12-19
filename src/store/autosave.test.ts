// @vitest-environment jsdom
import { afterEach, describe, expect, it } from 'vitest';
import { createEmptyProject, loadProjectsStore, PROJECTS_STORAGE_KEY, saveProjectsStore } from './autosave';

afterEach(() => {
  window.localStorage.clear();
});

describe('saved project names', () => {
  it('persists user-chosen project names', () => {
    const project = createEmptyProject('rename-test');
    project.title = 'Studio refresh';
    project.titleEdited = true;

    expect(
      saveProjectsStore({
        version: 2,
        activeProjectId: project.id,
        projects: [project],
      }),
    ).toBe(true);

    expect(loadProjectsStore().store?.projects[0]).toMatchObject({
      title: 'Studio refresh',
      titleEdited: true,
    });
  });

  it('treats older saved projects as using automatic names', () => {
    const project = createEmptyProject('legacy-project');
    const { titleEdited, ...legacyProject } = project;
    expect(titleEdited).toBe(false);
    window.localStorage.setItem(
      PROJECTS_STORAGE_KEY,
      JSON.stringify({
        version: 2,
        activeProjectId: project.id,
        projects: [legacyProject],
      }),
    );

    expect(loadProjectsStore().store?.projects[0]?.titleEdited).toBe(false);
  });
});
