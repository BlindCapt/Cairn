import { useEffect, useRef, useState } from 'react';
import type { Item } from '@/features/items';
import { scrollBehavior } from '@/shared/lib/motion';
import {
  ChevronLeftIcon,
  ChevronRightIcon,
  ConfirmDialog,
  IconButton,
  useToast,
} from '@/shared/ui';
import { BlockCard } from './BlockCard';
import { findLastNote, otherRunningSession, sortForCarousel, type BlockSession } from './domain';
import { FinishBlockSheet } from './FinishBlockSheet';
import {
  blockErrorMessage,
  useBlockAction,
  useNotedSessions,
  useRunningSessions,
  type BlockAction,
} from './hooks';
import styles from './Blocks.module.css';

export interface CarouselBlock {
  item: Item;
  level: 'minimum' | 'bonus';
  session: BlockSession | null;
}

interface BlockCarouselProps {
  /** Today's blocks, in profile order. */
  blocks: readonly CarouselBlock[];
  today: string;
  /** Every item, to name a running block that is not in today's profile. */
  itemsById: ReadonlyMap<string, Item>;
}

interface Switch {
  block: CarouselBlock;
  other: BlockSession;
}

/** The blocks of the day: not done first (profile order), then done; snapped to the running one. */
export function BlockCarousel({ blocks, today, itemsById }: BlockCarouselProps) {
  const running = useRunningSessions();
  const noted = useNotedSessions(
    blocks.map((block) => block.item.id),
    today,
  );
  const action = useBlockAction();
  const { showToast } = useToast();
  const [pendingSwitch, setPendingSwitch] = useState<Switch | null>(null);
  const [finishing, setFinishing] = useState<CarouselBlock | null>(null);
  const [current, setCurrent] = useState(0);
  const trackRef = useRef<HTMLDivElement>(null);
  // Synchronous guard: a second tap before React re-renders must not write twice.
  const inFlight = useRef(false);
  // Actions wait until we know whether another block is running (the switch needs it).
  const busy = action.isPending || running.isPending;

  const sorted = sortForCarousel(blocks);
  const runningId = sorted.find((block) => block.session?.status === 'running')?.item.id ?? null;
  const onError = (error: unknown) => showToast({ message: blockErrorMessage(error) });
  const now = () => new Date().toISOString();

  function perform(variables: BlockAction) {
    if (inFlight.current) return;
    inFlight.current = true;
    action.mutate(variables, {
      onError,
      onSettled: () => {
        inFlight.current = false;
      },
    });
  }

  // The carousel settles on the running block.
  useEffect(() => {
    if (!runningId) return;
    const slide = trackRef.current?.querySelector<HTMLElement>(`[data-item="${runningId}"]`);
    slide?.scrollIntoView?.({ behavior: scrollBehavior(), inline: 'center', block: 'nearest' });
  }, [runningId]);

  function start(block: CarouselBlock, pauseFirst: BlockSession | null) {
    perform({
      type: 'start',
      itemId: block.item.id,
      day: today,
      session: block.session,
      pauseFirst,
      now: now(),
    });
  }

  function requestStart(block: CarouselBlock) {
    if (inFlight.current || running.isPending) return;
    const other = otherRunningSession(running.data ?? [], block.item.id, today);
    if (other) setPendingSwitch({ block, other });
    else start(block, null);
  }

  function scrollTo(index: number) {
    const slides = trackRef.current?.querySelectorAll<HTMLElement>('[data-item]');
    const target = slides?.[Math.max(0, Math.min(index, (slides?.length ?? 1) - 1))];
    target?.scrollIntoView?.({ behavior: scrollBehavior(), inline: 'center', block: 'nearest' });
    setCurrent(Math.max(0, Math.min(index, sorted.length - 1)));
  }

  function handleScroll() {
    const track = trackRef.current;
    const first = track?.querySelector<HTMLElement>('[data-item]');
    if (!track || !first || first.offsetWidth === 0) return;
    setCurrent(Math.round(track.scrollLeft / first.offsetWidth));
  }

  const otherLabel = pendingSwitch
    ? (itemsById.get(pendingSwitch.other.item_id)?.label ?? 'Un autre bloc')
    : '';

  return (
    <section aria-labelledby="blocks-title" className={styles.section}>
      <div className={styles.sectionHeader}>
        <h2 id="blocks-title" className={styles.sectionTitle}>
          Blocs
        </h2>
        {sorted.length > 1 && (
          <div className={styles.navButtons}>
            <IconButton
              label="Bloc précédent"
              icon={<ChevronLeftIcon />}
              disabled={current === 0}
              onClick={() => scrollTo(current - 1)}
            />
            <IconButton
              label="Bloc suivant"
              icon={<ChevronRightIcon />}
              disabled={current >= sorted.length - 1}
              onClick={() => scrollTo(current + 1)}
            />
          </div>
        )}
      </div>

      <div ref={trackRef} className={styles.track} onScroll={handleScroll}>
        {sorted.map((block) => (
          <div key={block.item.id} className={styles.slide} data-item={block.item.id}>
            <BlockCard
              item={block.item}
              level={block.level}
              session={block.session}
              lastNote={findLastNote(noted.data ?? [], block.item.id, today)}
              today={today}
              busy={busy}
              onStart={() => requestStart(block)}
              onPause={() =>
                block.session && perform({ type: 'pause', session: block.session, now: now() })
              }
              onFinish={() => setFinishing(block)}
              onReopen={() =>
                block.session && perform({ type: 'reopen', session: block.session, now: now() })
              }
            />
          </div>
        ))}
      </div>

      {sorted.length > 1 && (
        <div className={styles.dots}>
          {sorted.map((block, index) => (
            <button
              key={block.item.id}
              type="button"
              className={styles.dot}
              aria-label={`Aller au bloc ${index + 1} sur ${sorted.length} : ${block.item.label}`}
              aria-current={index === current}
              onClick={() => scrollTo(index)}
            />
          ))}
        </div>
      )}

      <ConfirmDialog
        open={pendingSwitch !== null}
        title={`« ${otherLabel} » est en cours`}
        message={`Il sera mis en pause, puis « ${pendingSwitch?.block.item.label ?? ''} » démarrera.`}
        confirmLabel={`Démarrer « ${pendingSwitch?.block.item.label ?? ''} »`}
        onConfirm={() => {
          if (pendingSwitch) start(pendingSwitch.block, pendingSwitch.other);
          setPendingSwitch(null);
        }}
        onCancel={() => setPendingSwitch(null)}
      />
      <FinishBlockSheet
        open={finishing !== null}
        label={finishing?.item.label ?? ''}
        session={finishing?.session ?? null}
        noteFields={finishing?.item.note_fields ?? []}
        onCancel={() => setFinishing(null)}
        onSubmit={async (finalSeconds, note) => {
          if (!finishing?.session) return;
          await action.mutateAsync({
            type: 'finish',
            session: finishing.session,
            finalSeconds,
            note,
            now: now(),
          });
          setFinishing(null);
        }}
      />
    </section>
  );
}
