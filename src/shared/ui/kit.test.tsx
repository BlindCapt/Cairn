import { fireEvent, render, screen } from '@testing-library/react';
import { useState } from 'react';
import { dataPalette } from '@/shared/styles/palette';
import {
  Button,
  Checkbox,
  Chip,
  ColorPicker,
  DurationField,
  ErrorState,
  NumberField,
  ProgressBar,
  SegmentedControl,
  SelectField,
  Skeleton,
  TextField,
} from './index';

describe('Button', () => {
  it('is disabled and busy while pending', () => {
    const onClick = vi.fn();
    render(
      <Button pending onClick={onClick}>
        Enregistrer
      </Button>,
    );
    const button = screen.getByRole('button', { name: 'Enregistrer' });
    expect(button).toBeDisabled();
    expect(button).toHaveAttribute('aria-busy', 'true');
    fireEvent.click(button);
    expect(onClick).not.toHaveBeenCalled();
  });

  it('defaults to type="button" so it never submits a form by accident', () => {
    render(<Button>Annuler</Button>);
    expect(screen.getByRole('button', { name: 'Annuler' })).toHaveAttribute('type', 'button');
  });
});

describe('TextField', () => {
  it('links the label, the error and the hint to the input', () => {
    render(
      <TextField label="Libellé" error="Le libellé est obligatoire." hint="200 caractères max." />,
    );
    const input = screen.getByLabelText('Libellé');
    expect(input).toHaveAttribute('aria-invalid', 'true');
    expect(input).toHaveAccessibleDescription('Le libellé est obligatoire. 200 caractères max.');
  });

  it('is not marked invalid without an error', () => {
    render(<TextField label="Libellé" />);
    expect(screen.getByLabelText('Libellé')).not.toHaveAttribute('aria-invalid');
  });

  it('shows a character counter', () => {
    render(<TextField label="Texte" value="abc" maxLength={500} showCount onChange={() => {}} />);
    expect(screen.getByText('3 / 500')).toBeInTheDocument();
  });
});

describe('NumberField', () => {
  it('keeps digits only and reports a number, or null when empty', () => {
    const onChange = vi.fn();
    render(<NumberField label="Ordre" value={null} onChange={onChange} />);
    const input = screen.getByLabelText('Ordre');
    fireEvent.change(input, { target: { value: '1a2' } });
    expect(input).toHaveValue('12');
    expect(onChange).toHaveBeenLastCalledWith(12);
    fireEvent.change(input, { target: { value: '' } });
    expect(onChange).toHaveBeenLastCalledWith(null);
  });
});

describe('DurationField', () => {
  function Controlled({ initial = null }: { initial?: number | null }) {
    const [value, setValue] = useState<number | null>(initial);
    return (
      <>
        <DurationField label="Durée indicative" value={value} onChange={setValue} />
        <output>{value === null ? 'vide' : value}</output>
        <button type="button" onClick={() => setValue(null)}>
          Réinitialiser
        </button>
      </>
    );
  }

  it('shows an existing duration as hours and minutes', () => {
    render(<Controlled initial={90} />);
    expect(screen.getByLabelText('Heures')).toHaveValue('1');
    expect(screen.getByLabelText('Minutes')).toHaveValue('30');
  });

  it('reports the total in minutes while typing', () => {
    render(<Controlled />);
    fireEvent.change(screen.getByLabelText('Heures'), { target: { value: '1' } });
    expect(screen.getByRole('status')).toHaveTextContent('60');
    fireEvent.change(screen.getByLabelText('Minutes'), { target: { value: '30' } });
    expect(screen.getByRole('status')).toHaveTextContent('90');
    // What the user typed is kept as is.
    expect(screen.getByLabelText('Minutes')).toHaveValue('30');
  });

  it('reports null when both parts are cleared', () => {
    render(<Controlled initial={45} />);
    fireEvent.change(screen.getByLabelText('Minutes'), { target: { value: '' } });
    expect(screen.getByRole('status')).toHaveTextContent('vide');
  });

  it('follows a value changed from outside', () => {
    render(<Controlled initial={90} />);
    fireEvent.click(screen.getByRole('button', { name: 'Réinitialiser' }));
    expect(screen.getByLabelText('Heures')).toHaveValue('');
    expect(screen.getByLabelText('Minutes')).toHaveValue('');
  });

  it('groups both inputs under the field label', () => {
    render(<Controlled />);
    expect(screen.getByRole('group', { name: 'Durée indicative' })).toBeInTheDocument();
  });
});

describe('Checkbox', () => {
  it('toggles from its label and shows a description', () => {
    const onChange = vi.fn();
    render(<Checkbox label="Sport" description="Après le déjeuner" onChange={onChange} />);
    const checkbox = screen.getByRole('checkbox', { name: 'Sport' });
    expect(checkbox).toHaveAccessibleDescription('Après le déjeuner');
    fireEvent.click(screen.getByText('Sport'));
    expect(onChange).toHaveBeenCalledTimes(1);
  });
});

describe('SegmentedControl', () => {
  it('selects one option at a time', () => {
    const onChange = vi.fn();
    render(
      <SegmentedControl
        label="Type"
        options={[
          { value: 'task', label: 'Tâche' },
          { value: 'block', label: 'Bloc' },
        ]}
        value="task"
        onChange={onChange}
      />,
    );
    expect(screen.getByRole('radio', { name: 'Tâche' })).toBeChecked();
    fireEvent.click(screen.getByRole('radio', { name: 'Bloc' }));
    expect(onChange).toHaveBeenCalledWith('block');
  });
});

describe('ColorPicker', () => {
  it('announces color names and reports the chosen hex code', () => {
    const onChange = vi.fn();
    render(
      <ColorPicker
        label="Couleur"
        options={dataPalette}
        value={dataPalette[0].value.toLowerCase()}
        onChange={onChange}
      />,
    );
    expect(screen.getByRole('radio', { name: 'Sapin' })).toBeChecked();
    fireEvent.click(screen.getByRole('radio', { name: 'Bleu' }));
    expect(onChange).toHaveBeenCalledWith('#2C5A85');
  });
});

describe('Chip', () => {
  it('is a toggle button when clickable', () => {
    const onClick = vi.fn();
    render(
      <Chip selected onClick={onClick}>
        Minimum
      </Chip>,
    );
    const chip = screen.getByRole('button', { name: 'Minimum' });
    expect(chip).toHaveAttribute('aria-pressed', 'true');
    fireEvent.click(chip);
    expect(onClick).toHaveBeenCalled();
  });

  it('is plain text otherwise', () => {
    render(<Chip>Bloc</Chip>);
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
  });
});

describe('ProgressBar', () => {
  it('exposes its values to assistive tech', () => {
    render(<ProgressBar label="Journée minimum" value={2} max={4} />);
    const bar = screen.getByRole('progressbar', { name: 'Journée minimum' });
    expect(bar).toHaveAttribute('aria-valuenow', '2');
    expect(bar).toHaveAttribute('aria-valuemax', '4');
    expect(bar).toHaveAttribute('aria-valuetext', '2 sur 4');
  });

  it('clamps out-of-range values', () => {
    render(<ProgressBar label="Jauge" value={7} max={4} />);
    expect(screen.getByRole('progressbar')).toHaveAttribute('aria-valuenow', '4');
  });
});

describe('ErrorState', () => {
  it('shows the message and retries', () => {
    const onRetry = vi.fn();
    render(<ErrorState message="Pas de connexion." onRetry={onRetry} />);
    expect(screen.getByRole('alert')).toHaveTextContent('Pas de connexion.');
    fireEvent.click(screen.getByRole('button', { name: 'Réessayer' }));
    expect(onRetry).toHaveBeenCalledTimes(1);
  });
});

describe('Skeleton', () => {
  it('announces loading', () => {
    render(<Skeleton />);
    expect(screen.getByRole('status')).toHaveTextContent('Chargement…');
  });
});

describe('SelectField', () => {
  it('is a labelled native select reporting the chosen value', () => {
    const onChange = vi.fn();
    render(
      <SelectField
        label="Lundi"
        value=""
        options={[
          { value: '', label: 'Aucun' },
          { value: 'p1', label: 'Semaine' },
        ]}
        onChange={onChange}
      />,
    );
    const select = screen.getByRole('combobox', { name: 'Lundi' });
    expect(select).toHaveDisplayValue('Aucun');
    fireEvent.change(select, { target: { value: 'p1' } });
    expect(onChange).toHaveBeenCalledWith('p1');
  });
});
