import { Link } from 'react-router';
import { BlockCarousel, StaleBlockBanner, type CarouselBlock } from '@/features/blocks';
import { JustTodaySection } from '@/features/capture';
import { useItems } from '@/features/items';
import { SetupGuide } from '@/features/profiles';
import { useToday } from '@/shared/hooks';
import { capitalize, formatLongDate } from '@/shared/lib/dates';
import { toUserMessage } from '@/shared/lib/errors';
import { EmptyState, ErrorState, Skeleton } from '@/shared/ui';
import type { TodayTask } from './domain';
import { useCheckItem, useTodayView, useUncheckItem, useUpdateCheckNote } from './hooks';
import { MinimumGauge } from './MinimumGauge';
import { TaskRow } from './TaskRow';
import styles from './Today.module.css';

export function TodayPage() {
  return (
    <SetupGuide>
      <TodayContent />
    </SetupGuide>
  );
}

function TodayContent() {
  const day = useToday();
  const { view, error, isPending, isRefetching, refetch } = useTodayView(day);
  const check = useCheckItem(day);
  const uncheck = useUncheckItem(day);
  const updateNote = useUpdateCheckNote(day);
  const items = useItems();
  const itemsById = new Map((items.data ?? []).map((item) => [item.id, item]));
  // Shown whatever today's profile: a block left running on an earlier day.
  const banner = <StaleBlockBanner today={day} itemsById={itemsById} />;
  // One-off tasks stay usable whatever the profile (or without one).
  const justToday = <JustTodaySection today={day} />;

  const date = <p className={styles.date}>{capitalize(formatLongDate(day, day))}</p>;

  if (isPending) {
    return (
      <>
        {date}
        {banner}
        <Skeleton lines={4} label="Chargement de la journée…" />
      </>
    );
  }
  if (!view) {
    return (
      <>
        {date}
        {banner}
        <ErrorState message={toUserMessage(error)} onRetry={refetch} retrying={isRefetching} />
      </>
    );
  }

  if (view.kind === 'no-profile') {
    return (
      <>
        {date}
        {banner}
        <EmptyState
          title="Pas de profil prévu aujourd’hui"
          description="Assigne un profil à ce jour dans la semaine type : ta journée minimum s’affichera ici."
          action={<Link to="/profiles">Régler la semaine type</Link>}
        />
        {justToday}
      </>
    );
  }

  const { profile, minimumTasks, bonusTasks, minimumBlocks, bonusBlocks, gauge } = view;
  const blocks: CarouselBlock[] = [...minimumBlocks, ...bonusBlocks]
    .sort((a, b) => a.link.position - b.link.position)
    .map((block) => ({ item: block.item, level: block.link.level, session: block.session }));
  const isEmpty =
    minimumTasks.length + bonusTasks.length + minimumBlocks.length + bonusBlocks.length === 0;

  const renderTasks = (tasks: TodayTask[], label: string) => (
    <ul className={styles.tasks} role="list" aria-label={label}>
      {tasks.map((task) => (
        <TaskRow
          key={task.item.id}
          task={task}
          onCheck={(note) => check.mutateAsync({ itemId: task.item.id, note })}
          onUncheck={() => uncheck.mutateAsync(task.item.id)}
          onNoteChange={(note) => updateNote.mutateAsync({ itemId: task.item.id, note })}
        />
      ))}
    </ul>
  );

  return (
    <>
      <div className={styles.top}>
        {date}
        <span className={styles.pill}>
          {/* The profile color is user data, not a design value. */}
          <span
            className={styles.pillDot}
            style={{ backgroundColor: profile.color }}
            aria-hidden="true"
          />
          <span className="sr-only">Profil du jour : </span>
          {profile.name}
        </span>
      </div>

      {banner}

      {blocks.length > 0 && <BlockCarousel blocks={blocks} today={day} itemsById={itemsById} />}

      {isEmpty ? (
        <EmptyState
          title={`« ${profile.name} » ne contient aucun item`}
          description="Ajoute des items à ce profil pour composer ta journée."
          action={<Link to={`/profiles/${profile.id}`}>Composer ce profil</Link>}
        />
      ) : null}
      {isEmpty ? (
        justToday
      ) : (
        <>
          {gauge.total > 0 && (
            <section aria-labelledby="minimum-day" className={styles.section}>
              <MinimumGauge gauge={gauge} />
              {minimumTasks.length > 0 && renderTasks(minimumTasks, 'Tâches minimum')}
            </section>
          )}

          {justToday}

          {bonusTasks.length > 0 && (
            <section aria-labelledby="bonus" className={styles.section}>
              <h2 id="bonus" className={styles.sectionTitle}>
                En plus, si ça vient
              </h2>
              {renderTasks(bonusTasks, 'Tâches bonus')}
            </section>
          )}
        </>
      )}
    </>
  );
}
