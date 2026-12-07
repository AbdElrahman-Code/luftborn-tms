import { provideMaterialTesting } from './material';

/**
 * @deprecated Use `provideMaterialTesting()` from `@testing/material`, which also turns the
 * animations off. Kept only so that a branch written before the merge still compiles; delete it
 * once nothing imports it.
 */
export const provideNoMaterialAnimations = provideMaterialTesting;
