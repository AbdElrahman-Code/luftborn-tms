/*
 * The numbers behind the team page: what each person has on their plate. Pure functions of what
 * they are given. They read people and tasks through the smallest shapes they need, so the
 * `Assignee` and the `Task` of the tasks feature fit without this folder importing them: a domain
 * file imports only domain files.
 */

/** What a person is, as the users list gives it. */
export interface MemberSource {
  readonly id: string;
  readonly name: string;
  /** Initials for the avatar, e.g. `JD`. */
  readonly avatar: string;
}

/** What is read of a task: its state and who has it. */
export interface MemberTaskSource {
  readonly id: string;
  readonly status: 'todo' | 'in_progress' | 'done';
  readonly assignee: { readonly id: string };
}

/** One person of the team and the tasks they have. */
export interface TeamMember {
  readonly id: string;
  readonly name: string;
  /** Initials for the avatar. */
  readonly initials: string;
  /** What the cards call the person: the first name. */
  readonly handle: string;
  readonly todo: number;
  readonly inProgress: number;
  readonly done: number;
  /** Tasks that are late. They are among the open ones, so they overlap the counts above. */
  readonly overdue: number;
  /** Every task of the person. */
  readonly total: number;
  /** The tasks that are not done yet: To Do and In Progress. */
  readonly open: number;
  /** The share of the tasks that are done, from 0 to 1; 0 for someone with no task. */
  readonly progress: number;
}

/** The first word of `name`, as the task cards write it after the `@`. */
export function firstNameOf(name: string): string {
  return name.trim().split(/\s+/)[0];
}

/** Orders by the most open tasks, then by name, then by id, so equal people never swap places. */
function byWorkload(a: TeamMember, b: TeamMember): number {
  return b.open - a.open || a.name.localeCompare(b.name) || a.id.localeCompare(b.id);
}

/**
 * Everyone on the team with their counts, the busiest first.
 *
 * The team is the list of users: a person with no task is still on it, and a task of somebody who
 * is not in the list is not shown. Which tasks are overdue is not worked out here, since that
 * depends on today's date: the caller gives the ids of the late tasks.
 */
export function teamMembers(
  users: readonly MemberSource[],
  tasks: readonly MemberTaskSource[],
  overdueIds: ReadonlySet<string>,
): TeamMember[] {
  const tally = new Map(
    users.map((user) => [user.id, { todo: 0, inProgress: 0, done: 0, overdue: 0 }]),
  );

  for (const task of tasks) {
    const counts = tally.get(task.assignee.id);
    if (!counts) {
      continue;
    }
    if (task.status === 'todo') {
      counts.todo += 1;
    } else if (task.status === 'in_progress') {
      counts.inProgress += 1;
    } else if (task.status === 'done') {
      counts.done += 1;
    }
    if (overdueIds.has(task.id)) {
      counts.overdue += 1;
    }
  }

  return users
    .map((user): TeamMember => {
      const counts = tally.get(user.id) ?? { todo: 0, inProgress: 0, done: 0, overdue: 0 };
      const total = counts.todo + counts.inProgress + counts.done;
      return {
        id: user.id,
        name: user.name,
        initials: user.avatar,
        handle: firstNameOf(user.name),
        ...counts,
        total,
        open: counts.todo + counts.inProgress,
        progress: total > 0 ? counts.done / total : 0,
      };
    })
    .sort(byWorkload);
}
