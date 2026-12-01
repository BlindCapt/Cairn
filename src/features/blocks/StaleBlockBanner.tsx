import { useState } from 'react';
import type { Item } from '@/features/items';
import { addDays, formatShortDate } from '@/shared/lib/dates';
import { Button } from '@/shared/ui';
import { staleRunningSession } from './domain';
import { FinishBlockSheet } from './FinishBlockSheet';
import { useBlockAction, useRunningSessions } from './hooks';
import styles from './Blocks.module.css';

interface StaleBlockBannerProps {
  today: string;
  itemsById: ReadonlyMap<string, Item>;
}

/**
 * A block left running on an earlier day (forgotten, or past midnight). The session belongs
 * to the day it started; finishing it opens the usual sheet, with the time to correct.
 */
export function StaleBlockBanner({ today, itemsById }: StaleBlockBannerProps) {
  const running = useRunningSessions();
  const action = useBlockAction();
  const [finishing, setFinishing] = useState(false);
  const stale = staleRunningSession(running.data ?? [], today);
  if (!stale) return null;

  const item = itemsById.get(stale.item_id);
  const label = item?.label ?? 'Un bloc';
  const when =
    stale.day === addDays(today, -1) ? 'd’hier' : `du ${formatShortDate(stale.day, today)}`;

  return (
    <section className={styles.banner} aria-label="Bloc encore en cours">
      <p>
        Un bloc {when} est toujours en cours : « {label} ».
      </p>
      <Button variant="primary" onClick={() => setFinishing(true)}>
        Terminer
      </Button>
      <FinishBlockSheet
        open={finishing}
        label={label}
        session={stale}
        noteFields={item?.note_fields ?? []}
        onCancel={() => setFinishing(false)}
        onSubmit={async (finalSeconds, note) => {
          await action.mutateAsync({
            type: 'finish',
            session: stale,
            finalSeconds,
            note,
            now: new Date().toISOString(),
          });
          setFinishing(false);
        }}
      />
    </section>
  );
}
