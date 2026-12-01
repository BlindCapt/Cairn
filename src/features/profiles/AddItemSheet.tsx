import { useId, useState, type FormEvent } from 'react';
import {
  activeItems,
  emptyItemForm,
  formToItemFields,
  hasErrors,
  itemDetails,
  ItemFormFields,
  typeLabel,
  useCreateItem,
  validateItemForm,
  type Item,
  type ItemFormValues,
} from '@/features/items';
import { toUserMessage } from '@/shared/lib/errors';
import { BottomSheet, Button, SegmentedControl, TextField, useToast } from '@/shared/ui';
import { CUE_MAX, nextPosition, normalizeCue, type ItemLevel, type ProfileItem } from './domain';
import { useAddProfileItem } from './hooks';
import styles from './ProfileEditPage.module.css';

type Tab = 'library' | 'new';

const TAB_OPTIONS = [
  { value: 'library', label: 'Depuis la bibliothèque' },
  { value: 'new', label: 'Nouvel item' },
] as const;

const LEVEL_OPTIONS = [
  { value: 'minimum', label: 'Minimum' },
  { value: 'bonus', label: 'Bonus' },
] as const;

interface AddItemSheetProps {
  open: boolean;
  profileId: string;
  /** Every link of this profile (archived items included), for positions and filtering. */
  profileLinks: readonly ProfileItem[];
  items: readonly Item[];
  onClose: () => void;
}

export function AddItemSheet(props: AddItemSheetProps) {
  if (!props.open) return null;
  return <AddItemSheetContent {...props} />;
}

function AddItemSheetContent({ profileId, profileLinks, items, onClose }: AddItemSheetProps) {
  const [tab, setTab] = useState<Tab>(() => (activeItems(items).length > 0 ? 'library' : 'new'));
  const formId = useId();
  const addLink = useAddProfileItem();
  const createItem = useCreateItem();
  const { showToast } = useToast();

  const [values, setValues] = useState<ItemFormValues>(emptyItemForm);
  const [level, setLevel] = useState<ItemLevel>('bonus');
  const [cue, setCue] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [pendingId, setPendingId] = useState<string | null>(null);

  const linkedIds = new Set(profileLinks.map((link) => link.item_id));
  const available = activeItems(items).filter((item) => !linkedIds.has(item.id));
  const errors = submitted ? validateItemForm(values) : {};
  const creating = createItem.isPending || addLink.isPending;

  function addFromLibrary(item: Item) {
    setPendingId(item.id);
    addLink.mutate(
      {
        profile_id: profileId,
        item_id: item.id,
        level: 'bonus',
        position: nextPosition(profileLinks),
        cue: null,
      },
      {
        onSuccess: () => showToast({ message: `« ${item.label} » ajouté en bonus` }),
        onError: (error) => showToast({ message: toUserMessage(error) }),
        onSettled: () => setPendingId(null),
      },
    );
  }

  async function handleCreate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (creating) return;
    setSubmitted(true);
    if (hasErrors(validateItemForm(values))) return;
    setSaveError(null);
    let item: Item;
    try {
      item = await createItem.mutateAsync(formToItemFields(values));
    } catch (error) {
      setSaveError(toUserMessage(error));
      return;
    }
    try {
      await addLink.mutateAsync({
        profile_id: profileId,
        item_id: item.id,
        level,
        position: nextPosition(profileLinks),
        cue: normalizeCue(cue),
      });
    } catch (error) {
      setSaveError(
        `« ${item.label} » a été créé dans la bibliothèque, mais pas ajouté au profil. Ajoute-le depuis l’onglet « Depuis la bibliothèque ». ${toUserMessage(error)}`,
      );
      setTab('library');
      return;
    }
    showToast({ message: `« ${item.label} » créé et ajouté au profil` });
    onClose();
  }

  return (
    <BottomSheet
      open
      onClose={onClose}
      title="Ajouter un item à ce profil"
      footer={
        tab === 'library' ? (
          <Button onClick={onClose}>Fermer</Button>
        ) : (
          <>
            <Button onClick={onClose}>Annuler</Button>
            <Button type="submit" form={formId} variant="primary" pending={creating}>
              Créer et ajouter
            </Button>
          </>
        )
      }
    >
      <div className={styles.sheetBody}>
        <SegmentedControl
          label="Ajouter"
          hideLabel
          options={TAB_OPTIONS}
          value={tab}
          onChange={setTab}
        />

        {saveError && (
          <p className={styles.formError} role="alert">
            {saveError}
          </p>
        )}

        {tab === 'library' ? (
          <>
            <p className={styles.muted}>
              Ajouté en bonus, sans repère. Tu règles ensuite son niveau et son repère pour ce
              profil.
            </p>
            {available.length === 0 ? (
              <p className={styles.muted}>
                {activeItems(items).length === 0
                  ? 'Ta bibliothèque est vide : crée ton premier item avec « Nouvel item ».'
                  : 'Tous tes items sont déjà dans ce profil.'}
              </p>
            ) : (
              <ul className={styles.libraryList} role="list" aria-label="Bibliothèque">
                {available.map((item) => (
                  <li key={item.id} className={styles.libraryRow}>
                    <span className={styles.libraryText}>
                      <span className={styles.itemLabel}>{item.label}</span>
                      <span className={styles.muted}>
                        {[typeLabel(item.type), ...itemDetails(item)].join(' · ')}
                      </span>
                    </span>
                    <Button
                      onClick={() => addFromLibrary(item)}
                      pending={pendingId === item.id}
                      aria-label={`Ajouter « ${item.label} »`}
                    >
                      Ajouter
                    </Button>
                  </li>
                ))}
              </ul>
            )}
          </>
        ) : (
          <form id={formId} noValidate onSubmit={handleCreate} className={styles.sheetBody}>
            <ItemFormFields
              values={values}
              onChange={setValues}
              errors={errors}
              typeLockReason={null}
              autoFocusLabel
            />
            <SegmentedControl
              label="Niveau dans ce profil"
              options={LEVEL_OPTIONS}
              value={level}
              onChange={setLevel}
            />
            <TextField
              label="Repère dans ce profil (facultatif)"
              placeholder="après le déjeuner"
              value={cue}
              maxLength={CUE_MAX}
              autoComplete="off"
              onChange={(event) => setCue(event.target.value)}
            />
          </form>
        )}
      </div>
    </BottomSheet>
  );
}
