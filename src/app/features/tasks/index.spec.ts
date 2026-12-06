import * as tasks from './index';

describe('the tasks feature barrel', () => {
  it('exports only what the rest of the app is meant to use', () => {
    expect(Object.keys(tasks).sort()).toEqual([
      'BoardPage',
      'TaskDialogService',
      'TaskEventsService',
      'TaskListPage',
      'TaskStore',
      'provideTasks',
      'provideTasksData',
    ]);
  });

  it('keeps the data port, the gateways and the building blocks private', () => {
    const exported = tasks as Record<string, unknown>;

    for (const name of ['TaskGateway', 'HttpTaskGateway', 'TaskTable', 'TaskNotifier']) {
      expect(exported[name]).toBeUndefined();
    }
  });
});
