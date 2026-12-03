import { toUserMessage } from '@/shared/lib/errors';
import { Checkbox, CloseIcon, IconButton, useToast } from '@/shared/ui';
import {
  completePatch,
  justToday,
  planPatch,
  uncompletePatch,
  unplanPatch,
  type Capture,
} from './domain';
import { useCaptures, useUpdateCapture } from './hooks';
import styles from './JustToday.module.css';

/**
 * One-off tasks from the Capture for today (they count as bonus, not in the gauge).
 * Done ones stay visible, checked, until the end of the day. Hidden when empty.
 */
export function JustTodaySection({ today }: { today: string }) {
  const captures = useCaptures(today);
  const update = useUpdateCapture(today);
  const { showToast } = useToast();
  const tasks = justToday(captures.data ?? [], today);
  if (tasks.length === 0) return null;

  const onError = (error: unknown) => showToast({ message: toUserMessage(error) });

  function toggle(capture: Capture) {
    const patch =
      capture.status === 'done' ? uncompletePatch(today) : completePatch(new Date().toISOString());
    update.mutate({ capture, patch }, { onError });
  }

  function removeFromToday(capture: Capture) {
    update.mutate(
      { capture, patch: unplanPatch() },
      {
        onError,
        onSuccess: () =>
          showToast({
            message: 'Remise dans la Capture',
            action: {
              label: 'Annuler',
              onClick: () =>
                update.mutate(
                  { capture: { ...capture, ...unplanPatch() } as Capture, patch: planPatch(today) },
                  { onError },
                ),
            },
          }),
      },
    );
  }

  return (
    <section aria-labelledby="just-today" className={styles.section}>
      <h2 id="just-today" className={styles.title}>
        Juste aujourd’hui
      </h2>
      <ul className={styles.list} role="list" aria-label="Juste aujourd’hui">
        {tasks.map((capture) => (
          <li
            key={capture.id}
            className={styles.row}
            data-checked={capture.status === 'done' || undefined}
          >
            <Checkbox
              label={capture.text}
              checked={capture.status === 'done'}
              onChange={() => toggle(capture)}
              className={styles.checkbox}
            />
            {capture.status !== 'done' && (
              <IconButton
                label={`Retirer « ${capture.text} » d’aujourd’hui`}
                icon={<CloseIcon />}
                onClick={() => removeFromToday(capture)}
              />
            )}
          </li>
        ))}
      </ul>
      <p className={styles.hint}>Non faites ce soir, elles reviendront dans la Capture.</p>
    </section>
  );
}
