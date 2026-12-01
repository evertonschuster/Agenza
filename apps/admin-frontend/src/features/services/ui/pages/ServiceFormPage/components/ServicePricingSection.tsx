import { useFormContext, useWatch } from 'react-hook-form';
import { formatNumber } from '@/shared/format/count';
import { formatCurrency } from '@/shared/format/currency';
import { UnitField } from '@/shared/form/fields';
import { parseDecimal } from '@/shared/values/decimal';
import { parseMoney } from '@/shared/values/money';
import { PageSection } from '@/widgets/page-section';
import { SERVICE_MAX_DISCOUNT_PERCENTAGE, lowestPrice } from '../../../../model/service';
import type { ServiceFormFieldValues } from '../serviceForm';
import { SERVICE_FORM_SECTIONS } from '../serviceFormSections';

function LowestPricePreview() {
  const { control } = useFormContext<ServiceFormFieldValues>();
  const [rawPrice, rawDiscount] = useWatch({ control, name: ['price', 'maxDiscountPercentage'] });
  const price = parseMoney(rawPrice);
  const discount =
    rawDiscount.trim() === '' ? 0 : parseDecimal(rawDiscount, SERVICE_MAX_DISCOUNT_PERCENTAGE);

  return (
    <p className="rounded-lg bg-secondary px-3 py-2 text-sm" aria-live="polite">
      {price === null && (
        <span className="text-muted-foreground">
          Informe o preço para ver o menor valor com desconto.
        </span>
      )}
      {price === 0 && (
        <span>
          <strong>Serviço sem cobrança.</strong>{' '}
          <span className="text-muted-foreground">
            O preço está em {formatCurrency(0)}; confira se é isso mesmo.
          </span>
        </span>
      )}
      {price !== null && price !== 0 && discount === null && (
        <span className="text-muted-foreground">
          Corrija o desconto máximo para ver o menor valor com desconto.
        </span>
      )}
      {price !== null && price !== 0 && discount !== null && (
        <>
          Menor valor com desconto:{' '}
          <strong className="tabular-nums">{formatCurrency(lowestPrice(price, discount))}</strong>{' '}
          <span className="text-muted-foreground">
            (até {formatNumber(discount)}% de {formatCurrency(price)})
          </span>
        </>
      )}
    </p>
  );
}

function ServicePricingSection() {
  return (
    <PageSection title={SERVICE_FORM_SECTIONS.pricing.title}>
      <div className="space-y-4">
        <div className="grid gap-4 md:grid-cols-2">
          <UnitField<ServiceFormFieldValues>
            name="price"
            label="Preço"
            hint="obrigatório"
            prefix="R$"
            inputMode="decimal"
            placeholder="0,00"
            autoComplete="off"
          />
          <UnitField<ServiceFormFieldValues>
            name="maxDiscountPercentage"
            label="Desconto máximo"
            hint="opcional"
            suffix="%"
            inputMode="decimal"
            placeholder="0"
            autoComplete="off"
          />
        </div>
        <p className="text-xs text-muted-foreground">
          Sem desconto máximo, o serviço não aceita desconto.
        </p>
        <LowestPricePreview />
      </div>
    </PageSection>
  );
}

export { ServicePricingSection };
