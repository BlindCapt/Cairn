import { useId, useState, type FormEvent } from 'react';
import { buildNote, isNoteEmpty, type Note } from '@/shared/lib/notes';
import { BottomSheet, Button, ConfirmDialog, TextArea } from '@/shared/ui';
import styles from './Today.module.css';

export interface NoteSheetProps {
  open: boolean;
  /** Sheet title, e.g. "Bilan du soir". */
  title: string;
  /** Field labels (the item's note fields, or the frozen labels of an existing note). */
  labels: readonly string[];
  initialValues?: readonly string[];
  submitLabel?: string;
  pending?: boolean;
  /** Error to show inside the sheet (the input is kept). */
  error?: string | null;
  onCancel: () => void;
  /** `null` when the user confirmed "Valider sans note". */
  onSubmit: (note: Note | null) => void;
}

/** Asks the note fields when validating an item. Every field may stay empty. */
export function NoteSheet(props: NoteSheetProps) {
  if (!props.open) return null;
  return <NoteSheetContent {...props} />;
}

function NoteSheetContent({
  title,
  labels,
  initialValues = [],
  submitLabel = 'Valider',
  pending = false,
  error,
  onCancel,
  onSubmit,
}: NoteSheetProps) {
  const formId = useId();
  const [values, setValues] = useState<string[]>(() =>
    labels.map((_, i) => initialValues[i] ?? ''),
  );
  const [confirmEmpty, setConfirmEmpty] = useState(false);

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    if (isNoteEmpty(values)) setConfirmEmpty(true);
    else onSubmit(buildNote(labels, values));
  }

  return (
    <>
      <BottomSheet
        open
        onClose={onCancel}
        title={title}
        footer={
          <>
            <Button onClick={onCancel}>Annuler</Button>
            <Button type="submit" form={formId} variant="primary" pending={pending}>
              {submitLabel}
            </Button>
          </>
        }
      >
        <form id={formId} noValidate onSubmit={handleSubmit} className={styles.noteForm}>
          {labels.map((label, index) => (
            <TextArea
              key={`${index}-${label}`}
              label={label}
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
      <ConfirmDialog
        open={confirmEmpty}
        title="Valider sans note ?"
        message="Tous les champs sont vides. Tu pourras ajouter une note plus tard."
        confirmLabel="Valider sans note"
        onConfirm={() => {
          setConfirmEmpty(false);
          onSubmit(null);
        }}
        onCancel={() => setConfirmEmpty(false)}
      />
    </>
  );
}
