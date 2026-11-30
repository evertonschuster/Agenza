import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import { FormField } from './components/form-field';

describe('FormField', () => {
  it('links the label to the control by default', () => {
    render(<FormField label="Nome">{(controlProps) => <input {...controlProps} />}</FormField>);

    expect(screen.getByLabelText('Nome')).toBeInTheDocument();
  });

  it('gives each instance its own id, so two fields with the same label never collide', () => {
    render(
      <>
        <FormField label="Nome">{(controlProps) => <input {...controlProps} />}</FormField>
        <FormField label="Nome">{(controlProps) => <input {...controlProps} />}</FormField>
      </>,
    );

    const [first, second] = screen.getAllByLabelText('Nome');
    expect(first?.id).toBeTruthy();
    expect(first?.id).not.toBe(second?.id);
  });

  it('renders the label without htmlFor when labelHtmlFor is false', () => {
    render(
      <FormField label="Cor" labelHtmlFor={false}>
        {(controlProps) => <input {...controlProps} />}
      </FormField>,
    );

    expect(screen.getByText('Cor')).not.toHaveAttribute('for');
  });

  it('describes the control by the hint when there is no error', () => {
    render(
      <FormField label="Nome" hint="até 40 caracteres">
        {(controlProps) => <input {...controlProps} />}
      </FormField>,
    );

    const input = screen.getByLabelText('Nome');
    expect(input).toHaveAccessibleDescription('até 40 caracteres');
    expect(input).toHaveAttribute('aria-invalid', 'false');
  });

  it('keeps the hint in the description next to the error, in visual order', () => {
    render(
      <FormField label="Nome" hint="até 40 caracteres" error="Obrigatório.">
        {(controlProps) => <input {...controlProps} />}
      </FormField>,
    );

    const input = screen.getByLabelText('Nome');
    expect(input).toHaveAccessibleDescription('até 40 caracteres Obrigatório.');
    expect(input).toHaveAttribute('aria-invalid', 'true');
  });

  it('describes the control by the error alone when there is no hint', () => {
    render(
      <FormField label="Nome" error="Obrigatório.">
        {(controlProps) => <input {...controlProps} />}
      </FormField>,
    );

    expect(screen.getByLabelText('Nome')).toHaveAccessibleDescription('Obrigatório.');
  });

  it('has no description when there is neither hint nor error', () => {
    render(<FormField label="Nome">{(controlProps) => <input {...controlProps} />}</FormField>);

    expect(screen.getByLabelText('Nome')).not.toHaveAttribute('aria-describedby');
  });

  it('puts the extra ids between the hint and the error in the description', () => {
    render(
      <FormField label="Nome" hint="dica" error="Erro." describedBy={['extra']}>
        {(controlProps) => (
          <>
            <input {...controlProps} />
            <span id="extra">unidade</span>
          </>
        )}
      </FormField>,
    );

    expect(screen.getByLabelText('Nome')).toHaveAccessibleDescription('dica unidade Erro.');
  });

  it('describes the control by the extra ids alone when there is no hint or error', () => {
    render(
      <FormField label="Nome" describedBy={['extra']}>
        {(controlProps) => (
          <>
            <input {...controlProps} />
            <span id="extra">unidade</span>
          </>
        )}
      </FormField>,
    );

    expect(screen.getByLabelText('Nome')).toHaveAccessibleDescription('unidade');
  });
});
