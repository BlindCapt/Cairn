import { toUserMessage } from '@/shared/lib/errors';
import { Card, SelectField, useToast } from '@/shared/ui';
import { WEEKDAYS, type DayProfile, type WeekScheduleRow } from './domain';
import { useSetWeekdays } from './hooks';
import styles from './ProfilesPage.module.css';

const NONE = '';

interface WeekScheduleCardProps {
  profiles: readonly DayProfile[];
  week: readonly WeekScheduleRow[];
}

/** The typical week: one profile (or none) per weekday, saved as soon as it changes. */
export function WeekScheduleCard({ profiles, week }: WeekScheduleCardProps) {
  const setWeekdays = useSetWeekdays();
  const { showToast } = useToast();
  const options = [
    { value: NONE, label: 'Aucun' },
    ...profiles.map((profile) => ({ value: profile.id, label: profile.name })),
  ];

  return (
    <Card as="section" aria-labelledby="week-schedule" className={styles.weekCard}>
      <h2 id="week-schedule" className={styles.sectionTitle}>
        Semaine type
      </h2>
      {profiles.length === 0 ? (
        <p className={styles.muted}>Crée un profil pour l’assigner aux jours de la semaine.</p>
      ) : (
        <div className={styles.weekRows}>
          {WEEKDAYS.map(({ weekday, label }) => {
            const profileId = week.find((row) => row.weekday === weekday)?.profile_id ?? NONE;
            const color = profiles.find((profile) => profile.id === profileId)?.color;
            return (
              <div key={weekday} className={styles.weekRow}>
                {/* The profile color is user data, not a design value. */}
                <span
                  className={styles.weekDot}
                  style={color ? { backgroundColor: color } : undefined}
                  aria-hidden="true"
                />
                <SelectField
                  label={label}
                  value={profileId}
                  options={options}
                  onChange={(value) =>
                    setWeekdays.mutate(
                      { weekdays: [weekday], profileId: value === NONE ? null : value },
                      { onError: (error) => showToast({ message: toUserMessage(error) }) },
                    )
                  }
                />
              </div>
            );
          })}
        </div>
      )}
    </Card>
  );
}
