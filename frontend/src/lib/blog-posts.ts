export interface BlogPost {
  slug: string;
  title: string;
  description: string;
  category: string;
  readTime: string;
  publishedAt: string;
  updatedAt: string;
  authorName: string;
  authorRole: string;
  image: string;
  imageAlt: string;
  keywords: string[];
  sections: Array<{
    heading: string;
    paragraphs: string[];
    bullets?: string[];
  }>;
}

export const BLOG_POSTS: BlogPost[] = [
  {
    slug: 'como-organizar-agenda-clinica-veterinaria',
    title: 'Como organizar a agenda de uma clínica veterinária sem perder atendimentos',
    description:
      'Guia prático para estruturar horários, reduzir conflitos de agendamento e melhorar o fluxo diário da recepção em clínicas veterinárias.',
    category: 'Agenda & Operação',
    readTime: '5 min de leitura',
    publishedAt: '2026-12-01',
    updatedAt: '2026-12-18',
    authorName: 'Equipe Editorial VetCare',
    authorRole: 'Especialistas em operação de clínicas veterinárias',
    image: '/images/vetcare-equipe-atendimento.png',
    imageAlt: 'Equipe veterinária em uniformes verdes realizando atendimento de cão bulldog junto à tutora',
    keywords: [
      'sistema de agendamento veterinário',
      'organizar agenda clínica veterinária',
      'gestão veterinária',
    ],
    sections: [
      {
        heading: 'Por que a agenda desorganizada custa tempo e confiança',
        paragraphs: [
          'Quando horários são registrados em planilhas paralelas, cadernos físicos e aplicativos de mensagens ao mesmo tempo, o risco de choques de horário, atrasos e esquecimento de retornos cresce rapidamente.',
          'Além do impacto direto na produtividade da equipe veterinária, a demora para confirmar uma consulta reduz a percepção de profissionalismo por parte do tutor.',
        ],
      },
      {
        heading: 'Padronize serviços e durações antes de agendar',
        paragraphs: [
          'O primeiro passo para uma agenda previsível é definir um catálogo de serviços claros, associando cada procedimento à sua duração média e ao profissional habilitado.',
        ],
        bullets: [
          'Separe consultas clínicas, vacinações, retornos e cirurgias em categorias distintas.',
          'Defina durações realistas para evitar acúmulo de atrasos ao longo do dia.',
          'Associe cada atendimento ao veterinário responsável com registro CRMV.',
        ],
      },
      {
        heading: 'Use visualizações complementares: Cards e Grade semanal',
        paragraphs: [
          'Durante o atendimento na recepção, uma visualização em Cards facilita ler rapidamente tutor, pet, serviço e status (Agendado, Confirmado, Em Atendimento). Já para o planejamento de médio prazo, a Grade semanal evidencia janelas livres e picos de demanda.',
          'Na VetCare, você alterna entre essas duas visões com um clique, mantendo filtros por hoje, semana ou mês.',
        ],
      },
    ],
  },
  {
    slug: 'checklist-gestao-clinica-veterinaria',
    title: 'Checklist de gestão veterinária: tutores, pets, serviços e equipe em um só lugar',
    description:
      'Veja os pontos essenciais para centralizar informações operacionais na sua clínica veterinária e reduzir retrabalho administrativo.',
    category: 'Gestão Clínica',
    readTime: '6 min de leitura',
    publishedAt: '2026-12-08',
    updatedAt: '2026-12-19',
    authorName: 'Equipe Editorial VetCare',
    authorRole: 'Especialistas em operação de clínicas veterinárias',
    image: '/images/vetcare-ecocardiograma-veterinario.jpg',
    imageAlt: 'Médica veterinária realizando exame de ecocardiograma Doppler em paciente na clínica veterinária',
    keywords: [
      'sistema de gestão para clínicas veterinárias',
      'software veterinário',
      'checklist clínica veterinária',
    ],
    sections: [
      {
        heading: 'Centralização como base da escalabilidade',
        paragraphs: [
          'Clínicas que crescem sem padronizar seus cadastros acabam dependendo da memória de pessoas específicas para encontrar dados de contato, histórico de pets ou valores cobrados.',
          'Centralizar os dados operacionais em um software veterinário permite que qualquer membro autorizado da equipe dê continuidade ao atendimento com segurança.',
        ],
      },
      {
        heading: 'Os 4 pilares cadastrais essenciais',
        paragraphs: [
          'Antes de avançar para análises complexas, garanta que a base da operação esteja consistente:',
        ],
        bullets: [
          'Tutores com telefone, e-mail e identificação atualizados.',
          'Pets vinculados corretamente ao seu respectivo tutor.',
          'Catálogo de serviços clínicos com valores e durações de referência.',
          'Equipe de médicos veterinários organizada com contatos e registro no CRMV.',
        ],
      },
      {
        heading: 'Histórico claro de realizadas e canceladas',
        paragraphs: [
          'Separar consultas concluídas de atendimentos cancelados ajuda a identificar padrões de ausência, horários com maior remarcação e volume real de operação por período.',
        ],
      },
    ],
  },
  {
    slug: 'relatorios-auditoria-clinica-veterinaria',
    title: 'Por que relatórios e auditoria fortalecem a gestão da sua clínica veterinária',
    description:
      'Entenda como acompanhar indicadores mensais, exportar dados em XML/CSV e manter rastreabilidade operacional com segurança.',
    category: 'Indicadores & Segurança',
    readTime: '4 min de leitura',
    publishedAt: '2026-12-15',
    updatedAt: '2026-12-20',
    authorName: 'Equipe Editorial VetCare',
    authorRole: 'Especialistas em operação de clínicas veterinárias',
    image: '/images/vetcare-consulta-felina.jpg',
    imageAlt: 'Médico veterinário examinando com cuidado o ouvido de um gato durante consulta clínica',
    keywords: [
      'software para clínica veterinária',
      'relatórios clínica veterinária',
      'auditoria veterinária',
    ],
    sections: [
      {
        heading: 'Decisões melhores começam com dados organizados',
        paragraphs: [
          'Sem visibilidade consolidada sobre atendimentos concluídos e cancelados, fica difícil planejar escala da equipe, horários de maior procura e crescimento sustentável.',
          'Relatórios periódicos e exportações estruturadas em XML ou CSV permitem analisar a operação com precisão sempre que necessário.',
        ],
      },
      {
        heading: 'Rastreabilidade gera confiança na equipe',
        paragraphs: [
          'Uma trilha de auditoria registra alterações importantes dentro do sistema, esclarecendo quem realizou cada ação e quando ela ocorreu.',
        ],
        bullets: [
          'Reduz ruídos internos em remarcações ou cancelamentos.',
          'Apoia a governança de dados e boas práticas de acesso.',
          'Fortalece a segurança operacional em clínicas com múltiplos usuários.',
        ],
      },
      {
        heading: 'Como evoluir no ritmo da sua clínica',
        paragraphs: [
          'Na VetCare, os recursos de relatórios XML/CSV e suporte prioritário ficam disponíveis conforme o plano contratado, permitindo que a clínica comece enxuta e escale sem trocar de plataforma.',
        ],
      },
    ],
  },
];

export function getBlogPostBySlug(slug: string): BlogPost | undefined {
  return BLOG_POSTS.find((post) => post.slug === slug);
}
