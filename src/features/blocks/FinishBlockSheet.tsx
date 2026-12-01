import { useId, useState, type FormEvent } from 'react';
import { useNow } from '@/shared/hooks';
import { buildNote, isNoteEmpty, parseNote, type Note } from '@/shared/lib/notes';
import { BottomSheet, Button, TextArea } from '@/shared/ui';
import { adjustTime, elapsedSeconds, formatChrono, type BlockSession } from './domain';
import { blockErrorMessage } from './hooks';
import styles from './Blocks.module.css';

export interface FinishBlockSheetProps {
  open: boolean;
  label: string;
  session: BlockSession | null;
  /** The item's note fields (used when the session has no note yet). */
  noteFields: readonly string[];
  onCancel: () => void;
  /** Resolves once saved; rejects on failure (the sheet then stays open with the input). */
  onSubmit: (finalSeconds: number, note: Note | null) => Promise<unknown>;
}

export function FinishBlockSheet(props: FinishBlockSheetProps) {
  if (!props.open || !props.session) return null;
  return <FinishBlockSheetContent {...props} session={props.session} />;
}

/**
 * Finish a block: the total time (live until corrected, 5-minute steps, never below 0)
 * and the note fields. The chrono keeps running while the sheet is open.
 */
function FinishBlockSheetContent({
  label,
  session,
  noteFields,
  onCancel,
  onSubmit,
}: FinishBlockSheetProps & { session: BlockSession }) {
  const formId = useId();
  // A reopened block keeps its note: edit it with its frozen labels.
  const existing = parseNote(session.note);
  const labels = existing ? existing.map((entry) => entry.label) : noteFields;
  const [values, setValues] = useState<string[]>(() =>
    labels.map((_, index) => existing?.[index]?.value ?? ''),
  );
  const [corrected, setCorrected] = useState<number | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const now = useNow(corrected === null && session.status === 'running');
  const seconds = corrected ?? elapsedSeconds(session, now);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (saving) return;
    setSaving(true);
    setError(null);
    const final = corrected ?? elapsedSeconds(session, Date.now());
    try {
      await onSubmit(
        final,
        labels.length > 0 && !isNoteEmpty(values) ? buildNote(labels, values) : null,
      );
    } catch (submitError) {
      setError(blockErrorMessage(submitError));
      setSaving(false);
    }
  }

  return (
    <BottomSheet
      open
      onClose={onCancel}
      title={`Terminer « ${label} »`}
      footer={
        <>
          <Button onClick={onCancel}>Annuler</Button>
          <Button type="submit" form={formId} variant="primary" pending={saving}>
            Valider
          </Button>
        </>
      }
    >
      <form id={formId} noValidate onSubmit={handleSubmit} className={styles.sheetForm}>
        <fieldset className={styles.timeField}>
          <legend className={styles.legend}>Temps total</legend>
          <div className={styles.timeRow}>
            <Button
              onClick={() => setCorrected(adjustTime(seconds, -1))}
              disabled={seconds === 0}
              aria-label="Retirer 5 minutes"
            >
              − 5 min
            </Button>
            <output className={styles.timeValue} aria-live="polite">
              {formatChrono(seconds)}
            </output>
            <Button
              onClick={() => setCorrected(adjustTime(seconds, 1))}
              aria-label="Ajouter 5 minutes"
            >
              + 5 min
            </Button>
          </div>
          <p className={styles.muted}>
            {corrected === null
              ? 'Le chrono continue. Corrige le temps si tu as oublié de l’arrêter.'
              : 'Temps corrigé.'}
          </p>
        </fieldset>

        {labels.map((fieldLabel, index) => (
          <TextArea
            key={`${index}-${fieldLabel}`}
            label={fieldLabel}
            rows={3}
            value={values[index] ?? ''}
            data-autofocus={index === 0 || undefined}
            onChange={(event) =>
              setValues((current) =>
                current.map((value, i) => (i === index ? event.target.value : value)),
              )
            }
          />
        ))}

        {error && (
          <p className={styles.formError} role="alert">
            {error}
          </p>
        )}
      </form>
    </BottomSheet>
  );
}
