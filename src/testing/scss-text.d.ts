/**
 * Specs import a stylesheet as text, with an import attribute that the Angular builder handles:
 *
 *     import source from '../styles/_tokens.scss' with { loader: 'text' };
 */
declare module '*.scss' {
  const source: string;
  export default source;
}
