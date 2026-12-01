import { TextareaField } from '@/shared/form/fields';
import { PageSection } from '@/widgets/page-section';
import { SERVICE_GUIDANCE_MAX_LENGTH } from '../../../../model/service';
import type { ServiceFormFieldValues } from '../serviceForm';
import { SERVICE_FORM_SECTIONS } from '../serviceFormSections';

const HINT = `opcional · até ${SERVICE_GUIDANCE_MAX_LENGTH} caracteres`;

function ServiceGuidanceSection() {
  return (
    <PageSection
      title={SERVICE_FORM_SECTIONS.guidance.title}
      description={SERVICE_FORM_SECTIONS.guidance.description}
    >
      <div className="space-y-4">
        <TextareaField<ServiceFormFieldValues>
          name="guidanceBefore"
          label="Antes do atendimento"
          hint={HINT}
          maxLength={SERVICE_GUIDANCE_MAX_LENGTH}
          placeholder="Ex.: use roupas confortáveis."
        />
        <TextareaField<ServiceFormFieldValues>
          name="guidanceAfter"
          label="Depois do atendimento"
          hint={HINT}
          maxLength={SERVICE_GUIDANCE_MAX_LENGTH}
          placeholder="Ex.: evite esforço intenso por 24 horas."
        />
      </div>
    </PageSection>
  );
}

export { ServiceGuidanceSection };
