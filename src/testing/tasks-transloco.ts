import { provideTestTransloco } from './transloco';

/**
 * @deprecated Use `provideTestTransloco(defaultLang)` from `@testing/transloco`, which serves the
 * `tasks` scope too. Kept only so that a branch written before the merge still compiles; delete it
 * once nothing imports it.
 */
export const provideTasksTestTransloco = provideTestTransloco;
