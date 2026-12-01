import { formatAppVersion } from './appVersion';

describe('formatAppVersion', () => {
  it('adds the build hash when there is one', () => {
    expect(formatAppVersion('0.1.0', '1a2b3c4')).toBe('0.1.0 · build 1a2b3c4');
  });

  it('shows the version alone in local builds', () => {
    expect(formatAppVersion('0.1.0', '')).toBe('0.1.0');
  });
});
