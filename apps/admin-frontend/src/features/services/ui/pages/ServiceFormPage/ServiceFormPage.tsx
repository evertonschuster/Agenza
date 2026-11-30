import { FormProvider } from 'react-hook-form';
import { FormErrorBanner } from '@/shared/form/fields';
import { DiscardChangesDialog } from '@/widgets/discard-changes-dialog';
import { PageFormFooter } from '@/widgets/form-footer';
import { PageHeader } from '@/widgets/page-header';
import { ServiceAttendanceSection } from './components/ServiceAttendanceSection';
import { ServiceBasicsSection } from './components/ServiceBasicsSection';
import { ServiceGuidanceSection } from './components/ServiceGuidanceSection';
import { ServicePricingSection } from './components/ServicePricingSection';
import { ServiceReturnSection } from './components/ServiceReturnSection';
import { useServiceFormPage } from './useServiceFormPage';

export function ServiceFormPage() {
  const { methods, isSaving, canSubmit, onSubmit, onCancel, leaveGuard } = useServiceFormPage();

  return (
    <div className="mx-auto w-full max-w-3xl space-y-6">
      <PageHeader />
      <FormProvider {...methods}>
        <form onSubmit={onSubmit} noValidate className="space-y-6">
          <ServiceBasicsSection />
          <ServiceAttendanceSection />
          <ServicePricingSection />
          <ServiceGuidanceSection />
          <ServiceReturnSection />
          <FormErrorBanner />
          <PageFormFooter isSaving={isSaving} canSubmit={canSubmit} onCancel={onCancel} />
        </form>
      </FormProvider>
      <DiscardChangesDialog
        open={leaveGuard.isBlocked}
        onStay={leaveGuard.stay}
        onDiscard={leaveGuard.leave}
      />
    </div>
  );
}
