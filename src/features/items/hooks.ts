import { useMutation, useQuery, useQueryClient, type QueryClient } from '@tanstack/react-query';
import {
  createItem,
  deleteItem,
  fetchItems,
  fetchItemUsage,
  setItemArchived,
  updateItem,
  type ItemFields,
} from './api';
import type { Item } from './domain';

export const itemKeys = {
  all: ['items'] as const,
  list: ['items', 'list'] as const,
  usage: (id: string) => ['items', 'usage', id] as const,
};

export function useItems() {
  return useQuery({ queryKey: itemKeys.list, queryFn: fetchItems });
}

/** History and profiles of one item; `null` disables the query. */
export function useItemUsage(id: string | null) {
  return useQuery({
    queryKey: itemKeys.usage(id ?? ''),
    queryFn: () => fetchItemUsage(id ?? ''),
    enabled: id !== null,
    // Always fresh: deciding on deletion or a type change.
    staleTime: 0,
  });
}

function replaceInList(client: QueryClient, item: Item) {
  client.setQueryData<Item[]>(itemKeys.list, (items) =>
    items?.some((i) => i.id === item.id)
      ? items.map((i) => (i.id === item.id ? item : i))
      : [...(items ?? []), item],
  );
}

/**
 * Items are shown by other screens (profiles, today): after a change, every query is
 * refreshed so the new label or settings appear everywhere.
 */
function refreshEverything(client: QueryClient) {
  return client.invalidateQueries();
}

export function useCreateItem() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (fields: ItemFields & { label: string }) => createItem(fields),
    onSuccess: (item) => {
      replaceInList(client, item);
      void refreshEverything(client);
    },
  });
}

export function useUpdateItem() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: ({ id, fields }: { id: string; fields: ItemFields }) => updateItem(id, fields),
    onSuccess: (item) => {
      replaceInList(client, item);
      void refreshEverything(client);
    },
  });
}

interface ListSnapshot {
  previous: Item[] | undefined;
}

/** Optimistic: the item moves between the library and the archive at once, rolled back on failure. */
export function useSetItemArchived() {
  const client = useQueryClient();
  return useMutation<Item, unknown, { id: string; archived: boolean }, ListSnapshot>({
    mutationFn: ({ id, archived }) => setItemArchived(id, archived),
    onMutate: async ({ id, archived }) => {
      await client.cancelQueries({ queryKey: itemKeys.list });
      const previous = client.getQueryData<Item[]>(itemKeys.list);
      client.setQueryData<Item[]>(itemKeys.list, (items) =>
        items?.map((item) =>
          item.id === id
            ? { ...item, archived_at: archived ? new Date().toISOString() : null }
            : item,
        ),
      );
      return { previous };
    },
    onError: (_error, _variables, context) => {
      client.setQueryData(itemKeys.list, context?.previous);
    },
    onSettled: () => refreshEverything(client),
  });
}

/** Optimistic removal, rolled back on failure. */
export function useDeleteItem() {
  const client = useQueryClient();
  return useMutation<undefined, unknown, string, ListSnapshot>({
    mutationFn: (id) => deleteItem(id),
    onMutate: async (id) => {
      await client.cancelQueries({ queryKey: itemKeys.list });
      const previous = client.getQueryData<Item[]>(itemKeys.list);
      client.setQueryData<Item[]>(itemKeys.list, (items) => items?.filter((i) => i.id !== id));
      return { previous };
    },
    onError: (_error, _id, context) => {
      client.setQueryData(itemKeys.list, context?.previous);
    },
    onSettled: () => refreshEverything(client),
  });
}
