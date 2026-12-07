import type { Assignee } from '@features/tasks';
import { JOHN, makeTask, makeTasks, MIKE, SARAH, USERS } from '@testing/task-fixtures';
import { firstNameOf, teamMembers } from './team-members';

const NONE: ReadonlySet<string> = new Set();

const byId = (members: ReturnType<typeof teamMembers>, id: string) =>
  members.find((member) => member.id === id);

describe('teamMembers', () => {
  describe('the counts of a member', () => {
    it('counts the tasks of each person in each workflow state', () => {
      const members = teamMembers(USERS, makeTasks(), NONE);

      expect(byId(members, JOHN.id)).toMatchObject({ todo: 1, inProgress: 1, done: 0 });
      expect(byId(members, SARAH.id)).toMatchObject({ todo: 1, inProgress: 0, done: 1 });
      expect(byId(members, MIKE.id)).toMatchObject({ todo: 0, inProgress: 1, done: 1 });
    });

    it('adds up a total, and the tasks still open', () => {
      const members = teamMembers(USERS, makeTasks(), NONE);

      expect(byId(members, JOHN.id)).toMatchObject({ total: 2, open: 2 });
      expect(byId(members, SARAH.id)).toMatchObject({ total: 2, open: 1 });
    });

    it('counts the overdue tasks of a person from the ids it is given', () => {
      const members = teamMembers(USERS, makeTasks(), new Set(['task-1', 'task-3', 'task-4']));

      expect(byId(members, JOHN.id)?.overdue).toBe(2);
      expect(byId(members, MIKE.id)?.overdue).toBe(1);
      expect(byId(members, SARAH.id)?.overdue).toBe(0);
    });

    it('does not count an overdue id that belongs to nobody on the team', () => {
      const members = teamMembers(USERS, makeTasks(), new Set(['task-999']));

      expect(members.map((member) => member.overdue)).toEqual([0, 0, 0]);
    });

    it('gives the share of the tasks that are done', () => {
      const members = teamMembers(USERS, makeTasks(), NONE);

      expect(byId(members, JOHN.id)?.progress).toBe(0);
      expect(byId(members, SARAH.id)?.progress).toBe(0.5);
    });

    it('is complete when every task of the person is done', () => {
      const tasks = [
        makeTask({ id: 'task-1', status: 'done', assignee: JOHN }),
        makeTask({ id: 'task-2', status: 'done', assignee: JOHN }),
      ];

      expect(teamMembers([JOHN], tasks, NONE)[0].progress).toBe(1);
    });
  });

  describe('a person without tasks', () => {
    it('is on the team with every count at zero, and no progress instead of NaN', () => {
      const [member] = teamMembers([JOHN], [], NONE);

      expect(member).toMatchObject({
        id: JOHN.id,
        todo: 0,
        inProgress: 0,
        done: 0,
        overdue: 0,
        total: 0,
        open: 0,
        progress: 0,
      });
    });
  });

  describe('who is on the team', () => {
    it('is the users, whoever has tasks', () => {
      const members = teamMembers([JOHN, SARAH], [makeTask({ assignee: MIKE })], NONE);

      expect(members.map((member) => member.id).sort()).toEqual([JOHN.id, SARAH.id]);
    });

    it('is nobody when there are no users', () => {
      expect(teamMembers([], makeTasks(), NONE)).toEqual([]);
    });

    it('names each person as the user does, with the initials for the avatar', () => {
      const [member] = teamMembers([SARAH], [], NONE);

      expect(member).toMatchObject({ id: SARAH.id, name: SARAH.name, initials: SARAH.avatar });
    });

    it('calls a person by their first name, as the task cards do', () => {
      expect(teamMembers([SARAH], [], NONE)[0].handle).toBe('Sarah');
    });
  });

  describe('the order', () => {
    it('puts the person with the most open tasks first', () => {
      const tasks = [
        makeTask({ id: 'task-1', status: 'todo', assignee: SARAH }),
        makeTask({ id: 'task-2', status: 'in_progress', assignee: SARAH }),
        makeTask({ id: 'task-3', status: 'todo', assignee: MIKE }),
        makeTask({ id: 'task-4', status: 'todo', assignee: JOHN }),
        makeTask({ id: 'task-5', status: 'in_progress', assignee: JOHN }),
        makeTask({ id: 'task-6', status: 'todo', assignee: JOHN }),
      ];

      const members = teamMembers([MIKE, SARAH, JOHN], tasks, NONE);

      expect(members.map((member) => [member.name, member.open])).toEqual([
        ['John Doe', 3],
        ['Sarah Smith', 2],
        ['Mike Johnson', 1],
      ]);
    });

    it('does not count a done task as work to do', () => {
      const tasks = [
        makeTask({ id: 'task-1', status: 'done', assignee: SARAH }),
        makeTask({ id: 'task-2', status: 'done', assignee: SARAH }),
        makeTask({ id: 'task-3', status: 'todo', assignee: MIKE }),
      ];

      const members = teamMembers([SARAH, MIKE], tasks, NONE);

      expect(members.map((member) => member.id)).toEqual([MIKE.id, SARAH.id]);
    });

    it('sorts people with as many open tasks by name', () => {
      const members = teamMembers([SARAH, MIKE, JOHN], [], NONE);

      expect(members.map((member) => member.name)).toEqual([
        'John Doe',
        'Mike Johnson',
        'Sarah Smith',
      ]);
    });

    it('keeps two people of the same name in a fixed order, by id', () => {
      const twin: Assignee = { ...JOHN, id: 'user-000' };

      expect(teamMembers([JOHN, twin], [], NONE).map((member) => member.id)).toEqual([
        'user-000',
        'user-001',
      ]);
    });

    it('does not change the users it was given', () => {
      const users = [SARAH, MIKE, JOHN];

      teamMembers(users, makeTasks(), NONE);

      expect(users).toEqual([SARAH, MIKE, JOHN]);
    });
  });
});

describe('firstNameOf', () => {
  it('is the first word of the name', () => {
    expect(firstNameOf('Sarah Smith')).toBe('Sarah');
  });

  it('is the whole name when it is one word', () => {
    expect(firstNameOf('Madonna')).toBe('Madonna');
  });

  it('ignores the spaces around the name and between its words', () => {
    expect(firstNameOf('  Mike   Johnson ')).toBe('Mike');
  });

  it('is empty for a name that is empty', () => {
    expect(firstNameOf('')).toBe('');
  });
});
