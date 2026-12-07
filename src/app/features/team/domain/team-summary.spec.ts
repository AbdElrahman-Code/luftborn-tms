import { JOHN, makeTask, makeTasks, MIKE, SARAH, USERS } from '@testing/task-fixtures';
import { teamMembers } from './team-members';
import { teamSummary } from './team-summary';

const NONE: ReadonlySet<string> = new Set();

/** The members of the fixtures: John has 2 open tasks, Sarah and Mike one each, and two are done. */
const fixtureMembers = (overdue: ReadonlySet<string> = NONE) =>
  teamMembers(USERS, makeTasks(), overdue);

describe('teamSummary', () => {
  describe('the counts', () => {
    it('adds up the people and the tasks of the whole team', () => {
      expect(teamSummary(fixtureMembers())).toMatchObject({
        members: 3,
        open: 4,
        inProgress: 2,
        done: 2,
        total: 6,
      });
    });

    it('counts the people who have something open, not the tasks', () => {
      expect(teamSummary(fixtureMembers()).withOpenTasks).toBe(3);
    });

    it('does not count a person whose tasks are all done', () => {
      const tasks = [
        makeTask({ id: 'task-1', status: 'done', assignee: JOHN }),
        makeTask({ id: 'task-2', status: 'todo', assignee: SARAH }),
      ];

      const summary = teamSummary(teamMembers([JOHN, SARAH, MIKE], tasks, NONE));

      expect(summary.members).toBe(3);
      expect(summary.withOpenTasks).toBe(1);
    });

    it('adds up the overdue tasks of everybody', () => {
      const summary = teamSummary(fixtureMembers(new Set(['task-1', 'task-3', 'task-4'])));

      expect(summary.overdue).toBe(3);
    });

    it('leaves out the tasks of somebody who is not on the team, as the members do', () => {
      const tasks = [...makeTasks(), makeTask({ id: 'task-7', assignee: { ...JOHN, id: 'gone' } })];

      expect(teamSummary(teamMembers(USERS, tasks, NONE)).total).toBe(6);
    });
  });

  describe('the shares', () => {
    it('gives the share of the tasks that are done', () => {
      expect(teamSummary(fixtureMembers()).completionRate).toBeCloseTo(2 / 6);
    });

    it('is complete when every task is done', () => {
      const tasks = [
        makeTask({ id: 'task-1', status: 'done', assignee: JOHN }),
        makeTask({ id: 'task-2', status: 'done', assignee: SARAH }),
      ];

      expect(teamSummary(teamMembers(USERS, tasks, NONE)).completionRate).toBe(1);
    });

    it('gives the share of the open tasks that are late', () => {
      const summary = teamSummary(fixtureMembers(new Set(['task-1'])));

      expect(summary.overdueShare).toBe(1 / 4);
    });
  });

  describe('a team with nothing to count', () => {
    it('is all zeros for nobody, with no NaN in the shares', () => {
      expect(teamSummary([])).toEqual({
        members: 0,
        withOpenTasks: 0,
        open: 0,
        inProgress: 0,
        done: 0,
        overdue: 0,
        total: 0,
        completionRate: 0,
        overdueShare: 0,
      });
    });

    it('has people but no task: no share of nothing', () => {
      const summary = teamSummary(teamMembers(USERS, [], NONE));

      expect(summary).toMatchObject({ members: 3, total: 0, completionRate: 0, overdueShare: 0 });
    });

    it('has no late share when nothing is open', () => {
      const tasks = [makeTask({ id: 'task-1', status: 'done', assignee: JOHN })];

      expect(teamSummary(teamMembers(USERS, tasks, NONE)).overdueShare).toBe(0);
    });
  });

  it('does not change the members it was given', () => {
    const members = Object.freeze(fixtureMembers().map((member) => Object.freeze(member)));

    expect(() => teamSummary(members)).not.toThrow();
  });
});
