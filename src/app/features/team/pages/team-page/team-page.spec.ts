import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';

import en from '../../../../../../public/i18n/en.json';
import ar from '../../../../../../public/i18n/ar.json';
import teamAr from '../../../../../../public/i18n/team/ar.json';
import teamEn from '../../../../../../public/i18n/team/en.json';
import { AppError } from '@core/http/app-error';
import { SearchStore } from '@core/state/search.store';
import { TaskStore } from '@features/tasks';
import type { Task } from '@features/tasks';
import {
  FakeTaskGateway,
  injectFakeTaskGateway,
  provideFakeTaskGateway,
} from '@testing/fake-task-gateway';
import { provideNoMaterialAnimations } from '@testing/material-animations';
import { ICONS } from '@shared/ui/icon/icons';
import { JOHN, makeTask, makeTasks, MIKE, SARAH, USERS } from '@testing/task-fixtures';
import { provideTestTransloco, switchTestLanguage } from '@testing/transloco';
import { TeamPage } from './team-page';

/** Due so far ahead that the task is never overdue, so the overdue counts do not depend on today. */
const NEVER_DUE = '2099-01-01';
const LONG_OVERDUE = '2020-01-01';

/**
 * The six tasks of the fixtures, none overdue but `task-2`, which is Sarah's. John has a task to
 * do and one in progress, Sarah one to do (late) and one done, Mike one in progress and one done.
 * So John has the most open tasks, then Mike and Sarah, who have one each and go by name.
 */
function tasks(): Task[] {
  return makeTasks().map((task) => ({
    ...task,
    dueDate: task.id === 'task-2' ? LONG_OVERDUE : NEVER_DUE,
  }));
}

const networkError = new AppError({
  kind: 'network',
  status: 0,
  message: 'offline',
  url: 'api/tasks',
});

describe('TeamPage', () => {
  let fixture: ComponentFixture<TeamPage>;
  let gateway: FakeTaskGateway;
  let host: HTMLElement;
  let store: TaskStore;
  let search: SearchStore;
  let router: Router;

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({
      providers: [
        // The tasks route needs no page here: the test looks at where the router went.
        provideRouter([{ path: 'tasks', children: [] }]),
        provideFakeTaskGateway(),
        provideTestTransloco(),
        provideNoMaterialAnimations(),
      ],
    });
    gateway = injectFakeTaskGateway();
    gateway.tasks.succeed(tasks());
    gateway.users.succeed(USERS);
    store = TestBed.inject(TaskStore);
    search = TestBed.inject(SearchStore);
    router = TestBed.inject(Router);
  });

  async function render(): Promise<void> {
    fixture = TestBed.createComponent(TeamPage);
    host = fixture.nativeElement;
    await fixture.whenStable();
  }

  const text = (element: Element | null | undefined): string =>
    element?.textContent?.replace(/\s+/g, ' ').trim() ?? '';

  /** What each card of the grid says, in the order of the grid. */
  const cards = (): { name: string; counts: string[] }[] =>
    Array.from(host.querySelectorAll('app-member-card'), (card) => ({
      name: text(card.querySelector('.title-button')),
      counts: Array.from(card.querySelectorAll('.count .text'), text),
    }));

  const names = (): string[] => cards().map((card) => card.name);

  /** What each card of the stat row says, in the order of the row. */
  const stats = (): {
    kind: string | null;
    icon: string | null | undefined;
    label: string;
    value: string;
    change: string;
    tone: string | null | undefined;
  }[] =>
    Array.from(host.querySelectorAll('app-stat-card'), (card) => ({
      kind: card.getAttribute('data-kind'),
      icon: card.querySelector('.glyph')?.getAttribute('data-icon'),
      label: text(card.querySelector('.label > span')),
      value: text(card.querySelector('.value')),
      change: text(card.querySelector('.change')),
      tone: card.querySelector('.change')?.getAttribute('data-tone'),
    }));

  const status = (): string => text(host.querySelector('[role="status"].summary'));

  async function searchFor(query: string): Promise<void> {
    search.set(query);
    await fixture.whenStable();
  }

  describe('the page', () => {
    it('has a heading for screen readers only, like the dashboard', async () => {
      await render();

      const heading = host.querySelector('h1');
      expect(text(heading)).toBe(en.nav.team);
      expect(heading?.classList.contains('tms-visually-hidden')).toBe(true);
    });

    it('puts the members in a panel like the board columns, with how many there are', async () => {
      await render();

      const panel = host.querySelector('app-panel');
      expect(text(panel?.querySelector('h2'))).toBe('Team members');
      expect(text(panel?.querySelector('.header .count'))).toBe('3');
    });

    it('puts the icon of the Team item of the navigation before the title of the panel', async () => {
      await render();

      const icon = host.querySelector('app-panel .header app-icon');
      expect(icon?.textContent).toBe(ICONS.team);
      expect(icon?.getAttribute('data-icon')).toBe('team');
      expect(icon?.getAttribute('aria-hidden')).toBe('true');
      expect(host.querySelector('app-panel h2 app-icon')).toBeNull();
    });
  });

  describe('the stat row', () => {
    it('has a card for the people, the open tasks, the done ones and the late ones, from the team', async () => {
      await render();

      expect(stats().map(({ kind, icon, label, value }) => [kind, icon, label, value])).toEqual([
        ['in-progress', 'team', 'Team members', '3'],
        ['total', 'dashboard', 'Open tasks', '4'],
        ['completed', 'done', 'Completed', '2'],
        ['overdue', 'warning', 'Overdue', '1'],
      ]);
    });

    it('draws the icons of the registry, which are the ones of the dashboard cards', async () => {
      await render();

      const glyphs = Array.from(host.querySelectorAll('app-stat-card .glyph'), text);
      expect(glyphs).toEqual([ICONS.team, ICONS.dashboard, ICONS.done, ICONS.warning]);
      expect(
        Array.from(host.querySelectorAll('app-stat-card .glyph'), (glyph) =>
          glyph.getAttribute('aria-hidden'),
        ),
      ).toEqual(['true', 'true', 'true', 'true']);
    });

    it('says under each number what it means next to the others', async () => {
      await render();

      expect(stats().map((card) => card.change)).toEqual([
        '3 have open tasks',
        '2 in progress',
        '33% of all tasks',
        '25% of open tasks',
      ]);
    });

    it('colours good news green and bad news red, and nothing else', async () => {
      await render();

      expect(stats().map((card) => card.tone)).toEqual([
        'neutral',
        'neutral',
        'positive',
        'negative',
      ]);
    });

    it('has nothing to flag when nothing is done or overdue', async () => {
      gateway.tasks.succeed([
        makeTask({ id: 'task-1', status: 'todo', assignee: JOHN, dueDate: NEVER_DUE }),
      ]);

      await render();

      expect(stats().map((card) => card.tone)).toEqual([
        'neutral',
        'neutral',
        'neutral',
        'neutral',
      ]);
    });

    it('says "has" for one person with open tasks and "have" for more', async () => {
      gateway.tasks.succeed([
        makeTask({ id: 'task-1', status: 'todo', assignee: JOHN, dueDate: NEVER_DUE }),
      ]);

      await render();

      expect(stats().map((card) => card.change)).toEqual([
        '1 has open tasks',
        '0 in progress',
        '0% of all tasks',
        '0% of open tasks',
      ]);
    });

    it('is a labelled region', async () => {
      await render();

      expect(host.querySelector('.stats')?.getAttribute('aria-label')).toBe(teamEn.summary.label);
    });

    it('counts the whole team, not the people that a search leaves', async () => {
      await render();

      await searchFor('sarah');

      expect(names()).toEqual(['Sarah Smith']);
      expect(stats().map((card) => card.value)).toEqual(['3', '4', '2', '1']);
    });

    it('follows the tasks as they change', async () => {
      await render();

      gateway.tasks.succeed([
        ...tasks(),
        makeTask({ id: 'task-7', status: 'todo', assignee: SARAH, dueDate: NEVER_DUE }),
      ]);
      await fixture.whenStable();

      expect(stats().map((card) => card.value)).toEqual(['3', '5', '2', '1']);
    });

    it('is above the panel', async () => {
      await render();

      const row = host.querySelector('.stats');
      const panel = host.querySelector('app-panel');
      expect(row?.compareDocumentPosition(panel as Node)).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
    });
  });

  describe('the cards', () => {
    it('are one for each person, the person with the most open tasks first', async () => {
      await render();

      expect(names()).toEqual(['John Doe', 'Mike Johnson', 'Sarah Smith']);
    });

    it('count the tasks of each person', async () => {
      await render();

      expect(cards()).toEqual([
        { name: 'John Doe', counts: ['1 To Do', '1 In Progress', '0 Done', '0 Overdue'] },
        { name: 'Mike Johnson', counts: ['0 To Do', '1 In Progress', '1 Done', '0 Overdue'] },
        { name: 'Sarah Smith', counts: ['1 To Do', '0 In Progress', '1 Done', '1 Overdue'] },
      ]);
    });

    it('show the tasks that are done out of all of them', async () => {
      await render();

      const [, mike] = Array.from(host.querySelectorAll('app-member-card'));
      expect(Array.from(mike.querySelectorAll('.progress-text span'), text)).toEqual([
        '1 of 2 done',
        '50%',
      ]);
    });

    it('include a person who has no tasks', async () => {
      gateway.users.succeed([
        ...USERS,
        { ...SARAH, id: 'user-009', name: 'Zoe Idle', avatar: 'ZI' },
      ]);
      await render();

      expect(names()).toEqual(['John Doe', 'Mike Johnson', 'Sarah Smith', 'Zoe Idle']);
      expect(cards()[3].counts).toEqual(['0 To Do', '0 In Progress', '0 Done', '0 Overdue']);
    });

    it('count every task, whatever the board is filtered by', async () => {
      store.setStatus('done');
      store.setPriority('low');
      await render();

      expect(cards()[0].counts[0]).toBe('1 To Do');
    });

    it('follow the tasks as they change', async () => {
      await render();

      gateway.tasks.succeed([
        ...tasks(),
        makeTask({ id: 'task-7', status: 'todo', assignee: SARAH, dueDate: NEVER_DUE }),
      ]);
      await fixture.whenStable();

      expect(cards()[0]).toEqual({
        name: 'John Doe',
        counts: ['1 To Do', '1 In Progress', '0 Done', '0 Overdue'],
      });
      expect(names()).toEqual(['John Doe', 'Sarah Smith', 'Mike Johnson']);
      expect(cards()[1].counts[0]).toBe('2 To Do');
    });
  });

  describe('searching for a person', () => {
    it('keeps the people whose name has what is typed in the header', async () => {
      await render();

      await searchFor('sarah');

      expect(names()).toEqual(['Sarah Smith']);
    });

    it('matches part of a name, whatever its case, and keeps the order', async () => {
      await render();

      await searchFor('JOH');

      expect(names()).toEqual(['John Doe', 'Mike Johnson']);
    });

    it('counts the people that are left, in the badge and for a screen reader', async () => {
      await render();

      await searchFor('joh');

      expect(text(host.querySelector('app-panel .header .count'))).toBe('2');
      expect(status()).toBe('2 team members');
    });

    it('says "member" and not "members" for one', async () => {
      await render();

      await searchFor('mike');

      expect(status()).toBe('1 team member');
    });

    it('says how many people there are before anything is typed', async () => {
      await render();

      expect(status()).toBe('3 team members');
    });

    it('shows everybody again when the search is cleared', async () => {
      await render();
      await searchFor('sarah');

      await searchFor('');

      expect(names()).toHaveLength(3);
    });
  });

  describe('when nobody matches the search', () => {
    beforeEach(async () => {
      await render();
      await searchFor('zzz');
    });

    it('says so, with what was searched for, in a message that is announced', () => {
      const empty = host.querySelector('app-empty-state');

      expect(text(empty?.querySelector('.heading'))).toBe('No team member matches “zzz”');
      expect(text(empty?.querySelector('.hint'))).toBe('Check the spelling or try another name.');
      expect(empty?.getAttribute('role')).toBe('status');
    });

    it('shows no card and no panel', () => {
      expect(host.querySelector('app-member-card')).toBeNull();
      expect(host.querySelector('app-panel')).toBeNull();
    });

    it('keeps the stat row, which counts the whole team and not the search', () => {
      expect(stats().map((card) => card.value)).toEqual(['3', '4', '2', '1']);
    });

    it('offers to clear the search, which brings the people back', async () => {
      const clear = host.querySelector<HTMLButtonElement>('app-empty-state button');
      expect(text(clear)).toBe('Clear search');

      clear?.click();
      await fixture.whenStable();

      expect(search.query()).toBe('');
      expect(names()).toHaveLength(3);
    });
  });

  describe('showing the tasks of a person', () => {
    const click = async (name: string): Promise<void> => {
      const card = Array.from(host.querySelectorAll('app-member-card')).find(
        (candidate) => text(candidate.querySelector('.title-button')) === name,
      );
      card?.querySelector<HTMLButtonElement>('.title-button')?.click();
      await fixture.whenStable();
    };

    it('goes to the tasks, filtered by that person', async () => {
      await render();

      await click('Mike Johnson');

      expect(router.url).toBe('/tasks');
      expect(store.assigneeId()).toBe(MIKE.id);
    });

    it('shows all of their tasks: the other filters and the search are cleared', async () => {
      store.setStatus('done');
      store.setPriority('low');
      await render();
      await searchFor('joh');

      await click('Mike Johnson');

      expect(store.assigneeId()).toBe(MIKE.id);
      expect(store.status()).toBe('all');
      expect(store.priority()).toBeNull();
      expect(store.query()).toBe('');
      expect(search.query()).toBe('');
    });
  });

  describe('while the team loads', () => {
    beforeEach(async () => {
      gateway.tasks.startLoading();
      await render();
    });

    it('shows a skeleton card where each card will be', () => {
      expect(host.querySelectorAll('app-member-card-skeleton')).toHaveLength(6);
      expect(host.querySelector('app-member-card')).toBeNull();
    });

    it('marks the grid busy, and shows the panel without a count that is not there yet', () => {
      expect(host.querySelector('.members')?.getAttribute('aria-busy')).toBe('true');
      expect(text(host.querySelector('app-panel h2'))).toBe('Team members');
      expect(host.querySelector('app-panel .header .count')).toBeNull();
    });

    it('shows neither an empty state nor an error', () => {
      expect(host.querySelector('app-empty-state')).toBeNull();
      expect(host.querySelector('app-error-banner')).toBeNull();
    });

    it('shows the four stat cards busy, with a skeleton where each number will be', () => {
      expect(host.querySelectorAll('app-stat-card[aria-busy="true"]')).toHaveLength(4);
      expect(host.querySelectorAll('app-stat-card .value app-skeleton')).toHaveLength(4);
    });

    it('says nothing under the numbers yet, as a line of zeros would claim that nobody has anything open', () => {
      expect(stats().map((card) => card.change)).toEqual(['', '', '', '']);
    });

    it('keeps the line under each number, as a space that does not break, so the cards do not grow when the numbers arrive', () => {
      const lines = Array.from(
        host.querySelectorAll('app-stat-card .change'),
        (line) => line.textContent,
      );

      expect(lines).toEqual(['\u00A0', '\u00A0', '\u00A0', '\u00A0']);
    });

    it('shows the cards once the tasks arrive', async () => {
      gateway.tasks.succeed(tasks());
      await fixture.whenStable();

      expect(host.querySelector('app-member-card-skeleton')).toBeNull();
      expect(names()).toHaveLength(3);
      expect(host.querySelector('.members')?.getAttribute('aria-busy')).toBeNull();
      expect(host.querySelector('app-stat-card[aria-busy]')).toBeNull();
      expect(stats().map((card) => card.value)).toEqual(['3', '4', '2', '1']);
      expect(stats().map((card) => card.change)).toEqual([
        '3 have open tasks',
        '2 in progress',
        '33% of all tasks',
        '25% of open tasks',
      ]);
    });
  });

  describe('while the people are still on their way after the tasks have arrived', () => {
    // The tasks and the users are two requests, and the users can be the slower one. Then the page
    // has every task and nobody to count them for, which is not the same as nobody on the team.
    beforeEach(async () => {
      gateway.tasks.startLoading();
      gateway.users.startLoading();
      await render();

      gateway.tasks.succeed(tasks());
      await fixture.whenStable();
    });

    it('keeps the skeleton cards, and does not say that there is nobody on the team', () => {
      expect(host.querySelectorAll('app-member-card-skeleton')).toHaveLength(6);
      expect(host.querySelector('app-member-card')).toBeNull();
      expect(host.querySelector('app-empty-state')).toBeNull();
      expect(host.querySelector('app-error-banner')).toBeNull();
    });

    it('still marks the grid busy, and shows no count that is not there yet', () => {
      expect(host.querySelector('.members')?.getAttribute('aria-busy')).toBe('true');
      expect(host.querySelector('app-panel .header .count')).toBeNull();
    });

    it('keeps the stat cards busy, since the people are not known yet', () => {
      expect(host.querySelectorAll('app-stat-card[aria-busy="true"]')).toHaveLength(4);
      expect(stats().map((card) => card.change)).toEqual(['', '', '', '']);
    });

    it('shows the cards, with what each person has, once the people arrive', async () => {
      gateway.users.succeed(USERS);
      await fixture.whenStable();

      expect(host.querySelector('app-member-card-skeleton')).toBeNull();
      expect(names()).toEqual(['John Doe', 'Mike Johnson', 'Sarah Smith']);
      expect(host.querySelector('.members')?.getAttribute('aria-busy')).toBeNull();
    });

    it('says that nobody is on the team only once the people have arrived and there are none', async () => {
      gateway.users.succeed([]);
      await fixture.whenStable();

      expect(host.querySelector('app-member-card-skeleton')).toBeNull();
      expect(text(host.querySelector('app-empty-state .heading'))).toBe('No team members yet');
    });
  });

  describe('when the tasks cannot be loaded', () => {
    beforeEach(async () => {
      gateway.tasks.fail(networkError);
      await render();
    });

    it('says so, with the reason, in an alert', () => {
      const banner = host.querySelector('app-error-banner');

      expect(banner?.getAttribute('role')).toBe('alert');
      expect(text(banner?.querySelector('.message'))).toBe(
        'We could not load the team. The server could not be reached. Check your connection.',
      );
    });

    it('gives a plain reason for a failure that is not an HTTP error', async () => {
      gateway.tasks.fail(new Error('boom'));
      await fixture.whenStable();

      expect(text(host.querySelector('app-error-banner .message'))).toBe(
        'We could not load the team. Something went wrong.',
      );
    });

    it('shows neither the cards nor the panel, and no stat row of numbers that are not known', () => {
      expect(host.querySelector('app-member-card')).toBeNull();
      expect(host.querySelector('app-panel')).toBeNull();
      expect(host.querySelector('app-stat-card')).toBeNull();
    });

    it('tries again when asked', async () => {
      host.querySelector<HTMLButtonElement>('app-error-banner button')?.click();
      await fixture.whenStable();

      expect(gateway.tasks.reloads).toBe(1);
      expect(gateway.users.reloads).toBe(1);
    });

    it('still has its heading', () => {
      expect(text(host.querySelector('h1'))).toBe(en.nav.team);
    });

    it('shows the cards when a new try works', async () => {
      gateway.tasks.succeed(tasks());
      await fixture.whenStable();

      expect(host.querySelector('app-error-banner')).toBeNull();
      expect(names()).toHaveLength(3);
    });
  });

  describe('with nobody on the team', () => {
    beforeEach(async () => {
      gateway.users.succeed([]);
      await render();
    });

    it('says so, and what to expect', () => {
      const empty = host.querySelector('app-empty-state');

      expect(text(empty?.querySelector('.heading'))).toBe('No team members yet');
      expect(text(empty?.querySelector('.hint'))).toBe(
        'People show up here as soon as they are added.',
      );
    });

    it('does not announce it, since nothing the user did led to it', () => {
      expect(host.querySelector('app-empty-state')?.getAttribute('role')).toBeNull();
    });

    it('shows no card, no panel and no stat row', () => {
      expect(host.querySelector('app-member-card')).toBeNull();
      expect(host.querySelector('app-panel')).toBeNull();
      expect(host.querySelector('app-stat-card')).toBeNull();
    });
  });

  describe('in Arabic', () => {
    beforeEach(async () => {
      await switchTestLanguage('ar');
    });

    const digits = (value: number): string => new Intl.NumberFormat('ar').format(value);

    it('has its heading and the title of its panel in Arabic', async () => {
      await render();

      expect(text(host.querySelector('h1'))).toBe(ar.nav.team);
      expect(text(host.querySelector('app-panel h2'))).toBe('أعضاء الفريق');
    });

    it('writes the count of the panel in the digits of the language', async () => {
      await render();

      expect(text(host.querySelector('app-panel .header .count'))).toBe(digits(3));
    });

    it('counts the people with the plural form of the number', async () => {
      await render();
      expect(status()).toBe(`${digits(3)} أعضاء في الفريق`);

      await searchFor('joh');
      expect(status()).toBe('عضوان في الفريق');

      await searchFor('mike');
      expect(status()).toBe('عضو واحد في الفريق');
    });

    it('names the cards of the stat row in Arabic, with the digits and the plural form of the language', async () => {
      await render();

      const percent = new Intl.NumberFormat('ar', { style: 'percent', maximumFractionDigits: 0 });
      expect(stats().map((card) => card.label)).toEqual([
        teamAr.summary.members,
        teamAr.summary.open,
        teamAr.summary.completed,
        teamAr.summary.overdue,
      ]);
      expect(stats().map((card) => card.value)).toEqual([3, 4, 2, 1].map(digits));
      // Three people is "few" in Arabic.
      expect(stats().map((card) => card.change)).toEqual([
        teamAr.summary.withOpen.few.replace('{{count}}', digits(3)),
        teamAr.summary.inProgress.replace('{{count}}', digits(2)),
        teamAr.summary.completionRate.replace('{{rate}}', percent.format(2 / 6)),
        teamAr.summary.overdueShare.replace('{{share}}', percent.format(1 / 4)),
      ]);
      expect(host.querySelector('.stats')?.getAttribute('aria-label')).toBe(teamAr.summary.label);
    });

    it('says "one" and "two" people with open tasks in their own forms', async () => {
      gateway.tasks.succeed([
        makeTask({ id: 'task-1', status: 'todo', assignee: JOHN, dueDate: NEVER_DUE }),
      ]);
      await render();
      expect(stats()[0].change).toBe(teamAr.summary.withOpen.one);

      gateway.tasks.succeed([
        makeTask({ id: 'task-1', status: 'todo', assignee: JOHN, dueDate: NEVER_DUE }),
        makeTask({ id: 'task-2', status: 'todo', assignee: SARAH, dueDate: NEVER_DUE }),
      ]);
      await fixture.whenStable();
      expect(stats()[0].change).toBe(teamAr.summary.withOpen.two);
    });

    it('names the counts of a person in Arabic', async () => {
      await render();

      expect(cards()[0].counts).toEqual([
        `${digits(1)} قيد الانتظار`,
        `${digits(1)} قيد التنفيذ`,
        `${digits(0)} مكتملة`,
        `${digits(0)} متأخرة`,
      ]);
    });

    it('says in Arabic that nobody matches the search', async () => {
      await render();

      await searchFor('zzz');

      expect(text(host.querySelector('app-empty-state .heading'))).toBe('لا يوجد عضو يطابق «zzz»');
      expect(text(host.querySelector('app-empty-state button'))).toBe('مسح البحث');
    });
  });
});
