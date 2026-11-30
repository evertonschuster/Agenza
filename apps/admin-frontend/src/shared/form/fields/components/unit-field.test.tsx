import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { FormProvider, useForm, useWatch } from 'react-hook-form';
import { UnitField } from './unit-field';

interface DummyValues {
  minutes: string;
}

function Value() {
  const minutes = useWatch<DummyValues, 'minutes'>({ name: 'minutes' });
  return <output data-testid="value">{minutes}</output>;
}

function Harness({ children }: { children: React.ReactNode }) {
  const methods = useForm<DummyValues>({ defaultValues: { minutes: '' } });

  return (
    <FormProvider {...methods}>
      {children}
      <Value />
    </FormProvider>
  );
}

describe('UnitField', () => {
  it('mostra o prefixo e o sufixo ao lado do campo, sem tirá-los do rótulo', () => {
    render(
      <Harness>
        <UnitField<DummyValues> name="minutes" label="Duração" prefix="~" suffix="min" />
      </Harness>,
    );

    expect(screen.getByLabelText('Duração')).toBeInTheDocument();
    expect(screen.getByText('~')).toBeInTheDocument();
    expect(screen.getByText('min')).toBeInTheDocument();
  });

  it('inclui a unidade na descrição acessível do campo', () => {
    render(
      <Harness>
        <UnitField<DummyValues>
          name="minutes"
          label="Duração"
          hint="opcional"
          prefix="~"
          suffix="min"
        />
      </Harness>,
    );

    const description = screen.getByLabelText('Duração').getAttribute('aria-describedby') ?? '';
    expect(screen.getByLabelText('Duração')).toHaveAccessibleDescription('opcional ~ min');
    expect(description.split(' ')).toHaveLength(3);
  });

  it('não desenha o prefixo nem o sufixo quando não são informados', () => {
    render(
      <Harness>
        <UnitField<DummyValues> name="minutes" label="Duração" />
      </Harness>,
    );

    expect(screen.queryByText('min')).not.toBeInTheDocument();
  });

  it('grava o que a pessoa digita no formulário', async () => {
    const user = userEvent.setup();
    render(
      <Harness>
        <UnitField<DummyValues> name="minutes" label="Duração" suffix="min" inputMode="numeric" />
      </Harness>,
    );

    await user.type(screen.getByLabelText('Duração'), '45');

    expect(screen.getByTestId('value')).toHaveTextContent('45');
    expect(screen.getByLabelText('Duração')).toHaveAttribute('inputmode', 'numeric');
  });
});
