import { useId, useState, type FormEvent } from 'react';
import { toUserMessage } from '@/shared/lib/errors';
import { dataPalette } from '@/shared/styles/palette';
import { BottomSheet, Button, Checkbox, ColorPicker, TextField, useToast } from '@/shared/ui';
import {
  findDuplicateProfileName,
  nextPosition,
  PROFILE_NAME_MAX,
  validateProfileName,
  WEEKDAYS,
  type DayProfile,
} from './domain';
import { useCreateProfile, useSetWeekdays } from './hooks';
import styles from './ProfilesPage.module.css';

interface ProfileCreateSheetProps {
  open: boolean;
  profiles: readonly DayProfile[];
  /** Offer "use it every day" (first profile, empty week schedule). */
  offerEveryDay: boolean;
  onClose: () => void;
  onCreated: (profile: DayProfile) => void;
}

/** The first palette color no profile uses yet (or the first one). */
function firstFreeColor(profiles: readonly DayProfile[]): string {
  const used = new Set(profiles.map((profile) => profile.color.toLowerCase()));
  return (dataPalette.find((c) => !used.has(c.value.toLowerCase())) ?? dataPalette[0]).value;
}

export function ProfileCreateSheet(props: ProfileCreateSheetProps) {
  if (!props.open) return null;
  return <ProfileCreateSheetContent {...props} />;
}

function ProfileCreateSheetContent({
  profiles,
  offerEveryDay,
  onClose,
  onCreated,
}: ProfileCreateSheetProps) {
  const formId = useId();
  const [name, setName] = useState('');
  const [color, setColor] = useState(() => firstFreeColor(profiles));
  const [everyDay, setEveryDay] = useState(offerEveryDay);
  const [submitted, setSubmitted] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const create = useCreateProfile();
  const setWeekdays = useSetWeekdays();
  const { showToast } = useToast();

  const nameError = submitted ? validateProfileName(name) : undefined;
  const duplicate = findDuplicateProfileName(profiles, name);
  const saving = create.isPending || setWeekdays.isPending;

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (saving) return;
    setSubmitted(true);
    if (validateProfileName(name)) return;
    setSaveError(null);
    let profile: DayProfile;
    try {
      profile = await create.mutateAsync({
        name: name.trim().replace(/\s+/g, ' '),
        color,
        position: nextPosition(profiles),
      });
    } catch (error) {
      setSaveError(toUserMessage(error));
      return;
    }
    if (offerEveryDay && everyDay) {
      try {
        await setWeekdays.mutateAsync({
          weekdays: WEEKDAYS.map((day) => day.weekday),
          profileId: profile.id,
        });
      } catch (error) {
        showToast({
          message: `Profil créé, mais la semaine type n’a pas été enregistrée. ${toUserMessage(error)}`,
        });
        onCreated(profile);
        return;
      }
    }
    showToast({ message: 'Profil créé' });
    onCreated(profile);
  }

  return (
    <BottomSheet
      open
      onClose={onClose}
      title="Nouveau profil"
      footer={
        <>
          <Button onClick={onClose}>Annuler</Button>
          <Button type="submit" form={formId} variant="primary" pending={saving}>
            Créer
          </Button>
        </>
      }
    >
      <form id={formId} noValidate onSubmit={handleSubmit} className={styles.form}>
        <TextField
          label="Nom du profil"
          value={name}
          maxLength={PROFILE_NAME_MAX}
          autoComplete="off"
          placeholder="Semaine, Week-end, Jour calme…"
          error={nameError}
          hint={
            duplicate
              ? 'Un profil porte déjà ce nom. Tu peux quand même créer celui-ci.'
              : undefined
          }
          data-autofocus
          onChange={(event) => setName(event.target.value)}
        />
        <ColorPicker label="Couleur" options={dataPalette} value={color} onChange={setColor} />
        {offerEveryDay && (
          <Checkbox
            label="Utiliser ce profil tous les jours"
            description="Tu pourras changer la semaine type ensuite."
            checked={everyDay}
            onChange={(event) => setEveryDay(event.target.checked)}
          />
        )}
        {saveError && (
          <p className={styles.formError} role="alert">
            {saveError}
          </p>
        )}
      </form>
    </BottomSheet>
  );
}
