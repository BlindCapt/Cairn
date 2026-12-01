import { useId, useState, type FormEvent } from 'react';
import { toUserMessage } from '@/shared/lib/errors';
import { BottomSheet, Button, TextArea, TextField } from '@/shared/ui';
import {
  CAPTURE_MAX,
  dateShortcuts,
  isPlannableDay,
  validateCaptureText,
  type Capture,
} from './domain';
import styles from './Capture.module.css';

/** Choose a date: tomorrow, the next days, or any date from today on (past dates refused). */
export function DateSheet({
  capture,
  today,
  onClose,
  onChoose,
}: {
  capture: Capture | null;
  today: string;
  onClose: () => void;
  onChoose: (capture: Capture, day: string) => void;
}) {
  const formId = useId();
  const [day, setDay] = useState('');
  const [error, setError] = useState<string | null>(null);
  if (!capture) return null;

  function choose(value: string) {
    if (!capture) return;
    if (!isPlannableDay(value, today)) {
      setError('Choisis une date à partir d’aujourd’hui.');
      return;
    }
    onChoose(capture, value);
  }

  return (
    <BottomSheet
      open
      onClose={onClose}
      title="Choisir une date"
      footer={
        <>
          <Button onClick={onClose}>Annuler</Button>
          <Button type="submit" form={formId} variant="primary" disabled={day === ''}>
            Valider
          </Button>
        </>
      }
    >
      <div className={styles.sheetBody}>
        <p className={styles.rowText}>{capture.text}</p>
        <div className={styles.shortcuts}>
          {dateShortcuts(today).map((shortcut) => (
            <Button key={shortcut.day} onClick={() => choose(shortcut.day)}>
              {shortcut.label}
            </Button>
          ))}
        </div>
        <form
          id={formId}
          noValidate
          onSubmit={(event: FormEvent<HTMLFormElement>) => {
            event.preventDefault();
            choose(day);
          }}
        >
          <TextField
            label="Autre date"
            type="date"
            min={today}
            value={day}
            error={error ?? undefined}
            className={styles.dateInput}
            onChange={(event) => {
              setDay(event.target.value);
              setError(null);
            }}
          />
        </form>
      </div>
    </BottomSheet>
  );
}

/** Edit the text of a capture (waits for the server, keeps the input on failure). */
export function EditSheet({
  capture,
  onClose,
  onSave,
}: {
  capture: Capture | null;
  onClose: () => void;
  onSave: (capture: Capture, text: string) => Promise<unknown>;
}) {
  if (!capture) return null;
  return <EditSheetContent capture={capture} onClose={onClose} onSave={onSave} />;
}

function EditSheetContent({
  capture,
  onClose,
  onSave,
}: {
  capture: Capture;
  onClose: () => void;
  onSave: (capture: Capture, text: string) => Promise<unknown>;
}) {
  const formId = useId();
  const [text, setText] = useState(capture.text);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const validation = validateCaptureText(text);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!validation.ok) {
      setError(validation.error);
      return;
    }
    setSaving(true);
    setError(null);
    try {
      await onSave(capture, validation.text);
      onClose();
    } catch (saveError) {
      setError(toUserMessage(saveError));
      setSaving(false);
    }
  }

  return (
    <BottomSheet
      open
      onClose={onClose}
      title="Modifier la capture"
      footer={
        <>
          <Button onClick={onClose}>Annuler</Button>
          <Button type="submit" form={formId} variant="primary" pending={saving}>
            Enregistrer
          </Button>
        </>
      }
    >
      <form id={formId} noValidate onSubmit={handleSubmit}>
        <TextArea
          label="Texte"
          rows={3}
          value={text}
          maxLength={CAPTURE_MAX}
          showCount
          error={error ?? undefined}
          data-autofocus
          onChange={(event) => setText(event.target.value)}
        />
      </form>
    </BottomSheet>
  );
}

/** Less frequent actions of a capture: edit, delete. */
export function MoreSheet({
  capture,
  onClose,
  onEdit,
  onDelete,
}: {
  capture: Capture | null;
  onClose: () => void;
  onEdit: (capture: Capture) => void;
  onDelete: (capture: Capture) => void;
}) {
  if (!capture) return null;
  return (
    <BottomSheet open onClose={onClose} title="Actions">
      <div className={styles.sheetBody}>
        <p className={styles.rowText}>{capture.text}</p>
        <Button fullWidth onClick={() => onEdit(capture)}>
          Modifier
        </Button>
        <Button fullWidth variant="danger" onClick={() => onDelete(capture)}>
          Supprimer
        </Button>
      </div>
    </BottomSheet>
  );
}
