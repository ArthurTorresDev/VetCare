import {
  Appointment,
  AppointmentDetailedView,
  AppointmentStatus,
} from '@vetcare/shared';
import { InMemoryStore } from '../models/in-memory.store.js';

export class AppointmentRepository {
  private store: InMemoryStore;

  constructor(store: InMemoryStore = InMemoryStore.getInstance()) {
    this.store = store;
  }

  getClients(userId?: string) {
    if (userId) return this.store.clientes.filter((c) => !c.userId || c.userId === userId);
    return this.store.clientes;
  }

  getPets(userId?: string) {
    if (userId) return this.store.pets.filter((p) => !p.userId || p.userId === userId);
    return this.store.pets;
  }

  getServices(userId?: string) {
    if (userId) return this.store.services.filter((s) => !s.userId || s.userId === userId);
    return this.store.services;
  }

  findAll(userId?: string): Appointment[] {
    if (userId) {
      return this.store.appointments.filter(
        (a) => !a.userId || a.userId === userId || a.createdByUser === userId,
      );
    }
    return this.store.appointments;
  }

  findById(id: string, userId?: string): Appointment | undefined {
    return this.store.appointments.find(
      (a) => a.id === id && (!userId || !a.userId || a.userId === userId || a.createdByUser === userId),
    );
  }

  findDetailedById(id: string, userId?: string): AppointmentDetailedView | undefined {
    const appt = this.findById(id, userId);
    return appt ? this.toDetailedView(appt, userId) : undefined;
  }

  findAllDetailed(userId?: string): AppointmentDetailedView[] {
    return this.findAll(userId).map((a) => this.toDetailedView(a, userId));
  }

  create(appointment: Appointment, userId?: string): AppointmentDetailedView {
    const enriched: Appointment = {
      ...appointment,
      userId: userId || appointment.userId,
      createdByUser: userId || appointment.createdByUser,
    };
    this.store.appointments.push(enriched);
    return this.toDetailedView(enriched, userId);
  }

  update(id: string, updates: Partial<Appointment>, userId?: string): AppointmentDetailedView | undefined {
    const index = this.store.appointments.findIndex(
      (a) => a.id === id && (!userId || !a.userId || a.userId === userId || a.createdByUser === userId),
    );
    if (index === -1) return undefined;

    this.store.appointments[index] = {
      ...this.store.appointments[index],
      ...updates,
      updatedAt: new Date().toISOString(),
    };

    return this.toDetailedView(this.store.appointments[index], userId);
  }

  updateStatus(id: string, status: AppointmentStatus, userId?: string): AppointmentDetailedView | undefined {
    return this.update(id, { status }, userId);
  }

  delete(id: string, userId?: string): boolean {
    const index = this.store.appointments.findIndex(
      (a) => a.id === id && (!userId || !a.userId || a.userId === userId || a.createdByUser === userId),
    );
    if (index === -1) return false;
    this.store.appointments.splice(index, 1);
    return true;
  }

  toDetailedView(appt: Appointment, userId?: string): AppointmentDetailedView {
    const client = this.getClients(userId).find((c) => c.id === appt.clientId);
    const pet = this.getPets(userId).find((p) => p.id === appt.petId);
    const service = this.getServices(userId).find((s) => s.id === appt.serviceId);

    return {
      ...appt,
      clientName: client?.name || 'Cliente Desconhecido',
      clientPhone: client?.phone || '-',
      clientEmail: client?.email || '-',
      petName: pet?.name || 'Pet Desconhecido',
      petSpecies: pet?.species || '-',
      petBreed: pet?.breed || '-',
      serviceName: service?.name || 'Serviço Personalizado',
      serviceCategory: service?.category || 'CONSULTA',
      servicePrice: service?.price || 0,
      serviceColor: service?.colorHex || '#0284c7',
    };
  }
}

