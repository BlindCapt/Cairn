import { useState } from 'react';
import { toUserMessage } from '@/shared/lib/errors';
import { filledEntries, type Note } from '@/shared/lib/notes';
import { Button, Checkbox, ConfirmDialog, useToast } from '@/shared/ui';
import type { TodayTask } from './domain';
import { NoteSheet } from './NoteSheet';
import styles from './Today.module.css';

interface TaskRowProps {
  task: TodayTask;
  /** Resolves once saved (optimistic in the cache); rejects on failure. */
  onCheck: (note: Note | null) => Promise<unknown>;
  onUncheck: () => Promise<unknown>;
  onNoteChange: (note: Note | null) => Promise<unknown>;
}

/**
 * A task of the day. Checking an item that asks for a note opens the note sheet first;
 * unchecking a task with a note asks for confirmation (the note would be lost).
 * A note is never lost: the sheet waits for the server and stays open on failure.
 */
export function TaskRow({ task, onCheck, onUncheck, onNoteChange }: TaskRowProps) {
  const { item, link, check, note } = task;
  const [sheet, setSheet] = useState<'check' | 'edit' | null>(null);
  const [confirmUncheck, setConfirmUncheck] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const { showToast } = useToast();
  const checked = check !== null;
  const entries = filledEntries(note);

  /** One-tap actions: the cache is already updated; on failure it rolls back with a message. */
  function quick(action: () => Promise<unknown>) {
    action().catch((error: unknown) => showToast({ message: toUserMessage(error) }));
  }

  function handleToggle() {
    if (!checked) {
      if (item.note_fields.length > 0) openSheet('check');
      else quick(() => onCheck(null));
    } else if (entries.length > 0) {
      setConfirmUncheck(true);
    } else {
      quick(onUncheck);
    }
  }

  function openSheet(mode: 'check' | 'edit') {
    setSaveError(null);
    setSheet(mode);
  }

  async function submitNote(next: Note | null) {
    setSaving(true);
    setSaveError(null);
    try {
      await (sheet === 'edit' ? onNoteChange(next) : onCheck(next));
      setSheet(null);
    } catch (error) {
      setSaveError(toUserMessage(error));
    } finally {
      setSaving(false);
    }
  }

  // Editing keeps the frozen labels of the note; a check without note uses the item's fields.
  const editLabels = note ? note.map((entry) => entry.label) : item.note_fields;
  const editValues = note ? note.map((entry) => entry.value) : [];

  return (
    <li className={styles.task} data-checked={checked || undefined}>
      <Checkbox
        label={item.label}
        description={link.cue ?? undefined}
        checked={checked}
        onChange={handleToggle}
      />
      {checked && entries.length > 0 && (
        <dl className={styles.note}>
          {entries.map((entry, index) => (
            <div key={`${index}-${entry.label}`} className={styles.noteEntry}>
              <dt className={styles.noteLabel}>{entry.label}</dt>
              <dd>{entry.value}</dd>
            </div>
          ))}
        </dl>
      )}
      {checked && editLabels.length > 0 && (
        <Button
          variant="quiet"
          className={styles.noteButton}
          onClick={() => openSheet('edit')}
          aria-label={`${entries.length > 0 ? 'Modifier' : 'Ajouter'} la note de « ${item.label} »`}
        >
          {entries.length > 0 ? 'Modifier la note' : 'Ajouter une note'}
        </Button>
      )}

      <NoteSheet
        open={sheet !== null}
        title={item.label}
        labels={sheet === 'edit' ? editLabels : item.note_fields}
        initialValues={sheet === 'edit' ? editValues : []}
        submitLabel={sheet === 'edit' ? 'Enregistrer' : 'Valider'}
        pending={saving}
        error={saveError}
        onCancel={() => setSheet(null)}
        onSubmit={(next) => void submitNote(next)}
      />
      <ConfirmDialog
        open={confirmUncheck}
        title={`Décocher « ${item.label} » ?`}
        message="Sa note sera perdue."
        confirmLabel="Décocher"
        tone="danger"
        onConfirm={() => {
          setConfirmUncheck(false);
          quick(onUncheck);
        }}
        onCancel={() => setConfirmUncheck(false)}
      />
    </li>
  );
}
