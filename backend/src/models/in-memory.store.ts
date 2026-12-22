import {
  Client,
  Pet,
  ClinicService,
  Appointment,
  AuditLogEntry,
  EmailNotification,
  User,
  Veterinario,
  Atendente,
  Atendimento,
  ClinicRoomResource,
} from '@vetcare/shared';
import {
  initialClients,
  initialPets,
  initialServices,
  createInitialAppointments,
} from '../seeds/data.seed.js';

export class InMemoryStore {
  private static instance: InMemoryStore;

  public clientes: Client[] = [];
  public pets: Pet[] = [];
  public services: ClinicService[] = [];
  public appointments: Appointment[] = [];
  public auditLogs: AuditLogEntry[] = [];
  public emailNotifications: EmailNotification[] = [];
  public users: User[] = [];
  public veterinarios: Veterinario[] = [];
  public atendentes: Atendente[] = [];
  public atendimentos: Atendimento[] = [];
  public clinicResources: ClinicRoomResource[] = [];

  private constructor() {
    this.reset();
  }

  public static getInstance(): InMemoryStore {
    if (!InMemoryStore.instance) {
      InMemoryStore.instance = new InMemoryStore();
    }
    return InMemoryStore.instance;
  }

  public reset(): void {
    this.clientes = [...initialClients];
    this.pets = [...initialPets];
    this.services = [...initialServices];
    this.appointments = createInitialAppointments();
    this.auditLogs = [];
    this.emailNotifications = [];
    this.users = [];
    this.veterinarios = [];
    this.atendentes = [];
    this.atendimentos = [];
    this.clinicResources = [];
  }
}
