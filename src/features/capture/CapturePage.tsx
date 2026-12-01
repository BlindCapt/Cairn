import { useState } from 'react';
import { useSearchParams } from 'react-router';
import { useToday } from '@/shared/hooks';
import { capitalize, formatLongDate, formatRelativeDay } from '@/shared/lib/dates';
import { toUserMessage } from '@/shared/lib/errors';
import {
  Button,
  ConfirmDialog,
  EmptyState,
  ErrorState,
  IconButton,
  MoreIcon,
  Skeleton,
  useToast,
} from '@/shared/ui';
import { CaptureInput } from './CaptureInput';
import { DateSheet, EditSheet, MoreSheet } from './CaptureSheets';
import {
  archivePatch,
  groupUpcoming,
  planPatch,
  restorePatch,
  sortInbox,
  unplanPatch,
  type Capture,
} from './domain';
import { useCaptures, useDeleteCapture, useUpdateCapture } from './hooks';
import { QuickCaptureSheet } from './QuickCaptureSheet';
import styles from './Capture.module.css';

/** "08:15" for today, "Hier" or "Lun. 30 nov." otherwise. */
function createdLabel(capture: Capture, today: string): string {
  const created = new Date(capture.created_at);
  const day = [
    created.getFullYear(),
    String(created.getMonth() + 1).padStart(2, '0'),
    String(created.getDate()).padStart(2, '0'),
  ].join('-');
  if (day !== today) return formatRelativeDay(day, today);
  return created.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
}

/** The Capture: a holding area, emptied by choosing an exit for each line. */
export function CapturePage() {
  const today = useToday();
  const captures = useCaptures(today);
  const update = useUpdateCapture(today);
  const remove = useDeleteCapture(today);
  const { showToast } = useToast();
  const [searchParams, setSearchParams] = useSearchParams();
  const [dateFor, setDateFor] = useState<Capture | null>(null);
  const [moreFor, setMoreFor] = useState<Capture | null>(null);
  const [editing, setEditing] = useState<Capture | null>(null);
  const [deleting, setDeleting] = useState<Capture | null>(null);
  const quick = searchParams.get('quick') === '1';
  const onError = (error: unknown) => showToast({ message: toUserMessage(error) });

  function change(
    capture: Capture,
    patch: Parameters<typeof update.mutate>[0]['patch'],
    message?: string,
  ) {
    update.mutate(
      { capture, patch },
      { onError, onSuccess: () => message && showToast({ message }) },
    );
  }

  function archive(capture: Capture) {
    update.mutate(
      { capture, patch: archivePatch() },
      {
        onError,
        onSuccess: () =>
          showToast({
            message: 'Capture traitée',
            action: {
              label: 'Annuler',
              onClick: () =>
                update.mutate(
                  {
                    capture: { ...capture, ...archivePatch() } as Capture,
                    patch: restorePatch(capture),
                  },
                  { onError },
                ),
            },
          }),
      },
    );
  }

  const sheets = (
    <>
      <QuickCaptureSheet open={quick} onClose={() => setSearchParams({}, { replace: true })} />
      <DateSheet
        key={dateFor?.id ?? 'none'}
        capture={dateFor}
        today={today}
        onClose={() => setDateFor(null)}
        onChoose={(capture, day) => {
          setDateFor(null);
          change(
            capture,
            planPatch(day),
            day === today ? 'Prévue pour aujourd’hui' : `Prévue pour ${formatLongDate(day, today)}`,
          );
        }}
      />
      <MoreSheet
        capture={moreFor}
        onClose={() => setMoreFor(null)}
        onEdit={(capture) => {
          setMoreFor(null);
          setEditing(capture);
        }}
        onDelete={(capture) => {
          setMoreFor(null);
          setDeleting(capture);
        }}
      />
      <EditSheet
        capture={editing}
        onClose={() => setEditing(null)}
        onSave={(capture, text) => update.mutateAsync({ capture, patch: { text } })}
      />
      <ConfirmDialog
        open={deleting !== null}
        title="Supprimer cette capture ?"
        message={`« ${deleting?.text ?? ''} » sera supprimée définitivement.`}
        confirmLabel="Supprimer"
        tone="danger"
        onConfirm={() => {
          if (deleting) remove.mutate(deleting.id, { onError });
          setDeleting(null);
        }}
        onCancel={() => setDeleting(null)}
      />
    </>
  );

  const header = (
    <>
      <p className={styles.intro}>
        Chaque ligne sort d’ici : pour aujourd’hui, pour une date, ou traitée.
      </p>
      <CaptureInput />
    </>
  );

  if (captures.isPending) {
    return (
      <>
        {header}
        <Skeleton lines={3} label="Chargement de la Capture…" />
        {sheets}
      </>
    );
  }
  if (captures.isError) {
    return (
      <>
        {header}
        <ErrorState
          message={toUserMessage(captures.error)}
          onRetry={() => void captures.refetch()}
          retrying={captures.isFetching}
        />
        {sheets}
      </>
    );
  }

  const inbox = sortInbox(captures.data);
  const upcoming = groupUpcoming(captures.data, today);
  const upcomingCount = upcoming.reduce((total, group) => total + group.captures.length, 0);
  const more = (capture: Capture) => (
    <IconButton
      label={`Plus d’actions pour « ${capture.text} »`}
      icon={<MoreIcon />}
      onClick={() => setMoreFor(capture)}
    />
  );

  return (
    <>
      {header}

      <section aria-labelledby="inbox-title" className={styles.section}>
        <h2 id="inbox-title" className={styles.sectionTitle}>
          À trier · {inbox.length}
        </h2>
        {inbox.length === 0 ? (
          <EmptyState
            title="Rien à trier"
            description="Note ici ce qui te passe par la tête. Tu choisiras ensuite : pour aujourd’hui, pour une date, ou traitée."
          />
        ) : (
          <ul className={styles.list} role="list" aria-label="À trier">
            {inbox.map((capture) => (
              <li key={capture.id} className={styles.row}>
                <div className={styles.rowHeader}>
                  <p className={styles.rowText}>{capture.text}</p>
                  <span className={styles.muted}>{createdLabel(capture, today)}</span>
                </div>
                <div className={styles.rowActions}>
                  <Button
                    onClick={() => change(capture, planPatch(today), 'Prévue pour aujourd’hui')}
                  >
                    Aujourd’hui
                  </Button>
                  <Button onClick={() => setDateFor(capture)}>Choisir une date</Button>
                  <Button variant="quiet" onClick={() => archive(capture)}>
                    Traité
                  </Button>
                  {more(capture)}
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      {upcomingCount > 0 && (
        <details className={styles.disclosure}>
          <summary>Prévues ({upcomingCount})</summary>
          {upcoming.map((group) => (
            <section
              key={group.day}
              className={styles.group}
              aria-label={formatLongDate(group.day, today)}
            >
              <h3 className={styles.groupTitle}>{capitalize(formatLongDate(group.day, today))}</h3>
              <ul className={styles.list} role="list">
                {group.captures.map((capture) => (
                  <li key={capture.id} className={styles.row}>
                    <p className={styles.rowText}>{capture.text}</p>
                    <div className={styles.rowActions}>
                      <Button onClick={() => setDateFor(capture)}>Changer la date</Button>
                      <Button
                        variant="quiet"
                        onClick={() => change(capture, unplanPatch(), 'Remise dans la Capture')}
                      >
                        Remettre dans la Capture
                      </Button>
                      {more(capture)}
                    </div>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </details>
      )}

      {sheets}
    </>
  );
}
