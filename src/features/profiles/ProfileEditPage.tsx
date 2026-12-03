import { useState, type FormEvent } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { ItemFormSheet, type Item } from '@/features/items';
import { toUserMessage } from '@/shared/lib/errors';
import { plural } from '@/shared/lib/plural';
import { dataPalette } from '@/shared/styles/palette';
import {
  Button,
  Card,
  ColorPicker,
  ConfirmDialog,
  EmptyState,
  ErrorState,
  PlusIcon,
  Skeleton,
  TextField,
  useToast,
} from '@/shared/ui';
import { AddItemSheet } from './AddItemSheet';
import {
  computeMove,
  daysUsingProfile,
  deleteProfileWeekMessage,
  findDuplicateProfileName,
  profileCounts,
  profileLinks,
  PROFILE_NAME_MAX,
  validateProfileName,
  type DayProfile,
} from './domain';
import {
  useAddProfileItem,
  useDeleteProfile,
  useMoveProfileItem,
  useRemoveProfileItem,
  useUpdateProfile,
  useUpdateProfileItem,
} from './hooks';
import styles from './ProfileEditPage.module.css';
import { ProfileItemRow } from './ProfileItemRow';
import { useProfilesData, type ProfilesData } from './useProfilesData';

/** Edit one day profile: name, color, items with their level, cue and order. */
export function ProfileEditPage() {
  const { profileId = '' } = useParams();
  const { data, error, isPending, isRefetching, refetch } = useProfilesData();

  if (isPending) return <Skeleton lines={5} label="Chargement du profil…" />;
  if (!data) {
    return <ErrorState message={toUserMessage(error)} onRetry={refetch} retrying={isRefetching} />;
  }
  const profile = data.profiles.find((p) => p.id === profileId);
  if (!profile) {
    return (
      <EmptyState
        title="Ce profil n’existe plus"
        description="Il a peut-être été supprimé depuis un autre appareil."
        action={
          <Link to=".." relative="path">
            Retour aux profils
          </Link>
        }
      />
    );
  }
  return <ProfileEditor key={profile.id} profile={profile} data={data} />;
}

function ProfileEditor({ profile, data }: { profile: DayProfile; data: ProfilesData }) {
  const navigate = useNavigate();
  const { showToast } = useToast();
  const [adding, setAdding] = useState(false);
  const [editingItem, setEditingItem] = useState<Item | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);

  const updateLink = useUpdateProfileItem();
  const moveLink = useMoveProfileItem();
  const removeLink = useRemoveProfileItem();
  const addLink = useAddProfileItem();
  const deleteProfile = useDeleteProfile();

  const links = profileLinks(data.links, profile.id, data.itemsById, true);
  const counts = profileCounts(data.links, profile.id, data.itemsById);
  const days = daysUsingProfile(data.week, profile.id);
  const onError = (error: unknown) => showToast({ message: toUserMessage(error) });

  function remove(index: number) {
    const link = links[index];
    const item = link && data.itemsById.get(link.item_id);
    if (!link || !item) return;
    removeLink.mutate(link.id, {
      onError,
      onSuccess: () =>
        showToast({
          message: `« ${item.label} » retiré du profil`,
          action: {
            label: 'Annuler',
            onClick: () =>
              addLink.mutate(
                {
                  profile_id: link.profile_id,
                  item_id: link.item_id,
                  level: link.level,
                  position: link.position,
                  cue: link.cue,
                },
                { onError },
              ),
          },
        }),
    });
  }

  async function handleDelete() {
    try {
      await deleteProfile.mutateAsync(profile.id);
    } catch (error) {
      setConfirmDelete(false);
      onError(error);
      return;
    }
    showToast({ message: `Profil « ${profile.name} » supprimé` });
    navigate('..', { relative: 'path' });
  }

  return (
    <>
      <NameAndColorCard profile={profile} profiles={data.profiles} />

      <section aria-labelledby="profile-items" className={styles.section}>
        <div className={styles.toolbar}>
          <div>
            <h2 id="profile-items" className={styles.sectionTitle}>
              Items de la journée
            </h2>
            <p className={styles.muted}>
              {counts.minimum === 0
                ? 'Rien dans la journée minimum'
                : `${plural(counts.minimum, 'item')} dans la journée minimum`}
            </p>
          </div>
          <Button variant="primary" onClick={() => setAdding(true)}>
            <PlusIcon /> Ajouter
          </Button>
        </div>

        {links.length === 0 ? (
          <EmptyState
            title="Ce profil est vide"
            description="Ajoute des items depuis ta bibliothèque, ou crée-en un nouveau. Un profil vide reste possible : Aujourd’hui sera simplement vide ce jour-là."
          />
        ) : (
          <ol className={styles.itemList} role="list" aria-label="Items du profil">
            {links.map((link, index) => {
              const item = data.itemsById.get(link.item_id);
              if (!item) return null;
              return (
                <ProfileItemRow
                  key={`${link.id}:${link.cue ?? ''}`}
                  link={link}
                  item={item}
                  isFirst={index === 0}
                  isLast={index === links.length - 1}
                  onLevelChange={(level) =>
                    updateLink.mutate({ id: link.id, fields: { level } }, { onError })
                  }
                  onCueChange={(cue) =>
                    updateLink.mutate({ id: link.id, fields: { cue } }, { onError })
                  }
                  onMove={(offset) => {
                    const updates = computeMove(links, index, offset);
                    if (updates.length > 0) moveLink.mutate(updates, { onError });
                  }}
                  onRemove={() => remove(index)}
                  onEditItem={() => setEditingItem(item)}
                />
              );
            })}
          </ol>
        )}
      </section>

      <Card as="section" aria-labelledby="profile-danger" className={styles.section}>
        <h2 id="profile-danger" className={styles.sectionTitle}>
          Supprimer ce profil
        </h2>
        <p className={styles.muted}>
          Les items restent dans ta bibliothèque. {deleteProfileWeekMessage(days)}
        </p>
        <div>
          <Button variant="danger" onClick={() => setConfirmDelete(true)}>
            Supprimer ce profil
          </Button>
        </div>
      </Card>

      <AddItemSheet
        open={adding}
        profileId={profile.id}
        profileLinks={links}
        items={data.items}
        onClose={() => setAdding(false)}
      />
      <ItemFormSheet
        open={editingItem !== null}
        item={editingItem ?? undefined}
        items={data.items}
        onClose={() => setEditingItem(null)}
      />
      <ConfirmDialog
        open={confirmDelete}
        title={`Supprimer « ${profile.name} » ?`}
        message={`Ses réglages (niveaux, repères, ordre) seront supprimés ; les items restent dans ta bibliothèque. ${deleteProfileWeekMessage(days)}`}
        confirmLabel="Supprimer"
        tone="danger"
        pending={deleteProfile.isPending}
        onConfirm={() => void handleDelete()}
        onCancel={() => setConfirmDelete(false)}
      />
    </>
  );
}

function NameAndColorCard({
  profile,
  profiles,
}: {
  profile: DayProfile;
  profiles: readonly DayProfile[];
}) {
  const [name, setName] = useState(profile.name);
  const [color, setColor] = useState(profile.color);
  const [submitted, setSubmitted] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const update = useUpdateProfile();
  const { showToast } = useToast();

  const normalized = name.trim().replace(/\s+/g, ' ');
  const changed =
    normalized !== profile.name || color.toLowerCase() !== profile.color.toLowerCase();
  const nameError = submitted ? validateProfileName(name) : undefined;
  const duplicate = findDuplicateProfileName(profiles, name, profile.id);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitted(true);
    if (validateProfileName(name) || !changed) return;
    setSaveError(null);
    try {
      await update.mutateAsync({ id: profile.id, fields: { name: normalized, color } });
      setName(normalized);
      showToast({ message: 'Profil enregistré' });
    } catch (error) {
      setSaveError(toUserMessage(error));
    }
  }

  return (
    <Card as="section" aria-label="Nom et couleur">
      <form noValidate onSubmit={handleSubmit} className={styles.form}>
        <TextField
          label="Nom du profil"
          value={name}
          maxLength={PROFILE_NAME_MAX}
          autoComplete="off"
          error={nameError}
          hint={duplicate ? 'Un autre profil porte déjà ce nom.' : undefined}
          onChange={(event) => setName(event.target.value)}
        />
        <ColorPicker label="Couleur" options={dataPalette} value={color} onChange={setColor} />
        {saveError && (
          <p className={styles.formError} role="alert">
            {saveError}
          </p>
        )}
        <div>
          <Button type="submit" variant="primary" disabled={!changed} pending={update.isPending}>
            Enregistrer
          </Button>
        </div>
      </form>
    </Card>
  );
}
