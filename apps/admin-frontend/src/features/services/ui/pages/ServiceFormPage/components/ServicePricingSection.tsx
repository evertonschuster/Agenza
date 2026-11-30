import { useFormContext, useWatch } from 'react-hook-form';
import { formatCurrency } from '@/shared/format/currency';
import { UnitField } from '@/shared/form/fields';
import { parseDecimal } from '@/shared/values/decimal';
import { parseMoney } from '@/shared/values/money';
import { PageSection } from '@/widgets/page-section';
import { SERVICE_MAX_DISCOUNT_PERCENTAGE, lowestPrice } from '../../../../model/service';
import type { ServiceFormFieldValues } from '../serviceForm';

function LowestPricePreview() {
  const { control } = useFormContext<ServiceFormFieldValues>();
  const [rawPrice, rawDiscount] = useWatch({ control, name: ['price', 'maxDiscountPercentage'] });
  const price = parseMoney(rawPrice);
  const discount = parseDecimal(rawDiscount, SERVICE_MAX_DISCOUNT_PERCENTAGE) ?? 0;

  return (
    <p className="rounded-lg bg-secondary px-3 py-2 text-sm" aria-live="polite">
      {price === null ? (
        <span className="text-muted-foreground">
          Informe o preço para ver o menor valor com desconto.
        </span>
      ) : (
        <>
          Menor valor com desconto:{' '}
          <strong className="tabular-nums">{formatCurrency(lowestPrice(price, discount))}</strong>{' '}
          <span className="text-muted-foreground">
            (até {discount}% de {formatCurrency(price)})
          </span>
        </>
      )}
    </p>
  );
}

function ServicePricingSection() {
  return (
    <PageSection title="Preço">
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
