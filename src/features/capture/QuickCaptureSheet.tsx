import { useState } from 'react';
import { BottomSheet, Checkbox, useToast } from '@/shared/ui';
import { CaptureInput } from './CaptureInput';
import styles from './Capture.module.css';

interface QuickCaptureSheetProps {
  open: boolean;
  onClose: () => void;
}

/** Quick capture: the field has the focus; "Ajouter une autre" keeps the sheet open. */
export function QuickCaptureSheet({ open, onClose }: QuickCaptureSheetProps) {
  const [another, setAnother] = useState(false);
  const { showToast } = useToast();

  return (
    <BottomSheet open={open} onClose={onClose} title="Capture rapide">
      <div className={styles.quick}>
        <CaptureInput
          autoFocus
          onAdded={() => {
            showToast({ message: 'Ajouté à la Capture' });
            if (!another) onClose();
          }}
        />
        <Checkbox
          label="Ajouter une autre"
          checked={another}
          onChange={(event) => setAnother(event.target.checked)}
        />
      </div>
    </BottomSheet>
  );
}
