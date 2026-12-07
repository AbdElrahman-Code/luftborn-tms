import type { TeamMember } from './team-members';

/** The team as a whole: what its people have, added up. */
export interface TeamSummary {
  /** People on the team. */
  readonly members: number;
  /** People with at least one task that is not done yet. */
  readonly withOpenTasks: number;
  /** Tasks that are not done yet: To Do and In Progress. */
  readonly open: number;
  readonly inProgress: number;
  readonly done: number;
  /** Tasks that are late. They are among the open ones, so they overlap the counts above. */
  readonly overdue: number;
  /** Every task of the team. */
  readonly total: number;
  /** The share of the tasks that are done, from 0 to 1; 0 when the team has no task. */
  readonly completionRate: number;
  /** The share of the open tasks that are late, from 0 to 1; 0 when none is open. */
  readonly overdueShare: number;
}

/** `part` out of `whole`, from 0 to 1, and 0 rather than NaN when there is no whole. */
const shareOf = (part: number, whole: number): number => (whole > 0 ? part / whole : 0);

/**
 * The numbers of the team's stat row: the counts of every member added up, whoever is shown by a
 * search. A task has one assignee, so no task is counted twice.
 */
export function teamSummary(members: readonly TeamMember[]): TeamSummary {
  const sum = (count: (member: TeamMember) => number): number =>
    members.reduce((total, member) => total + count(member), 0);

  const open = sum((member) => member.open);
  const done = sum((member) => member.done);
  const overdue = sum((member) => member.overdue);
  const total = sum((member) => member.total);

  return {
    members: members.length,
    withOpenTasks: members.filter((member) => member.open > 0).length,
    open,
    inProgress: sum((member) => member.inProgress),
    done,
    overdue,
    total,
    completionRate: shareOf(done, total),
    overdueShare: shareOf(overdue, open),
  };
}
