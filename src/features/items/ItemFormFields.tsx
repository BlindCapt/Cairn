import {
  Button,
  ChevronDownIcon,
  ChevronUpIcon,
  CloseIcon,
  DurationField,
  IconButton,
  SegmentedControl,
  TextField,
} from '@/shared/ui';
import {
  LABEL_MAX,
  moveInList,
  NOTE_FIELD_MAX,
  NOTE_FIELDS_MAX,
  type ItemFormErrors,
  type ItemFormValues,
  type ItemType,
  type ValidationMode,
} from './domain';
import styles from './ItemForm.module.css';

export interface ItemFormFieldsProps {
  values: ItemFormValues;
  onChange: (values: ItemFormValues) => void;
  /** Shown next to each field (only after a first submit attempt). */
  errors: ItemFormErrors;
  /** Why the type cannot change (history, or still checking); null when it can. */
  typeLockReason: string | null;
  /** Soft warning under the label (duplicate name). */
  labelWarning?: string;
  /** Puts the focus on the label when the form opens. */
  autoFocusLabel?: boolean;
}

const TYPE_OPTIONS = [
  { value: 'task', label: 'Tâche' },
  { value: 'block', label: 'Bloc' },
] as const;

const VALIDATION_OPTIONS = [
  { value: 'simple', label: 'Cocher suffit' },
  { value: 'note', label: 'Demander une note' },
] as const;

/** The fields shared by every item form (library, and "new item" from a profile). */
export function ItemFormFields({
  values,
  onChange,
  errors,
  typeLockReason,
  labelWarning,
  autoFocusLabel = false,
}: ItemFormFieldsProps) {
  const set = (patch: Partial<ItemFormValues>) => onChange({ ...values, ...patch });
  const setField = (index: number, text: string) =>
    set({ noteFields: values.noteFields.map((field, i) => (i === index ? text : field)) });

  return (
    <div className={styles.fields}>
      <TextField
        label="Libellé"
        value={values.label}
        maxLength={LABEL_MAX}
        autoComplete="off"
        error={errors.label}
        hint={labelWarning}
        data-autofocus={autoFocusLabel || undefined}
        onChange={(event) => set({ label: event.target.value })}
      />

      <div className={styles.group}>
        <SegmentedControl
          label="Type"
          options={TYPE_OPTIONS}
          value={values.type}
          disabled={typeLockReason !== null}
          onChange={(type: ItemType) => set({ type })}
        />
        <p className={styles.hint}>
          {typeLockReason ??
            (values.type === 'task'
              ? 'Une tâche se coche.'
              : 'Un bloc se démarre, avec un chrono.')}
        </p>
      </div>

      {values.type === 'block' && (
        <DurationField
          label="Durée indicative (facultative)"
          value={values.durationMin}
          error={errors.durationMin}
          hint="Un simple repère : pas d’alarme ni de compte à rebours."
          onChange={(durationMin) => set({ durationMin })}
        />
      )}

      <SegmentedControl
        label="Validation"
        options={VALIDATION_OPTIONS}
        value={values.validation}
        onChange={(validation: ValidationMode) => set({ validation })}
      />

      {values.validation === 'note' && (
        <fieldset className={styles.noteFields}>
          <legend className={styles.legend}>Champs de note</legend>
          <p className={styles.hint}>
            Demandés au moment de valider. Exemple : « Ce qui a marché », « Où j’en suis ».
          </p>
          {errors.noteFields && <p className={styles.error}>{errors.noteFields}</p>}
          <ol className={styles.noteList} role="list">
            {values.noteFields.map((field, index) => {
              const position = index + 1;
              return (
                // Fields have no stable id: the index is the identity, and moving swaps the values.
                <li key={index} className={styles.noteRow}>
                  <div className={styles.noteInput}>
                    <TextField
                      label={`Champ ${position}`}
                      value={field}
                      maxLength={NOTE_FIELD_MAX}
                      autoComplete="off"
                      error={errors.noteFieldItems?.[index]}
                      onChange={(event) => setField(index, event.target.value)}
                    />
                  </div>
                  <div className={styles.noteActions}>
                    <IconButton
                      label={`Monter le champ ${position}`}
                      icon={<ChevronUpIcon />}
                      disabled={index === 0}
                      onClick={() => set({ noteFields: moveInList(values.noteFields, index, -1) })}
                    />
                    <IconButton
                      label={`Descendre le champ ${position}`}
                      icon={<ChevronDownIcon />}
                      disabled={index === values.noteFields.length - 1}
                      onClick={() => set({ noteFields: moveInList(values.noteFields, index, 1) })}
                    />
                    <IconButton
                      label={`Retirer le champ ${position}`}
                      icon={<CloseIcon />}
                      onClick={() =>
                        set({ noteFields: values.noteFields.filter((_, i) => i !== index) })
                      }
                    />
                  </div>
                </li>
              );
            })}
          </ol>
          <Button
            variant="quiet"
            disabled={values.noteFields.length >= NOTE_FIELDS_MAX}
            onClick={() => set({ noteFields: [...values.noteFields, ''] })}
          >
            Ajouter un champ
          </Button>
          {values.noteFields.length >= NOTE_FIELDS_MAX && (
            <p className={styles.hint}>{NOTE_FIELDS_MAX} champs au maximum.</p>
          )}
        </fieldset>
      )}
    </div>
  );
}
