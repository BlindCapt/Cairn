import { useState, type FormEvent } from 'react';
import { useToday } from '@/shared/hooks';
import { toUserMessage } from '@/shared/lib/errors';
import { Button, TextField } from '@/shared/ui';
import { CAPTURE_MAX, validateCaptureText } from './domain';
import { useCreateCapture } from './hooks';
import styles from './Capture.module.css';

interface CaptureInputProps {
  /** Called after a capture is saved (the field is then emptied). */
  onAdded?: () => void;
  autoFocus?: boolean;
}

/**
 * Note something in 2 seconds. Enter adds it. On failure (offline…) the text stays in the
 * field with a calm message, so nothing is lost.
 */
export function CaptureInput({ onAdded, autoFocus = false }: CaptureInputProps) {
  const today = useToday();
  const create = useCreateCapture(today);
  const [text, setText] = useState('');
  const [error, setError] = useState<string | null>(null);
  const valid = validateCaptureText(text).ok;

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const result = validateCaptureText(text);
    if (!result.ok || create.isPending) return;
    setError(null);
    try {
      await create.mutateAsync(result.text);
      setText('');
      onAdded?.();
    } catch (submitError) {
      setError(toUserMessage(submitError));
    }
  }

  return (
    <form noValidate onSubmit={handleSubmit} className={styles.inputForm}>
      <div className={styles.inputRow}>
        <div className={styles.inputField}>
          <TextField
            label="Noter un truc"
            placeholder="Noter un truc… (Entrée pour ajouter)"
            value={text}
            maxLength={CAPTURE_MAX}
            showCount
            autoComplete="off"
            enterKeyHint="done"
            error={error ?? undefined}
            data-autofocus={autoFocus || undefined}
            onChange={(event) => setText(event.target.value)}
          />
        </div>
        <Button type="submit" variant="primary" disabled={!valid} pending={create.isPending}>
          Ajouter
        </Button>
      </div>
    </form>
  );
}
