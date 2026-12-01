import { ADULT_AGE_IN_YEARS } from '@/shared/values/birthDate';

const CLIENT_FORM_SECTIONS = {
  guardians: {
    title: 'Responsáveis',
    description: `Quem responde pela pessoa. Obrigatório para menores de ${ADULT_AGE_IN_YEARS} anos.`,
    addLabel: 'Adicionar responsável',
  },
  referenceContacts: {
    title: 'Pessoas de referência',
    description:
      'Familiares, amigos ou pessoas de apoio. Registrar não dá acesso aos dados nem envia mensagens.',
    addLabel: 'Adicionar pessoa de referência',
  },
} as const;

export { CLIENT_FORM_SECTIONS };
