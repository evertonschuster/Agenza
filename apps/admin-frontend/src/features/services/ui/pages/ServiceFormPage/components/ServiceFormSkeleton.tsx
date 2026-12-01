import { cn } from '@/shared/lib/utils';
import { Skeleton } from '@/shared/ui/skeleton';
import { PageSection } from '@/widgets/page-section';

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

function CheckboxSkeleton({ label }: { readonly label: string }) {
  return (
    <div className="flex items-center gap-2">
      <Skeleton className="size-4 rounded-[4px]" />
      <Skeleton className={cn('h-4', label)} />
    </div>
  );
}

function PreviewSkeleton() {
  return <Skeleton className="h-9 w-full rounded-lg" />;
}

function ServiceFormSkeleton() {
  return (
    <div aria-busy="true" aria-live="polite" className="space-y-6">
      <PageSection title="Dados do serviço" hideTitle>
        <div className="grid gap-4 md:grid-cols-2">
          <FieldSkeleton label="w-12" className="md:col-span-2" />
          <FieldSkeleton label="w-20" control="h-16" className="md:col-span-2" />
          <FieldSkeleton label="w-20" />
          <FieldSkeleton label="w-20" />
        </div>
      </PageSection>

      <PageSection
        title="Atendimento"
        description="O que a pessoa vê ao agendar, e o tempo que fica reservado na sua agenda."
      >
        <div className="space-y-4">
          <div className="space-y-1.5">
            <Skeleton className="h-4 w-28" />
            <div className="flex flex-wrap gap-x-6 gap-y-2">
              <CheckboxSkeleton label="w-20" />
              <CheckboxSkeleton label="w-14" />
            </div>
          </div>
          <div className="grid gap-4 md:grid-cols-3">
            <FieldSkeleton label="w-28" />
            <FieldSkeleton label="w-28" />
            <FieldSkeleton label="w-28" />
          </div>
          <div className="grid gap-4 md:grid-cols-2">
            <FieldSkeleton label="w-24" />
            <FieldSkeleton label="w-28" />
          </div>
          <PreviewSkeleton />
        </div>
      </PageSection>

      <PageSection title="Preço">
        <div className="space-y-4">
          <div className="grid gap-4 md:grid-cols-2">
            <FieldSkeleton label="w-12" />
            <FieldSkeleton label="w-32" />
          </div>
          <PreviewSkeleton />
        </div>
      </PageSection>

      <PageSection
        title="Orientações para a pessoa"
        description="Texto simples, para a pessoa ler antes e depois do atendimento."
      >
        <div className="space-y-4">
          <FieldSkeleton label="w-36" control="h-16" />
          <FieldSkeleton label="w-36" control="h-16" />
        </div>
      </PageSection>

      <PageSection title="Retorno">
        <div className="space-y-4">
          <div className="space-y-1.5">
            <Skeleton className="h-4 w-16" />
            <CheckboxSkeleton label="w-64" />
          </div>
        </div>
      </PageSection>
    </div>
  );
}

export { ServiceFormSkeleton };
