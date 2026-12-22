import { fetchAppointments } from './appointment.service';
import { fetchClients } from './client.service';
import { fetchServices } from './service.service';
import { fetchAuditLogs } from './audit.service';
import { fetchNotifications } from './notification.service';
import { fetchHolidays } from './holiday.service';
import { fetchVeterinarios } from './clinical-ops.service';
import { fetchClinicResources } from './clinic-resource.service';

export interface CoreAppData {
  appointments: Awaited<ReturnType<typeof fetchAppointments>>;
  clientes: Awaited<ReturnType<typeof fetchClients>>;
  services: Awaited<ReturnType<typeof fetchServices>>;
  veterinarios: Awaited<ReturnType<typeof fetchVeterinarios>>;
  clinicResources: Awaited<ReturnType<typeof fetchClinicResources>>;
}

export type CoreAppDataUpdate = {
  [K in keyof CoreAppData]: { key: K; value: CoreAppData[K]; failed?: boolean };
}[keyof CoreAppData];

export async function loadCoreAppData(onUpdate?: (update: CoreAppDataUpdate) => void) {
  const data: CoreAppData = {
    appointments: [],
    clientes: [],
    services: [],
    veterinarios: [],
    clinicResources: [],
  };

  const load = async <K extends keyof CoreAppData>(
    key: K,
    fetchData: () => Promise<CoreAppData[K]>,
  ) => {
    try {
      const value = await fetchData();
      data[key] = value;
      onUpdate?.({ key, value } as CoreAppDataUpdate);
    } catch {
      onUpdate?.({ key, value: data[key], failed: true } as CoreAppDataUpdate);
    }
  };

  // Carrega a agenda primeiro e só depois inicia consultas auxiliares para
  // reduzir concorrência no backend durante a primeira pintura do painel.
  await load('appointments', fetchAppointments);
  await Promise.all([
    load('clientes', fetchClients),
    load('services', fetchServices),
    load('veterinarios', fetchVeterinarios),
    load('clinicResources', fetchClinicResources),
  ]);

  return {
    ...data,
  };
}

export async function loadSupplementaryAppData() {
  const currentYear = new Date().getFullYear();
  const [auditLogsResult, notificationsResult, holidaysResult] = await Promise.allSettled([
    fetchAuditLogs(),
    fetchNotifications(),
    fetchHolidays(currentYear),
  ]);

  return {
    auditLogs: auditLogsResult.status === 'fulfilled' ? auditLogsResult.value : [],
    notifications: notificationsResult.status === 'fulfilled' ? notificationsResult.value : [],
    holidays: holidaysResult.status === 'fulfilled' ? holidaysResult.value : [],
  };
}
