import type { AppointmentTriage, ClinicService } from '@vetcare/shared';
import { env } from '../config/env.js';

const UNIVERSAL_QUESTIONS = [
  { id: 'breathing_difficulty', label: 'O pet está com dificuldade para respirar?', critical: true },
  { id: 'heavy_bleeding', label: 'Há sangramento intenso?', critical: true },
  { id: 'seizure', label: 'O pet está tendo convulsão ou acabou de ter uma?', critical: true },
  { id: 'poisoning', label: 'Existe suspeita de intoxicação?', critical: true },
];

const SERVICE_QUESTIONS: Record<string, { id: string; label: string }[]> = {
  VACINA: [{ id: 'vaccine_reaction', label: 'O pet teve reação importante a uma vacina anterior?' }],
  CIRURGIA: [
    { id: 'fasting_confirmed', label: 'O jejum pré-operatório foi confirmado?' },
    { id: 'recent_medication', label: 'O pet tomou algum medicamento recentemente?' },
  ],
  CHECKUP: [{ id: 'symptoms_present', label: 'O pet apresenta algum sintoma atualmente?' }],
};

export class TriageService {
  public forService(service: ClinicService, emergencyContact?: string): AppointmentTriage {
    return {
      serviceId: service.id,
      questions: [...UNIVERSAL_QUESTIONS, ...(SERVICE_QUESTIONS[service.category] || [])],
      emergencyContact: emergencyContact || env.emergencyContactPhone || undefined,
    };
  }

  public hasCriticalSign(answers?: Record<string, boolean>): boolean {
    return UNIVERSAL_QUESTIONS.some((question) => answers?.[question.id] === true);
  }

  public isComplete(service: ClinicService, answers?: Record<string, boolean>): boolean {
    return this.forService(service).questions.every((question) => typeof answers?.[question.id] === 'boolean');
  }
}

export const triageService = new TriageService();
