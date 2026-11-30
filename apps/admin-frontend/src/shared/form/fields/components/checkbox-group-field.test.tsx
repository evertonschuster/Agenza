import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { FormProvider, useForm, useWatch } from 'react-hook-form';
import { CheckboxGroupField } from './checkbox-group-field';

interface DummyValues {
  purposes: string[];
}

const OPTIONS = [
  { value: 'emergency', label: 'Emergência' },
  { value: 'online', label: 'Online' },
];

function Selected() {
  const purposes = useWatch<DummyValues, 'purposes'>({ name: 'purposes' });
  return <output data-testid="selected">{purposes.join(',')}</output>;
}

function Harness({ ariaLabel }: { ariaLabel?: string }) {
  const methods = useForm<DummyValues>({ defaultValues: { purposes: ['emergency'] } });

  return (
    <FormProvider {...methods}>
      <CheckboxGroupField<DummyValues>
        name="purposes"
        label="Finalidades"
        hint="escolha ao menos uma"
        options={OPTIONS}
        aria-label={ariaLabel}
      />
      <Selected />
    </FormProvider>
  );
}

describe('CheckboxGroupField', () => {
  it('mostra o rótulo, a dica e as opções, com a seleção atual marcada', () => {
    render(<Harness />);

    expect(screen.getByText('Finalidades')).toBeInTheDocument();
    expect(screen.getByText('escolha ao menos uma')).toBeInTheDocument();
    expect(screen.getByRole('checkbox', { name: 'Emergência' })).toBeChecked();
    expect(screen.getByRole('checkbox', { name: 'Online' })).not.toBeChecked();
  });

  it('usa o rótulo como nome do grupo, a menos que outro nome seja informado', () => {
    const { unmount } = render(<Harness />);
    expect(screen.getByRole('group', { name: 'Finalidades' })).toBeInTheDocument();
    unmount();

    render(<Harness ariaLabel="Finalidades da pessoa 1" />);
    expect(screen.getByRole('group', { name: 'Finalidades da pessoa 1' })).toBeInTheDocument();
  });

  it('grava no formulário a seleção inteira ao marcar e desmarcar', async () => {
    const user = userEvent.setup();
    render(<Harness />);

    await user.click(screen.getByRole('checkbox', { name: 'Online' }));
    expect(screen.getByTestId('selected')).toHaveTextContent('emergency,online');

    await user.click(screen.getByRole('checkbox', { name: 'Emergência' }));
    expect(screen.getByTestId('selected')).toHaveTextContent(/^online$/);
  });
});
