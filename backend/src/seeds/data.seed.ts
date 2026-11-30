
// REMOVER QUANDO LANÇAR O SISTEMA
// MOCK DE DADOS INICIAL PARA TESTES — SERVIÇOS BASE

import { Appointment, ClinicService } from '@vetcare/shared';

// Retorna lista vazia — cada usuário começa com um ambiente limpo.
export function createInitialAppointments(): Appointment[] {
  return [];
}

export const initialClients = [] as const;
export const initialPets = [] as const;

export const initialServices: ClinicService[] = [
  {
    id: 's1',
    name: 'Consulta Clínica',
    category: 'CONSULTA',
    durationMinutes: 30,
    price: 150.00,
    colorHex: '#0284c7',
    description: 'Avaliação clínica geral do paciente.',
    isActive: true,
    requiredProfessional: 'Veterinário',
    requiredResource: 'Consultório 1',
    instructions: 'Trazer histórico de vacinas e exames anteriores, se houver.',
  },
  {
    id: 's2',
    name: 'Vacinação',
    category: 'VACINA',
    durationMinutes: 20,
    price: 90.00,
    colorHex: '#16a34a',
    description: 'Aplicação de vacina conforme protocolo veterinário.',
    isActive: true,
    requiredProfessional: 'Veterinário',
    requiredResource: 'Consultório 1',
    instructions: 'Apresentar carteira de vacinação do animal.',
  },
  {
    id: 's3',
    name: 'Check-up Preventivo',
    category: 'CHECKUP',
    durationMinutes: 60,
    price: 250.00,
    colorHex: '#9333ea',
    description: 'Avaliação preventiva da saúde geral do paciente.',
    isActive: true,
    requiredProfessional: 'Veterinário',
    requiredResource: 'Consultório 1',
    instructions: 'Trazer exames anteriores, se disponíveis.',
  },
  {
    id: 's4',
    name: 'Consulta de Retorno',
    category: 'RETORNO',
    durationMinutes: 20,
    price: 80.00,
    colorHex: '#0891b2',
    description: 'Reavaliação clínica após consulta ou tratamento anterior.',
    isActive: true,
    requiredProfessional: 'Veterinário',
    requiredResource: 'Consultório 1',
    instructions: 'Trazer prescrições e exames solicitados anteriormente.',
  },
  {
    id: 's5',
    name: 'Procedimento Cirúrgico',
    category: 'CIRURGIA',
    durationMinutes: 90,
    price: 450.00,
    colorHex: '#dc2626',
    description: 'Procedimento cirúrgico veterinário.',
    isActive: true,
    requiredProfessional: 'Cirurgião Veterinário',
    requiredResource: 'Centro Cirúrgico',
    instructions: 'Realizar avaliação pré-operatória e seguir orientações de jejum.',
  },
  {
    id: 's6',
    name: 'Atendimento de Emergência',
    category: 'EMERGENCIA',
    durationMinutes: 60,
    price: 200.00,
    colorHex: '#ea580c',
    description: 'Atendimento veterinário para situações de urgência e emergência.',
    isActive: true,
    requiredProfessional: 'Veterinário',
    requiredResource: 'Sala de Atendimento',
    instructions: 'Priorizar avaliação imediata do paciente.',
  },
];
