/**
 * In-memory stand-in for the capture data layer, for component tests.
 * Usage: `vi.mock('./api', async () => (await import('./testServer')).captureApi)` then `serveCaptures([...])`.
 */
import { vi } from 'vitest';
import type { Capture, CapturePatch } from './domain';

export const captureDb = { rows: [] as Capture[], failNextWrite: null as unknown };

function failIfAsked() {
  const error = captureDb.failNextWrite;
  captureDb.failNextWrite = null;
  if (error) throw error;
}

let counter = 0;

export const captureApi = {
  returnOverdueCaptures: vi.fn(async () => 0),
  fetchCaptures: vi.fn(async () => captureDb.rows.filter((c) => c.status !== 'archived')),
  createCapture: vi.fn(async (text: string) => {
    failIfAsked();
    counter += 1;
    const row: Capture = {
      id: `new-${counter}`,
      user_id: 'u',
      text,
      status: 'inbox',
      planned_date: null,
      returned: false,
      original_date: null,
      done_at: null,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };
    captureDb.rows.push(row);
    return row;
  }),
  updateCapture: vi.fn(async (id: string, patch: CapturePatch) => {
    failIfAsked();
    captureDb.rows = captureDb.rows.map((row) =>
      row.id === id ? ({ ...row, ...patch } as Capture) : row,
    );
    return captureDb.rows.find((row) => row.id === id);
  }),
  deleteCapture: vi.fn(async (id: string) => {
    failIfAsked();
    captureDb.rows = captureDb.rows.filter((row) => row.id !== id);
  }),
};

export function makeCapture(overrides: Partial<Capture> = {}): Capture {
  return {
    id: 'c1',
    user_id: 'u',
    text: 'Croquettes',
    status: 'inbox',
    planned_date: null,
    returned: false,
    original_date: null,
    done_at: null,
    created_at: '2026-12-01T08:15:00Z',
    updated_at: '2026-12-01T08:15:00Z',
    ...overrides,
  };
}

export function serveCaptures(rows: Capture[]) {
  captureDb.rows = rows.map((row) => ({ ...row }));
  captureDb.failNextWrite = null;
}
