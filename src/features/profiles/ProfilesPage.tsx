import { useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { toUserMessage } from '@/shared/lib/errors';
import { Button, EmptyState, ErrorState, PlusIcon, Skeleton } from '@/shared/ui';
import { profileCounts, profileSummary } from './domain';
import { ProfileCreateSheet } from './ProfileCreateSheet';
import styles from './ProfilesPage.module.css';
import { useProfilesData } from './useProfilesData';
import { WeekScheduleCard } from './WeekScheduleCard';

/** Day profiles and the typical week. */
export function ProfilesPage() {
  const { data, error, isPending, isRefetching, refetch } = useProfilesData();
  const [creating, setCreating] = useState(false);
  const navigate = useNavigate();

  if (isPending) return <Skeleton lines={4} label="Chargement des profils…" />;
  if (!data) {
    return <ErrorState message={toUserMessage(error)} onRetry={refetch} retrying={isRefetching} />;
  }

  const { profiles, links, week, itemsById } = data;
  const openCreate = () => setCreating(true);

  return (
    <>
      <section aria-labelledby="my-profiles" className={styles.section}>
        <div className={styles.toolbar}>
          <h2 id="my-profiles" className={styles.sectionTitle}>
            Mes profils de journée
          </h2>
          {profiles.length > 0 && (
            <Button variant="primary" onClick={openCreate}>
              <PlusIcon /> Nouveau
            </Button>
          )}
        </div>
        {profiles.length === 0 ? (
          <EmptyState
            title="Aucun profil de journée"
            description="Un profil rassemble les items d’un type de journée, avec ce qui compte dans la journée minimum et ce qui est en bonus."
            action={
              <Button variant="primary" onClick={openCreate}>
                <PlusIcon /> Créer un profil
              </Button>
            }
          />
        ) : (
          <ul className={styles.list} role="list" aria-label="Profils">
            {profiles.map((profile) => (
              <li key={profile.id}>
                <Link to={profile.id} relative="path" className={styles.profileRow}>
                  {/* The profile color is user data, not a design value. */}
                  <span
                    className={styles.colorBar}
                    style={{ backgroundColor: profile.color }}
                    aria-hidden="true"
                  />
                  <span className={styles.profileText}>
                    <span className={styles.profileName}>{profile.name}</span>
                    <span className={styles.muted}>
                      {profileSummary(profileCounts(links, profile.id, itemsById))}
                    </span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>

      <WeekScheduleCard profiles={profiles} week={week} />

      <ProfileCreateSheet
        open={creating}
        profiles={profiles}
        offerEveryDay={profiles.length === 0 && week.length === 0}
        onClose={() => setCreating(false)}
        onCreated={(profile) => {
          setCreating(false);
          navigate(profile.id, { relative: 'path' });
        }}
      />
    </>
  );
}
