import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { FormProvider, useForm, useWatch } from 'react-hook-form';
import { CheckboxField } from './checkbox-field';

interface DummyValues {
  hasReturn: boolean;
}

function Value() {
  const hasReturn = useWatch<DummyValues, 'hasReturn'>({ name: 'hasReturn' });
  return <output data-testid="value">{String(hasReturn)}</output>;
}

function Harness({ initial = false }: { initial?: boolean }) {
  const methods = useForm<DummyValues>({ defaultValues: { hasReturn: initial } });

  return (
    <FormProvider {...methods}>
      <CheckboxField<DummyValues>
        name="hasReturn"
        label="Retorno"
        hint="opcional"
        checkboxLabel="Sugerir retorno depois do atendimento"
      />
      <Value />
    </FormProvider>
  );
}

describe('CheckboxField', () => {
  it('mostra o rótulo do campo, a dica e a caixa com o próprio texto', () => {
    render(<Harness />);

    expect(screen.getByText('Retorno')).toBeInTheDocument();
    expect(screen.getByText('opcional')).toBeInTheDocument();
    expect(
      screen.getByRole('checkbox', { name: 'Sugerir retorno depois do atendimento' }),
    ).not.toBeChecked();
  });

  it('começa marcada quando o valor do formulário é verdadeiro', () => {
    render(<Harness initial />);

    expect(
      screen.getByRole('checkbox', { name: 'Sugerir retorno depois do atendimento' }),
    ).toBeChecked();
  });

  it('grava verdadeiro e falso no formulário ao alternar', async () => {
    const user = userEvent.setup();
    render(<Harness />);
    const checkbox = screen.getByRole('checkbox', {
      name: 'Sugerir retorno depois do atendimento',
    });

    await user.click(checkbox);
    expect(screen.getByTestId('value')).toHaveTextContent('true');

    await user.click(checkbox);
    expect(screen.getByTestId('value')).toHaveTextContent('false');
  });
});
