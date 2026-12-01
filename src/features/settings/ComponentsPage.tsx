import { useState } from 'react';
import { dataPalette } from '@/shared/styles/palette';
import {
  BottomSheet,
  Button,
  Card,
  Checkbox,
  Chip,
  ColorPicker,
  ConfirmDialog,
  DurationField,
  EmptyState,
  ErrorState,
  ProgressBar,
  SegmentedControl,
  Skeleton,
  TextArea,
  TextField,
  useToast,
} from '@/shared/ui';
import styles from './SettingsPage.module.css';

/**
 * Checks the shared components on a real device (keyboard in a sheet, gestures, toasts).
 * Reached from Settings; nothing here is saved.
 */
export function ComponentsPage() {
  const { showToast } = useToast();
  const [sheetOpen, setSheetOpen] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [text, setText] = useState('');
  const [duration, setDuration] = useState<number | null>(90);
  const [type, setType] = useState<'task' | 'block'>('task');
  const [color, setColor] = useState<string>(dataPalette[0].value);
  const [checked, setChecked] = useState(false);

  function showUndoToast() {
    showToast({
      message: 'Exemple archivé',
      action: {
        label: 'Annuler',
        onClick: () => showToast({ message: 'Annulé : rien n’a changé' }),
      },
    });
  }

  return (
    <>
      <p className={styles.label}>
        Cette page sert à vérifier l’affichage sur ton appareil. Rien n’y est enregistré.
      </p>

      <Card as="section" aria-labelledby="kit-overlays" className={styles.section}>
        <h2 id="kit-overlays" className={styles.heading}>
          Feuille, confirmation, toast
        </h2>
        <div className={styles.actions}>
          <Button variant="primary" onClick={() => setSheetOpen(true)}>
            Ouvrir une feuille
          </Button>
          <Button onClick={showUndoToast}>Afficher un toast</Button>
          <Button variant="danger" onClick={() => setConfirmOpen(true)}>
            Ouvrir une confirmation
          </Button>
        </div>
      </Card>

      <Card as="section" aria-labelledby="kit-fields" className={styles.section}>
        <h2 id="kit-fields" className={styles.heading}>
          Champs
        </h2>
        <div className={styles.stack}>
          <TextField
            label="Libellé"
            value={text}
            maxLength={200}
            showCount
            onChange={(event) => setText(event.target.value)}
            error={text.trim() === '' ? 'Exemple de message d’erreur à côté du champ.' : undefined}
          />
          <SegmentedControl
            label="Type"
            options={[
              { value: 'task', label: 'Tâche' },
              { value: 'block', label: 'Bloc' },
            ]}
            value={type}
            onChange={setType}
          />
          <DurationField label="Durée indicative" value={duration} onChange={setDuration} />
          <Checkbox
            label="Une case à cocher"
            description="Avec un repère en dessous"
            checked={checked}
            onChange={(event) => setChecked(event.target.checked)}
          />
          <ColorPicker label="Couleur" options={dataPalette} value={color} onChange={setColor} />
          <div className={styles.actions}>
            <Chip tone="accent">Minimum</Chip>
            <Chip>Bonus</Chip>
            <Chip tone="attention">Revenue</Chip>
          </div>
          <ProgressBar label="Jauge d’exemple" value={2} max={4} />
        </div>
      </Card>

      <Card as="section" aria-labelledby="kit-states" className={styles.section}>
        <h2 id="kit-states" className={styles.heading}>
          États d’écran
        </h2>
        <div className={styles.stack}>
          <Skeleton lines={2} />
          <EmptyState title="Aucun élément" description="Exemple d’état vide." />
          <ErrorState
            message="Exemple de message d’erreur calme."
            onRetry={() => showToast({ message: 'Réessayer : exemple' })}
          />
        </div>
      </Card>

      <BottomSheet
        open={sheetOpen}
        onClose={() => setSheetOpen(false)}
        title="Feuille d’exemple"
        footer={
          <>
            <Button onClick={() => setSheetOpen(false)}>Annuler</Button>
            <Button variant="primary" onClick={() => setSheetOpen(false)}>
              Valider
            </Button>
          </>
        }
      >
        <div className={styles.stack}>
          <TextField label="Premier champ" data-autofocus />
          <TextArea label="Deuxième champ" rows={4} />
          <TextField label="Dernier champ, pour tester le clavier" />
        </div>
      </BottomSheet>

      <ConfirmDialog
        open={confirmOpen}
        title="Supprimer l’exemple ?"
        message="Ceci est une confirmation d’exemple : rien ne sera supprimé."
        confirmLabel="Supprimer"
        tone="danger"
        onConfirm={() => {
          setConfirmOpen(false);
          showToast({ message: 'Confirmé : exemple' });
        }}
        onCancel={() => setConfirmOpen(false)}
      />
    </>
  );
}
