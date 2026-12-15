import { TabType } from '../types/index';

// As chamadas passam pelo proxy do Next para não depender do localhost do navegador
// nem de CORS. O Next encaminha /api para o backend usando API_BASE_URL.
export const API_URL = '/api';

export const TAB_LABELS: Record<TabType, string> = {
  DASHBOARD: 'Agenda de Atendimentos',
  CLIENTES: 'Tutores & Pets Cadastrados',
  SERVICOS: 'Catálogo de Serviços Clínicos',
  VETERINARIOS: 'Equipe de Veterinários',
  CONSULTAS_REALIZADAS: 'Consultas Realizadas & Finalizadas',
  CANCELADAS: 'Agendamentos Cancelados',
  RELATORIOS: 'Relatórios & Exportação (XML/CSV)',
  HISTORICO: 'Histórico & Auditoria de Operações',
  SUPORTE: 'Suporte & Programa Premium',
  PLANOS: 'Meu Plano & Capacidade',
};

export const TAB_SUBTITLES: Record<TabType, string> = {
  DASHBOARD: 'Visão geral da agenda com identificação e validação de datas.',
  CLIENTES: 'Gestão cadastral completa de tutores e vínculo exclusivo de seus respectivos pets.',
  SERVICOS: 'Administração dos serviços clínicos, durações padrão, valores e instruções.',
  VETERINARIOS: 'Cadastro e gestão dos profissionais veterinários, contatos e registros no CRMV.',
  CONSULTAS_REALIZADAS: 'Histórico completo de atendimentos veterinários concluídos com sucesso.',
  CANCELADAS: 'Registro e auditoria de cancelamentos e desistências de consultas.',
  RELATORIOS: 'Indicadores mensais e exportação filtrada em XML e CSV sob demanda.',
  HISTORICO: 'Rastreabilidade de todas as ações e alterações efetuadas no sistema.',
  SUPORTE: 'Atendimento via WhatsApp, acesso antecipado e canal direto de sugestões.',
  PLANOS: 'Acompanhe os limites da clínica, compare planos e gerencie sua assinatura.',
};

export const VETS_LIST = [
  'Dr. Carlos - Veterinário Chefe',
  'Dra. Camila Rocha (Clínica Geral)',
  'Dr. Lucas Mendes (Cirurgião Veterinário)',
  'Dra. Beatriz Fernandes (Anestesista / Felinos)',
];
