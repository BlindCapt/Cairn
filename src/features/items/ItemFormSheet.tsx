import { useEffect, useId, useRef, useState, type FormEvent } from 'react';
import { toUserMessage } from '@/shared/lib/errors';
import { BottomSheet, Button, useToast } from '@/shared/ui';
import {
  emptyItemForm,
  findDuplicateLabel,
  formToItemFields,
  hasErrors,
  itemToForm,
  TYPE_LOCKED_MESSAGE,
  validateItemForm,
  type Item,
  type ItemFormValues,
} from './domain';
import { useCreateItem, useItemUsage, useUpdateItem } from './hooks';
import { ItemFormFields } from './ItemFormFields';
import styles from './ItemForm.module.css';

export interface ItemFormSheetProps {
  open: boolean;
  /** The item to edit; absent to create one. */
  item?: Item;
  /** All items, to warn about a duplicate label. */
  items: readonly Item[];
  onClose: () => void;
  onArchive?: (item: Item) => void;
  onDelete?: (item: Item) => void;
}

/** Create or edit an item in a bottom sheet. */
export function ItemFormSheet(props: ItemFormSheetProps) {
  if (!props.open) return null;
  // A fresh form for each item (and for each creation).
  return <ItemFormSheetContent key={props.item?.id ?? 'new'} {...props} />;
}

function useTypeLockReason(item: Item | undefined): string | null {
  const usage = useItemUsage(item ? item.id : null);
  if (!item) return null;
  if (usage.isPending) return 'Vérification de l’historique de cet item…';
  if (usage.isError) {
    return 'Impossible de vérifier l’historique pour l’instant : le type ne peut pas changer.';
  }
  return usage.data.hasHistory ? TYPE_LOCKED_MESSAGE : null;
}

function ItemFormSheetContent({ item, items, onClose, onArchive, onDelete }: ItemFormSheetProps) {
  const formId = useId();
  const formRef = useRef<HTMLFormElement>(null);
  const [values, setValues] = useState<ItemFormValues>(() =>
    item ? itemToForm(item) : emptyItemForm(),
  );
  const [submitted, setSubmitted] = useState(false);
  const [focusRequest, setFocusRequest] = useState(0);
  const [saveError, setSaveError] = useState<string | null>(null);
  const typeLockReason = useTypeLockReason(item);
  const create = useCreateItem();
  const update = useUpdateItem();
  const { showToast } = useToast();
  const saving = create.isPending || update.isPending;

  const errors = submitted ? validateItemForm(values) : {};
  const duplicate = item ? undefined : findDuplicateLabel(items, values.label);
  const labelWarning = duplicate
    ? `Un item s’appelle déjà « ${duplicate.label} »${duplicate.archived_at ? ' (archivé)' : ''}. Tu peux quand même créer celui-ci.`
    : undefined;

  // After a refused submit, bring the first invalid field into view.
  useEffect(() => {
    if (focusRequest === 0) return;
    formRef.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus();
  }, [focusRequest]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (saving) return;
    setSubmitted(true);
    if (hasErrors(validateItemForm(values))) {
      setFocusRequest((count) => count + 1);
      return;
    }
    setSaveError(null);
    const fields = formToItemFields(values);
    try {
      if (item) {
        // The type never changes once the item has history, whatever the form says.
        await update.mutateAsync({
          id: item.id,
          fields: typeLockReason ? { ...fields, type: item.type } : fields,
        });
        showToast({ message: 'Modifications enregistrées' });
      } else {
        await create.mutateAsync(fields);
        showToast({ message: 'Item créé' });
      }
      onClose();
    } catch (error) {
      // The sheet stays open with everything typed: the user can retry.
      setSaveError(toUserMessage(error));
    }
  }

  return (
    <BottomSheet
      open
      onClose={onClose}
      title={item ? 'Modifier l’item' : 'Nouvel item'}
      footer={
        <>
          <Button onClick={onClose}>Annuler</Button>
          <Button type="submit" form={formId} variant="primary" pending={saving}>
            {item ? 'Enregistrer' : 'Créer'}
          </Button>
        </>
      }
    >
      <form id={formId} ref={formRef} noValidate onSubmit={handleSubmit}>
        {item && (
          <p className={`${styles.hint} ${styles.editHint}`}>
            La modification s’applique à tous les profils qui utilisent cet item.
          </p>
        )}
        <ItemFormFields
          values={values}
          onChange={setValues}
          errors={errors}
          typeLockReason={typeLockReason}
          labelWarning={labelWarning}
          autoFocusLabel={!item}
        />
        {saveError && (
          <p className={styles.formError} role="alert">
            {saveError}
          </p>
        )}
      </form>
      {item && (onArchive || onDelete) && (
        <div className={styles.secondaryActions}>
          {onArchive && <Button onClick={() => onArchive(item)}>Archiver</Button>}
          {onDelete && (
            <Button variant="danger" onClick={() => onDelete(item)}>
              Supprimer définitivement
            </Button>
          )}
        </div>
      )}
    </BottomSheet>
  );
}
