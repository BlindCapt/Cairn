import type { Item } from '@/features/items';
import { useNow } from '@/shared/hooks';
import { formatRelativeDay } from '@/shared/lib/dates';
import { formatMinutes } from '@/shared/lib/duration';
import { filledEntries } from '@/shared/lib/notes';
import { Button, Chip } from '@/shared/ui';
import {
  blockStatus,
  elapsedSeconds,
  formatChrono,
  formatDuration,
  statusLabel,
  type BlockSession,
  type LastNote,
} from './domain';
import styles from './Blocks.module.css';

export interface BlockCardProps {
  item: Item;
  level: 'minimum' | 'bonus';
  session: BlockSession | null;
  lastNote: LastNote | null;
  today: string;
  /** While a block action is being saved: buttons disabled (no double start). */
  busy: boolean;
  onStart: () => void;
  onPause: () => void;
  onFinish: () => void;
  onReopen: () => void;
}

/** A block of the day: status in words, chrono, last note, actions for its state. */
export function BlockCard({
  item,
  level,
  session,
  lastNote,
  today,
  busy,
  onStart,
  onPause,
  onFinish,
  onReopen,
}: BlockCardProps) {
  const status = blockStatus(session);
  const now = useNow(status === 'running');
  const seconds = elapsedSeconds(session, now);
  const entries = filledEntries(lastNote?.note ?? null);
  const meta = [level === 'minimum' ? 'Minimum' : 'Bonus'];
  if (item.duration_min !== null) meta.push(`~${formatMinutes(item.duration_min)}`);

  return (
    <article className={styles.card} data-status={status} aria-labelledby={`block-${item.id}`}>
      <div className={styles.cardHeader}>
        <span className={styles.meta}>{meta.join(' · ')}</span>
        <Chip tone={status === 'running' ? 'accent' : 'neutral'}>{statusLabel(status)}</Chip>
      </div>
      <h3 id={`block-${item.id}`} className={styles.cardTitle}>
        {item.label}
      </h3>

      {status === 'running' || status === 'paused' ? (
        <p className={styles.chrono}>
          <span className="sr-only">Temps écoulé : </span>
          {/* Not announced every second: aria-live off. */}
          <span role="timer" aria-live="off">
            {formatChrono(seconds)}
          </span>
        </p>
      ) : status === 'done' ? (
        <p className={styles.total}>Temps : {formatDuration(seconds)}</p>
      ) : null}

      {lastNote && entries.length > 0 && (
        <div className={styles.lastNote}>
          <p className={styles.lastNoteTitle}>
            Dernière note · {formatRelativeDay(lastNote.day, today)}
          </p>
          {entries.map((entry, index) => (
            <p key={`${index}-${entry.label}`} className={styles.lastNoteText}>
              {entries.length > 1 && <span className={styles.muted}>{entry.label} : </span>}
              {entry.value}
            </p>
          ))}
        </div>
      )}

      <div className={styles.actions}>
        {status === 'todo' && (
          <Button variant="primary" fullWidth onClick={onStart} disabled={busy}>
            Démarrer
          </Button>
        )}
        {status === 'running' && (
          <>
            <Button onClick={onPause} disabled={busy}>
              Pause
            </Button>
            <Button variant="primary" onClick={onFinish} disabled={busy}>
              Terminer
            </Button>
          </>
        )}
        {status === 'paused' && (
          <>
            <Button onClick={onStart} disabled={busy}>
              Reprendre
            </Button>
            <Button variant="primary" onClick={onFinish} disabled={busy}>
              Terminer
            </Button>
          </>
        )}
        {status === 'done' && session?.day === today && (
          <Button variant="quiet" onClick={onReopen} disabled={busy}>
            Rouvrir
          </Button>
        )}
      </div>
    </article>
  );
}
