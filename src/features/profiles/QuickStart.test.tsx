import { render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { makeItem, makeProfile } from '@/test/factories';
import { QuickStart } from './QuickStart';
import { isSetupComplete, setupSteps } from './setup';

const empty = { items: [], profiles: [], week: [] };

describe('setupSteps', () => {
  it('starts with nothing done', () => {
    expect(setupSteps(empty).map((s) => s.done)).toEqual([false, false, false]);
  });

  it('ignores archived items', () => {
    const steps = setupSteps({ ...empty, items: [makeItem({ archived_at: '2026-11-01' })] });
    expect(steps[0]?.done).toBe(false);
  });

  it('is complete with an item, a profile and a scheduled day', () => {
    const steps = setupSteps({
      items: [makeItem()],
      profiles: [makeProfile()],
      week: [{ weekday: 1, profile_id: 'profile-1', user_id: 'user-1' }],
    });
    expect(isSetupComplete(steps)).toBe(true);
  });
});

describe('QuickStart', () => {
  it('shows 3 steps with a written status and a link to the next one only', () => {
    render(
      <MemoryRouter>
        <QuickStart steps={setupSteps({ ...empty, items: [makeItem()] })} />
      </MemoryRouter>,
    );
    const steps = within(screen.getByRole('list')).getAllByRole('listitem');
    expect(steps.map((s) => s.textContent?.includes('Fait'))).toEqual([true, false, false]);
    expect(screen.getAllByRole('link')).toHaveLength(1);
    expect(screen.getByRole('link', { name: 'Aller aux profils' })).toHaveAttribute(
      'href',
      '/profiles',
    );
  });
});
