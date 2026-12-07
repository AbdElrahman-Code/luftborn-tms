import { ComponentFixture, TestBed } from '@angular/core/testing';

import { provideNoMaterialAnimations } from '@testing/material-animations';
import { provideTestTransloco, switchTestLanguage } from '@testing/transloco';
import type { TeamMember } from '../../domain/team-members';
import { MemberCard } from './member-card';

/** Four tasks: two to do, one in progress and one done, with one of the open ones late. */
const JOHN: TeamMember = {
  id: 'user-001',
  name: 'John Doe',
  initials: 'JD',
  handle: 'John',
  todo: 2,
  inProgress: 1,
  done: 1,
  overdue: 1,
  total: 4,
  open: 3,
  progress: 0.25,
};

const IDLE: TeamMember = {
  id: 'user-002',
  name: 'Sarah Smith',
  initials: 'SS',
  handle: 'Sarah',
  todo: 0,
  inProgress: 0,
  done: 0,
  overdue: 0,
  total: 0,
  open: 0,
  progress: 0,
};

describe('MemberCard', () => {
  let fixture: ComponentFixture<MemberCard>;
  let host: HTMLElement;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideTestTransloco(), provideNoMaterialAnimations()],
    });
  });

  async function render(member: TeamMember = JOHN): Promise<void> {
    fixture = TestBed.createComponent(MemberCard);
    host = fixture.nativeElement;
    fixture.componentRef.setInput('member', member);
    await fixture.whenStable();
  }

  const text = (element: Element | null | undefined): string =>
    element?.textContent?.replace(/\s+/g, ' ').trim() ?? '';

  const pills = (): { kind: string | null; text: string; empty: boolean }[] =>
    Array.from(host.querySelectorAll('.pill'), (pill) => ({
      kind: pill.getAttribute('data-kind'),
      text: text(pill),
      empty: pill.hasAttribute('data-empty'),
    }));

  const bar = (): HTMLElement | null => host.querySelector<HTMLElement>('[role="progressbar"]');

  describe('the name', () => {
    it('is the title of the card', async () => {
      await render();

      expect(text(host.querySelector('h3.title'))).toBe('John Doe');
    });

    it('is a button that says what it opens', async () => {
      await render();

      const button = host.querySelector<HTMLButtonElement>('.title-button');
      expect(button?.type).toBe('button');
      expect(button?.getAttribute('aria-label')).toBe('Show the tasks of John Doe');
    });

    it('asks for the tasks of the person when it is clicked', async () => {
      await render();
      const shown = vi.fn();
      fixture.componentInstance.show.subscribe(shown);

      host.querySelector<HTMLButtonElement>('.title-button')?.click();

      expect(shown).toHaveBeenCalledOnce();
    });
  });

  describe('the counts', () => {
    it('are a pill each for To Do, In Progress, Done and Overdue, in that order', async () => {
      await render();

      expect(pills()).toEqual([
        { kind: 'todo', text: '2 To Do', empty: false },
        { kind: 'in_progress', text: '1 In Progress', empty: false },
        { kind: 'done', text: '1 Done', empty: false },
        { kind: 'overdue', text: '1 Overdue', empty: false },
      ]);
    });

    it('are a list, so a screen reader says how many there are', async () => {
      await render();

      const list = host.querySelector('ul.pills');
      expect(list?.getAttribute('role')).toBe('list');
      expect(list?.querySelectorAll('li.pill')).toHaveLength(4);
    });

    it('mark a count of nothing, which the card shows in grey', async () => {
      await render({ ...JOHN, done: 0, overdue: 0 });

      expect(pills().map((pill) => [pill.kind, pill.empty])).toEqual([
        ['todo', false],
        ['in_progress', false],
        ['done', true],
        ['overdue', true],
      ]);
    });

    it('follow the member they are given', async () => {
      await render();

      fixture.componentRef.setInput('member', { ...JOHN, todo: 5 });
      await fixture.whenStable();

      expect(pills()[0].text).toBe('5 To Do');
    });
  });

  describe('the progress', () => {
    it('says how many of the tasks are done, and what share that is', async () => {
      await render();

      const [done, share] = Array.from(host.querySelectorAll('.progress-text span'), text);
      expect(done).toBe('1 of 4 done');
      expect(share).toBe('25%');
    });

    it('is a progress bar with the done tasks out of all of them', async () => {
      await render();

      expect(bar()?.getAttribute('aria-label')).toBe('Progress');
      expect(bar()?.getAttribute('aria-valuemin')).toBe('0');
      expect(bar()?.getAttribute('aria-valuemax')).toBe('4');
      expect(bar()?.getAttribute('aria-valuenow')).toBe('1');
      expect(bar()?.getAttribute('aria-valuetext')).toBe('1 of 4 done, 25%');
    });

    it('fills that share of the bar', async () => {
      await render();

      expect(host.querySelector<HTMLElement>('.fill')?.style.inlineSize).toBe('25%');
    });

    it('fills the whole bar when every task is done', async () => {
      await render({ ...JOHN, todo: 0, inProgress: 0, done: 4, overdue: 0, open: 0, progress: 1 });

      expect(host.querySelector<HTMLElement>('.fill')?.style.inlineSize).toBe('100%');
    });

    it('says there are no tasks yet, with no bar to read out, for someone who has none', async () => {
      await render(IDLE);

      expect(text(host.querySelector('.progress-text'))).toBe('No tasks yet');
      expect(bar()).toBeNull();
      expect(host.querySelector('.bar')?.getAttribute('aria-hidden')).toBe('true');
      expect(host.querySelector('.fill')).toBeNull();
    });

    it('shows every count of someone with no tasks as nothing', async () => {
      await render(IDLE);

      expect(pills().every((pill) => pill.empty)).toBe(true);
    });
  });

  describe('the footer', () => {
    it('has the avatar and the first name after an @, like the task cards', async () => {
      await render();

      const footer = host.querySelector('footer.assignee');
      expect(text(footer?.querySelector('app-avatar'))).toBe('JD');
      expect(text(footer?.querySelector('.name'))).toBe('@John');
    });

    it('sets its direction from the name, so "@John" is not turned into "John@" on an Arabic page', async () => {
      await render();

      expect(host.querySelector('footer .name')?.getAttribute('dir')).toBe('auto');
    });

    it('is left out of what a screen reader reads, since the title says the name', async () => {
      await render();

      expect(host.querySelector('footer .name')?.getAttribute('aria-hidden')).toBe('true');
      expect(host.querySelector('footer app-avatar')?.getAttribute('aria-hidden')).toBe('true');
    });
  });

  describe('in Arabic', () => {
    beforeEach(async () => {
      await switchTestLanguage('ar');
    });

    const digits = new Intl.NumberFormat('ar');
    const percent = new Intl.NumberFormat('ar', { style: 'percent', maximumFractionDigits: 0 });

    it('names the counts in Arabic, with the digits of the language', async () => {
      await render();

      expect(pills().map((pill) => pill.text)).toEqual([
        `${digits.format(2)} قيد الانتظار`,
        `${digits.format(1)} قيد التنفيذ`,
        `${digits.format(1)} مكتملة`,
        `${digits.format(1)} متأخرة`,
      ]);
    });

    it('writes the progress in Arabic', async () => {
      await render();

      const [done, share] = Array.from(host.querySelectorAll('.progress-text span'), text);
      expect(done).toBe(`${digits.format(1)} من ${digits.format(4)} مكتملة`);
      expect(share).toBe(percent.format(0.25));
      expect(bar()?.getAttribute('aria-label')).toBe('التقدم');
      expect(bar()?.getAttribute('aria-valuetext')).toBe(
        `${digits.format(1)} من ${digits.format(4)} مكتملة، ${percent.format(0.25)}`,
      );
    });

    it('says what the button opens in Arabic', async () => {
      await render();

      expect(host.querySelector('.title-button')?.getAttribute('aria-label')).toBe(
        'عرض مهام John Doe',
      );
    });

    it('says there are no tasks in Arabic', async () => {
      await render(IDLE);

      expect(text(host.querySelector('.progress-text'))).toBe('لا توجد مهام بعد');
    });
  });
});
