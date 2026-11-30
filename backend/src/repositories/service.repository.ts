import { ClinicService } from '@vetcare/shared';
import { InMemoryStore } from '../models/in-memory.store.js';

export class ServiceRepository {
  private store: InMemoryStore;

  constructor(store: InMemoryStore = InMemoryStore.getInstance()) {
    this.store = store;
  }

  findAll(onlyActive = false, userId?: string): ClinicService[] {
    let list = this.store.services;
    if (userId) {
      list = list.filter((s) => !s.userId || s.userId === userId);
    }
    if (onlyActive) {
      return list.filter((s) => s.isActive);
    }
    return list;
  }

  findById(id: string, userId?: string): ClinicService | undefined {
    return this.store.services.find(
      (s) => s.id === id && (!userId || !s.userId || s.userId === userId),
    );
  }

  create(serviceData: Omit<ClinicService, 'id'>, userId?: string): ClinicService {
    const newService: ClinicService = {
      id: `s_${Date.now()}`,
      userId,
      name: serviceData.name.trim(),
      category: serviceData.category,
      durationMinutes: serviceData.durationMinutes,
      price: serviceData.price,
      colorHex: serviceData.colorHex || '#0284c7',
      description: serviceData.description?.trim(),
      isActive: serviceData.isActive ?? true,
      requiredProfessional: serviceData.requiredProfessional?.trim(),
      requiredResource: serviceData.requiredResource?.trim(),
      instructions: serviceData.instructions?.trim(),
    };
    this.store.services.push(newService);
    return newService;
  }

  update(id: string, updates: Partial<ClinicService>, userId?: string): ClinicService | undefined {
    const index = this.store.services.findIndex(
      (s) => s.id === id && (!userId || !s.userId || s.userId === userId),
    );
    if (index === -1) return undefined;

    this.store.services[index] = {
      ...this.store.services[index],
      ...updates,
    };
    return this.store.services[index];
  }

  delete(id: string, userId?: string): boolean {
    const initialLen = this.store.services.length;
    this.store.services = this.store.services.filter(
      (s) => !(s.id === id && (!userId || !s.userId || s.userId === userId)),
    );
    return this.store.services.length < initialLen;
  }
}

