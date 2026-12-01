import { cn } from '@/shared/lib/utils';
import { Skeleton } from '@/shared/ui/skeleton';
import { PageSection } from '@/widgets/page-section';
import { ADULT_AGE_IN_YEARS } from '@/shared/values/birthDate';

interface FieldSkeletonProps {
  readonly label?: string;
  readonly control?: string;
  readonly className?: string;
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
        title="Responsáveis"
        description={`Quem responde pela pessoa. Obrigatório para menores de ${ADULT_AGE_IN_YEARS} anos.`}
        action={<Skeleton className="h-7 w-40" />}
      >
        <span className="sr-only">Carregando</span>
      </PageSection>

      <PageSection
        title="Pessoas de referência"
        description="Familiares, amigos ou pessoas de apoio. Registrar não dá acesso aos dados nem envia mensagens."
        action={<Skeleton className="h-7 w-56" />}
      >
        <span className="sr-only">Carregando</span>
      </PageSection>
    </div>
  );
}

export { ClientFormSkeleton };
