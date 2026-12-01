import { cn } from '@/shared/lib/utils';
import { Skeleton } from '@/shared/ui/skeleton';
import { PageSection } from '@/widgets/page-section';
import { CLIENT_FORM_SECTIONS } from '../clientFormSections';

interface FieldSkeletonProps {
  label?: string;
  control?: string;
  className?: string;
}

function FieldSkeleton({ label = 'w-24', control = 'h-8', className }: FieldSkeletonProps) {
  return (
    <div className={cn('space-y-1.5', className)}>
      <Skeleton className={cn('h-4', label)} />
      <Skeleton className={cn('w-full', control)} />
    </div>
  );
}

function ClientFormSkeleton() {
  const { guardians, referenceContacts } = CLIENT_FORM_SECTIONS;

  return (
    <div aria-busy="true" aria-live="polite" className="space-y-6">
      <PageSection title="Dados da pessoa" hideTitle>
        <div className="grid gap-4 md:grid-cols-2">
          <FieldSkeleton label="w-32" className="md:col-span-2" />
          <FieldSkeleton label="w-36" />
          <FieldSkeleton label="w-20" />
          <FieldSkeleton label="w-16" />
          <FieldSkeleton label="w-10" />
          <FieldSkeleton label="w-20" className="md:col-span-2" />
          <FieldSkeleton label="w-44" control="h-20" className="md:col-span-2" />
        </div>
      </PageSection>

      <PageSection
        title={guardians.title}
        description={guardians.description}
        action={<Skeleton className="h-7 w-40" />}
      >
        <span className="sr-only">Carregando</span>
      </PageSection>

      <PageSection
        title={referenceContacts.title}
        description={referenceContacts.description}
        action={<Skeleton className="h-7 w-56" />}
      >
        <span className="sr-only">Carregando</span>
      </PageSection>
    </div>
  );
}

export { ClientFormSkeleton };
