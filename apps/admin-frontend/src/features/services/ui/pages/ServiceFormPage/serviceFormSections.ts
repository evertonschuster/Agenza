export const SERVICE_FORM_SECTIONS = {
  basics: { title: 'Dados do serviço' },
  attendance: {
    title: 'Atendimento',
    description: 'O que a pessoa vê ao agendar, e o tempo que fica reservado na sua agenda.',
  },
  pricing: { title: 'Preço' },
  guidance: {
    title: 'Orientações para a pessoa',
    description: 'Texto simples, para a pessoa ler antes e depois do atendimento.',
  },
  returnVisit: { title: 'Retorno' },
} as const;
