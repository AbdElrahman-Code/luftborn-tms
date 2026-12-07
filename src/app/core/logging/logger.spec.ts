import { createLogger, logger } from './logger';

describe('logger', () => {
  afterEach(() => vi.restoreAllMocks());

  it('passes a warning and its cause to the console in development', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    const cause = new Error('quota');

    createLogger(() => true).warn('[x] could not save', cause);

    expect(warn).toHaveBeenCalledWith('[x] could not save', cause);
  });

  it('leaves out the cause of a warning that has none', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);

    createLogger(() => true).warn('[x] odd shape');

    expect(warn).toHaveBeenCalledWith('[x] odd shape');
  });

  it('keeps warnings out of the console of a production build', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);

    createLogger(() => false).warn('[x] could not save', new Error('quota'));

    expect(warn).not.toHaveBeenCalled();
  });

  it('reports an error in every build, because something the user asked for failed', () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const cause = new Error('chunk');

    createLogger(() => false).error('[x] could not open', cause);

    expect(error).toHaveBeenCalledWith('[x] could not open', cause);
  });

  it('is in development mode under test, like `ng serve`', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);

    logger.warn('[x] hello');

    expect(warn).toHaveBeenCalledWith('[x] hello');
  });
});
