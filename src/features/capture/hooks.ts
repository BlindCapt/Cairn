import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { createCapture, deleteCapture, fetchCaptures, updateCapture } from './api';
import { sortInbox, type Capture, type CapturePatch } from './domain';

export const captureKeys = {
  all: ['captures'] as const,
  list: (day: string) => ['captures', 'list', day] as const,
};

export function useCaptures(day: string) {
  return useQuery({ queryKey: captureKeys.list(day), queryFn: () => fetchCaptures(day) });
}

/** Number of captures to sort (shown in the navigation). */
export function useInboxCount(day: string): number {
  const captures = useCaptures(day);
  return captures.data ? sortInbox(captures.data).length : 0;
}

/** Creating waits for the server: on failure the text stays in the field. */
export function useCreateCapture(day: string) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (text: string) => createCapture(text),
    onSuccess: (capture) => {
      client.setQueryData<Capture[]>(captureKeys.list(day), (rows) => [...(rows ?? []), capture]);
      void client.invalidateQueries({ queryKey: captureKeys.all });
    },
  });
}

type Snapshot = { previous: Capture[] | undefined };

/**
 * Optimistic change of a capture (rolled back on failure). `capture` is the row as shown, so an
 * undo can bring back a row the list no longer holds.
 */
export function useUpdateCapture(day: string) {
  const client = useQueryClient();
  const key = captureKeys.list(day);
  return useMutation<Capture, unknown, { capture: Capture; patch: CapturePatch }, Snapshot>({
    mutationFn: ({ capture, patch }) => updateCapture(capture.id, patch),
    onMutate: async ({ capture, patch }) => {
      await client.cancelQueries({ queryKey: key });
      const previous = client.getQueryData<Capture[]>(key);
      client.setQueryData<Capture[]>(key, (rows = []) => {
        const next = { ...capture, ...patch } as Capture;
        return rows.some((r) => r.id === capture.id)
          ? rows.map((r) => (r.id === capture.id ? { ...r, ...patch } : r))
          : [...rows, next];
      });
      return { previous };
    },
    onError: (_error, _variables, context) => client.setQueryData(key, context?.previous),
    onSettled: () => client.invalidateQueries({ queryKey: captureKeys.all }),
  });
}

export function useDeleteCapture(day: string) {
  const client = useQueryClient();
  const key = captureKeys.list(day);
  return useMutation<undefined, unknown, string, Snapshot>({
    mutationFn: (id) => deleteCapture(id),
    onMutate: async (id) => {
      await client.cancelQueries({ queryKey: key });
      const previous = client.getQueryData<Capture[]>(key);
      client.setQueryData<Capture[]>(key, (rows) => rows?.filter((r) => r.id !== id));
      return { previous };
    },
    onError: (_error, _id, context) => client.setQueryData(key, context?.previous),
    onSettled: () => client.invalidateQueries({ queryKey: captureKeys.all }),
  });
}
