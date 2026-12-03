import { useState } from 'react';
import { itemDetails, typeLabel, type Item } from '@/features/items';
import {
  Button,
  ChevronDownIcon,
  ChevronUpIcon,
  Chip,
  CloseIcon,
  IconButton,
  SegmentedControl,
  TextField,
} from '@/shared/ui';
import { CUE_MAX, normalizeCue, type ItemLevel, type ProfileItem } from './domain';
import styles from './ProfileEditPage.module.css';

const LEVEL_OPTIONS = [
  { value: 'minimum', label: 'Minimum' },
  { value: 'bonus', label: 'Bonus' },
] as const;

interface ProfileItemRowProps {
  link: ProfileItem;
  item: Item;
  isFirst: boolean;
  isLast: boolean;
  onLevelChange: (level: ItemLevel) => void;
  onCueChange: (cue: string | null) => void;
  onMove: (offset: -1 | 1) => void;
  onRemove: () => void;
  onEditItem: () => void;
}

/** One item of a profile, with the settings that belong to this profile only. */
export function ProfileItemRow({
  link,
  item,
  isFirst,
  isLast,
  onLevelChange,
  onCueChange,
  onMove,
  onRemove,
  onEditItem,
}: ProfileItemRowProps) {
  const [cue, setCue] = useState(link.cue ?? '');
  const archived = item.archived_at !== null;

  function saveCue() {
    const next = normalizeCue(cue);
    setCue(next ?? '');
    if (next !== link.cue) onCueChange(next);
  }

  return (
    <li className={styles.itemCard}>
      <div className={styles.itemHeader}>
        <div className={styles.itemTitle}>
          <span className={styles.itemLabel}>{item.label}</span>
          <span className={styles.itemMeta}>
            <Chip tone={item.type === 'block' ? 'accent' : 'neutral'}>{typeLabel(item.type)}</Chip>
            {archived && <Chip tone="attention">Archivé</Chip>}
            <span>{itemDetails(item).join(' · ')}</span>
          </span>
          {archived && (
            <span className={styles.muted}>
              Archivé : il n’apparaît pas dans Aujourd’hui ni dans les compteurs.
            </span>
          )}
        </div>
        <IconButton
          label={`Retirer « ${item.label} » du profil`}
          icon={<CloseIcon />}
          onClick={onRemove}
        />
      </div>

      <SegmentedControl
        label={`Niveau de « ${item.label} »`}
        hideLabel
        options={LEVEL_OPTIONS}
        value={link.level}
        onChange={onLevelChange}
      />

      <TextField
        label="Repère (facultatif)"
        placeholder="après le déjeuner"
        value={cue}
        maxLength={CUE_MAX}
        autoComplete="off"
        hint="Sert seulement à ordonner ta journée, sans horaire."
        onChange={(event) => setCue(event.target.value)}
        onBlur={saveCue}
        onKeyDown={(event) => {
          if (event.key === 'Enter') {
            event.preventDefault();
            event.currentTarget.blur();
          }
        }}
      />

      <div className={styles.itemActions}>
        <IconButton
          label={`Monter « ${item.label} »`}
          icon={<ChevronUpIcon />}
          disabled={isFirst}
          onClick={() => onMove(-1)}
        />
        <IconButton
          label={`Descendre « ${item.label} »`}
          icon={<ChevronDownIcon />}
          disabled={isLast}
          onClick={() => onMove(1)}
        />
        <Button
          variant="quiet"
          onClick={onEditItem}
          aria-label={`Modifier l’item « ${item.label} »`}
        >
          Modifier l’item
        </Button>
      </div>
    </li>
  );
}
