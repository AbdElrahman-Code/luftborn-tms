/**
 * The public face of the dashboard feature: what the rest of the app may import, and nothing else.
 *
 * - `StatCard` is the card of Figma's stat row, which the analytics page repeats for its summary,
 *   so that the two rows look the same by construction. It shows what it is given and knows no
 *   store, so it can be reused as it is.
 */
export { StatCard } from './ui/stat-card/stat-card';
export type { StatKind, StatTone } from './ui/stat-card/stat-card';
