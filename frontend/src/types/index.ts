import { Client, Pet } from '@vetcare/shared';

export interface ClientWithPets extends Client {
  pets: Pet[];
}

export type TabType =
  | 'DASHBOARD'
  | 'CLIENTES'
  | 'SERVICOS'
  | 'VETERINARIOS'
  | 'CONSULTORIOS'
  | 'CONSULTAS_REALIZADAS'
  | 'CANCELADAS'
  | 'RELATORIOS'
  | 'HISTORICO'
  | 'SUPORTE'
  | 'PLANOS';

export type DisplayMode = 'CARDS' | 'Calendario_WEEK';
