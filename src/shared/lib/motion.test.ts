import { prefersReducedMotion, scrollBehavior } from './motion';

function mockMatchMedia(matches: boolean) {
  vi.stubGlobal('matchMedia', (query: string) => ({ matches, media: query }));
}

describe('motion', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('scrolls smoothly by default', () => {
    mockMatchMedia(false);
    expect(prefersReducedMotion()).toBe(false);
    expect(scrollBehavior()).toBe('smooth');
  });

  it('jumps without animation when the user reduces motion', () => {
    mockMatchMedia(true);
    expect(scrollBehavior()).toBe('auto');
  });
});
