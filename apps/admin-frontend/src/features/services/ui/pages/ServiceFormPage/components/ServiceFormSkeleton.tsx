import { FormFieldsSkeleton } from '@/shared/ui/form-field';
import { PageSection } from '@/widgets/page-section';

const BASICS_FIELD_COUNT = 6;

function ServiceFormSkeleton() {
  return (
    <PageSection title="Dados do serviço" hideTitle>
      <FormFieldsSkeleton fieldCount={BASICS_FIELD_COUNT} />
    </PageSection>
  );
}

export { ServiceFormSkeleton };
