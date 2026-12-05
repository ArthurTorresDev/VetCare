import { fetchAppointments } from './appointment.service';
import { fetchClients } from './client.service';
import { fetchServices } from './service.service';
import { fetchAuditLogs } from './audit.service';
import { fetchNotifications } from './notification.service';
import { fetchHolidays } from './holiday.service';
import { fetchVeterinarios } from './clinical-ops.service';

export async function loadCoreAppData() {
  const [appointmentsResult, clientesResult, servicesResult, veterinariosResult] =
    await Promise.allSettled([
      fetchAppointments(),
      fetchClients(),
      fetchServices(),
      fetchVeterinarios(),
    ]);

  return {
    appointments: appointmentsResult.status === 'fulfilled' ? appointmentsResult.value : [],
    clientes: clientesResult.status === 'fulfilled' ? clientesResult.value : [],
    services: servicesResult.status === 'fulfilled' ? servicesResult.value : [],
    veterinarios: veterinariosResult.status === 'fulfilled' ? veterinariosResult.value : [],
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
