import { ChangeDetectionStrategy, Component, input } from '@angular/core';

/**
 * A circle with someone's initials.
 *
 * It is decorative by default (`aria-hidden`), because the name is written next to it. Pass a
 * `label` when it stands alone, e.g. as the account button, and it becomes an image with that name.
 */
@Component({
  selector: 'app-avatar',
  template: '{{ initials() }}',
  styleUrl: './avatar.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '[class.avatar--md]': "size() === 'md'",
    '[attr.role]': "label() ? 'img' : null",
    '[attr.aria-label]': 'label() || null',
    '[attr.aria-hidden]': "label() ? null : 'true'",
  },
})
export class Avatar {
  /** One to three letters, e.g. `JD`. */
  readonly initials = input.required<string>();

  /** `sm` is the 24px circle of a card, `md` the 40px circle of the header. */
  readonly size = input<'sm' | 'md'>('sm');

  /** The person's name, when nothing next to the avatar says it. */
  readonly label = input<string>();
}
