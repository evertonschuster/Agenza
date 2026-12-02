import { useParams } from 'react-router';
import { FormProvider } from 'react-hook-form';
import { FormErrorBanner } from '@/shared/form/fields';
import { DiscardChangesDialog } from '@/widgets/discard-changes-dialog';
import { PageFormFooter } from '@/widgets/form-footer';
import { ServiceAttendanceSection } from './components/ServiceAttendanceSection';
import { ServiceBasicsSection } from './components/ServiceBasicsSection';
import { ServiceFormHeader } from './components/ServiceFormHeader';
import { ServiceFormSkeleton } from './components/ServiceFormSkeleton';
import { ActiveStatusChangeDialog } from '@/widgets/active-status-change';
import { ServiceGuidanceSection } from './components/ServiceGuidanceSection';
import { ServicePricingSection } from './components/ServicePricingSection';
import { ServiceReturnSection } from './components/ServiceReturnSection';
import { useServiceFormPage } from './useServiceFormPage';
import { ServiceFormStatus } from './useServiceFormPage.types';

export function ServiceFormPage() {
  const { id } = useParams();

  return <ServiceForm key={id ?? 'novo'} />;
}

function ServiceForm() {
  const {
    status,
    serviceCode,
    statusChange,
    methods,
    isSaving,
    canSubmit,
    onSubmit,
    onCancel,
    leaveGuard,
  } = useServiceFormPage();

  return (
    <div className="mx-auto w-full max-w-3xl space-y-6">
      <ServiceFormHeader
        isSaving={isSaving}
        serviceCode={serviceCode}
        statusChange={statusChange}
      />
      <FormProvider {...methods}>
        <form onSubmit={onSubmit} noValidate className="space-y-6">
          {status === ServiceFormStatus.Loading ? (
            <ServiceFormSkeleton />
          ) : (
            <>
              <ServiceBasicsSection />
              <ServiceAttendanceSection />
              <ServicePricingSection />
              <ServiceGuidanceSection />
              <ServiceReturnSection />
            </>
          )}
          <FormErrorBanner />
          <PageFormFooter isSaving={isSaving} canSubmit={canSubmit} onCancel={onCancel} />
        </form>
      </FormProvider>
      <ActiveStatusChangeDialog change={statusChange} />
      <DiscardChangesDialog
        open={leaveGuard.isBlocked}
        onStay={leaveGuard.stay}
        onDiscard={leaveGuard.leave}
      />
    </div>
  );
}
