'use client';

import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import dynamic from 'next/dynamic';
import {
  AuditLogEntry,
  ClinicRoomResource,
  ClinicService,
  EmailNotification,
  formatDateBR,
  Veterinario,
} from '@vetcare/shared';
import { ClientWithPets, TabType } from '../types/index';
import { TAB_LABELS, TAB_SUBTITLES } from '../config/constants';
import { loadCoreAppData, loadSupplementaryAppData } from '../services/api.service';
import { readCachedAppointments, writeCachedAppointments } from '../services/appointment-cache.service';
import { HolidayItem } from '../services/holiday.service';

// Hooks (Controllers)
import { useAppointments } from '../hooks/useAppointments';
import { useClients } from '../hooks/useClients';
import { useServiceCatalog } from '../hooks/useServiceCatalog';
import { useCalendarView } from '../hooks/useCalendarView';
import { useScheduleForm } from '../hooks/useScheduleForm';
import { useTutorForm } from '../hooks/useTutorForm';
import { usePetForm } from '../hooks/usePetForm';
import { useVeterinarios } from '../hooks/useVeterinarios';
import { useClinicResources } from '../hooks/useClinicResources';
import { useSubscription } from '../hooks/useSubscription';
import { useAuth } from '../context';

// Layout & View Components
import { Sidebar } from './layout/Sidebar';
import { Header } from './layout/Header';
import { DashboardTab } from './tabs/DashboardTab';
const LazyTabFallback = () => (
  <div className="flex min-h-48 items-center justify-center text-sm text-slate-400" role="status">
    Carregando seção...
  </div>
);

const ClientsTab = dynamic(() => import('./tabs/ClientsTab').then((module) => module.ClientsTab), { loading: LazyTabFallback });
const ServicesTab = dynamic(() => import('./tabs/ServicesTab').then((module) => module.ServicesTab), { loading: LazyTabFallback });
const VeterinariosTab = dynamic(() => import('./tabs/VeterinariosTab').then((module) => module.VeterinariosTab), { loading: LazyTabFallback });
const ClinicResourcesTab = dynamic(() => import('./tabs/ClinicResourcesTab').then((module) => module.ClinicResourcesTab), { loading: LazyTabFallback });
const CompletedTab = dynamic(() => import('./tabs/CompletedTab').then((module) => module.CompletedTab), { loading: LazyTabFallback });
const CancelledTab = dynamic(() => import('./tabs/CancelledTab').then((module) => module.CancelledTab), { loading: LazyTabFallback });
const ReportsTab = dynamic(() => import('./tabs/ReportsTab').then((module) => module.ReportsTab), { loading: LazyTabFallback });
const AuditTab = dynamic(() => import('./tabs/AuditTab').then((module) => module.AuditTab), { loading: LazyTabFallback });
const NotificationsTab = dynamic(() => import('./tabs/NotificationsTab').then((module) => module.NotificationsTab), { loading: LazyTabFallback });
const SupportTab = dynamic(() => import('./tabs/SupportTab').then((module) => module.SupportTab), { loading: LazyTabFallback });
const PlansTab = dynamic(() => import('./tabs/PlansTab').then((module) => module.PlansTab), { loading: LazyTabFallback });

// Modals
import type { PendingReschedule } from './modals/RescheduleConfirmModal';
const AppointmentDetailModal = dynamic(() => import('./modals/AppointmentDetailModal').then((module) => module.AppointmentDetailModal));
const NewAppointmentModal = dynamic(() => import('./modals/NewAppointmentModal').then((module) => module.NewAppointmentModal));
const NewTutorModal = dynamic(() => import('./modals/NewTutorModal').then((module) => module.NewTutorModal));
const NewPetModal = dynamic(() => import('./modals/NewPetModal').then((module) => module.NewPetModal));
const ServiceModal = dynamic(() => import('./modals/ServiceModal').then((module) => module.ServiceModal));
const VeterinarioModal = dynamic(() => import('./modals/VeterinarioModal').then((module) => module.VeterinarioModal));
const ClinicResourceModal = dynamic(() => import('./modals/ClinicResourceModal').then((module) => module.ClinicResourceModal));
const RescheduleConfirmModal = dynamic(() => import('./modals/RescheduleConfirmModal').then((module) => module.RescheduleConfirmModal));
import { ToastContainer, ToastMessage } from './ui/Toast';
import { ConfirmDialog } from './ui/ConfirmDialog';

export default function VetCareDashboard() {
  const { user } = useAuth();
  const cachedAppointments = useMemo(() => readCachedAppointments(user?.id), [user?.id]);
  const [activeTab, setActiveTab] = useState<TabType>('DASHBOARD');
  const [searchQuery, setSearchQuery] = useState('');
  const [holidays, setHolidays] = useState<HolidayItem[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLogEntry[]>([]);
  const [notifications, setNotifications] = useState<EmailNotification[]>([]);
  const [isServiceModalOpen, setIsServiceModalOpen] = useState(false);
  const [editingService, setEditingService] = useState<ClinicService | null>(null);
  const [isVeterinarioModalOpen, setIsVeterinarioModalOpen] = useState(false);
  const [editingVeterinario, setEditingVeterinario] = useState<Veterinario | null>(null);
  const [isResourceModalOpen, setIsResourceModalOpen] = useState(false);
  const [editingResource, setEditingResource] = useState<ClinicRoomResource | null>(null);
  const [initialLoading, setInitialLoading] = useState(cachedAppointments === null);
  const [appointmentsLoaded, setAppointmentsLoaded] = useState(cachedAppointments !== null);
  const [clientsLoading, setClientsLoading] = useState(true);
  const [veterinariosLoading, setVeterinariosLoading] = useState(true);
  const [resourcesLoading, setResourcesLoading] = useState(true);
  const initialLoadStarted = useRef(false);
  const [pendingReschedule, setPendingReschedule] = useState<PendingReschedule | null>(null);
  const [isConfirmLoading, setIsConfirmLoading] = useState(false);
  const [confirmAction, setConfirmAction] = useState<
    | { type: 'cancel' | 'delete'; appointmentId: string; petName: string }
    | { type: 'deleteClient'; clientId: string; clientName: string; petCount: number }
    | { type: 'deletePet'; clientId: string; petId: string; petName: string; clientName: string }
    | { type: 'deleteVeterinario'; veterinarioId: string; veterinarioName: string }
    | { type: 'deleteClinicResource'; resourceId: string; resourceName: string }
    | { type: 'deleteService'; serviceId: string; serviceName: string }
    | null
  >(null);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const addToast = useCallback((toast: Omit<ToastMessage, 'id'>) => {
    const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [...prev, { ...toast, id }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4500);
  }, []);

  // Hook: Agendamentos
  const {
    appointments,
    setAppointments,
    selectedAppointment,
    setSelectedAppointment,
    changeStatus,
    reschedule,
    cancel,
    remove,
    getFilteredAppointments,
  } = useAppointments(cachedAppointments ?? []);

  useEffect(() => {
    if (appointmentsLoaded) writeCachedAppointments(user?.id, appointments);
  }, [appointmentsLoaded, appointments, user?.id]);

  // Hook: Clientes e Pets
  const { clientes, setClients, addClient, editClient, removeClient, addPet, editPet, removePet } =
    useClients();

  const { veterinarios, setVeterinarios, addVeterinario, editVeterinario, removeVeterinario } =
    useVeterinarios();

  const {
    clinicResources,
    setClinicResources,
    addClinicResource,
    editClinicResource,
    removeClinicResource,
  } = useClinicResources();

  const {
    subscription,
    loading: subscriptionLoading,
    loadSubscription,
    hasFeature,
    changePlan,
    saveReminderSettings,
    setEarlyAccessFlag,
  } = useSubscription();

  // Hook: Catálogo de Serviços (Req 3.3)
  const { services, setServices, addService, editService, toggleServiceActive, removeService } =
    useServiceCatalog();

  // Hook: Calendário / Grade / Filtros de período
  const {
    periodFilter,
    handlePeriodChange,
    displayMode,
    setDisplayMode,
    gridDays,
    appointmentsByDateHour,
  } = useCalendarView(appointments);

  const loadSupplementaryData = useCallback(async () => {
    const [data] = await Promise.all([
      loadSupplementaryAppData(),
      loadSubscription().catch(() => null),
    ]);
    setAuditLogs(data.auditLogs);
    setNotifications(data.notifications);
    setHolidays(data.holidays);
  }, [loadSubscription]);

  // A agenda é priorizada; os demais dados chegam sem bloquear o painel.
  const loadData = useCallback(async () => {
    let supplementaryData: Promise<void> | undefined;
    try {
      await loadCoreAppData(({ key, value, failed }) => {
        switch (key) {
          case 'appointments':
            if (!failed) {
              setAppointments(value);
              setAppointmentsLoaded(true);
            }
            setInitialLoading(false);
            supplementaryData = loadSupplementaryData();
            break;
          case 'clientes':
            setClients(value);
            setClientsLoading(false);
            break;
          case 'services':
            setServices(value);
            break;
          case 'veterinarios':
            setVeterinarios(value);
            setVeterinariosLoading(false);
            break;
          case 'clinicResources':
            setClinicResources(value);
            setResourcesLoading(false);
            break;
        }

        // As abas auxiliares recebem estados de carregamento próprios.
      });

      await supplementaryData;
    } catch (err) {
      console.error('[VetCare Init Error]', err);
    } finally {
      setInitialLoading(false);
    }
  }, [setAppointments, setClients, setServices, setVeterinarios, setClinicResources, loadSupplementaryData]);

  useEffect(() => {
    if (!subscription) return;
    if (activeTab === 'RELATORIOS' && !hasFeature('XML_REPORTS')) {
      setActiveTab('DASHBOARD');
    } else if (activeTab === 'SUPORTE' && !hasFeature('WHATSAPP_SUPPORT')) {
      setActiveTab('DASHBOARD');
    }
  }, [subscription, activeTab, hasFeature]);

  useEffect(() => {
    if (initialLoadStarted.current) return;
    initialLoadStarted.current = true;
    loadData();
  }, [loadData]);

  // Hook: Formulário de Agendamento (Criação e Edição)
  const scheduleForm = useScheduleForm(
    clientes,
    services,
    async (saved, isEdit) => {
      if (isEdit) {
        setAppointments((prev) => prev.map((a) => (a.id === saved.id ? saved : a)));
        addToast({
          type: 'success',
          title: 'Consulta atualizada',
          message: `Agendamento de ${saved.petName} salvo com sucesso no banco de dados.`,
        });
      } else {
        setAppointments((prev) => [saved, ...prev]);
      }
      // Recarrega auditoria e notificações
      loadSupplementaryData();
    },
    veterinarios,
    user?.name,
    clinicResources,
  );

  // Hook: Formulário de Tutor (Criação e Edição)
  const tutorForm = useTutorForm(async (savedClient, isEdit) => {
    if (!isEdit) {
      scheduleForm.selectTutor(savedClient);
    }
    loadSupplementaryData();
    addToast({
      type: 'success',
      title: isEdit ? 'Tutor atualizado' : 'Tutor cadastrado',
      message: `${savedClient.name} salvo com sucesso no banco de dados.`,
    });
  });

  // Hook: Formulário de Pet (Criação e Edição)
  const petForm = usePetForm(async (savedPet, isEdit) => {
    scheduleForm.addPetToSelectedClient(savedPet, isEdit);
    loadSupplementaryData();
    addToast({
      type: 'success',
      title: isEdit ? 'Pet atualizado' : 'Pet cadastrado',
      message: `${savedPet.name} salvo com sucesso no banco de dados.`,
    });
  });

  const currentMonthAppointmentsCount = useMemo(() => {
    const now = new Date();
    const year = now.getFullYear();
    const month = now.getMonth();
    return appointments.filter((appt) => {
      if (appt.status === 'CANCELADO') return false;
      const start = new Date(appt.startTime);
      return start.getFullYear() === year && start.getMonth() === month;
    }).length;
  }, [appointments]);

  const guardTutorCreation = useCallback((): boolean => {
    if (!subscription) return true;
    const limit = subscription.limits.tutors;
    const current = Math.max(subscription.usage.tutors, clientes.length);
    if (limit !== null && Number.isFinite(limit) && current >= limit) {
      addToast({
        type: 'warning',
        title: 'Limite de tutores atingido',
        message: `Seu plano ${subscription.plan} permite até ${limit} tutores cadastrados. Faça upgrade em "Meu Plano" para cadastrar mais.`,
      });
      return false;
    }
    return true;
  }, [subscription, clientes.length, addToast]);

  const guardPetCreation = useCallback(
    (client: ClientWithPets): boolean => {
      if (!subscription) return true;
      const limit = subscription.limits.petsPerTutor;
      if (limit !== null && Number.isFinite(limit) && client.pets.length >= limit) {
        addToast({
          type: 'warning',
          title: 'Limite de pets atingido',
          message: `Seu plano ${subscription.plan} permite até ${limit} ${limit === 1 ? 'pet' : 'pets'} por tutor. Faça upgrade em "Meu Plano" para adicionar mais animais a ${client.name}.`,
        });
        return false;
      }
      return true;
    },
    [subscription, addToast],
  );

  const guardVeterinarioCreation = useCallback((): boolean => {
    if (!subscription) return true;
    const limit = subscription.limits.veterinarians;
    const current = Math.max(subscription.usage.veterinarians, veterinarios.length);
    if (limit !== null && Number.isFinite(limit) && current >= limit) {
      addToast({
        type: 'warning',
        title: 'Limite de veterinários atingido',
        message: `Seu plano ${subscription.plan} permite até ${limit} ${limit === 1 ? 'veterinário' : 'veterinários'} na equipe. Faça upgrade em "Meu Plano" para ampliar.`,
      });
      return false;
    }
    return true;
  }, [subscription, veterinarios.length, addToast]);

  const guardAppointmentCreation = useCallback((): boolean => {
    if (!subscription) return true;
    const limit = subscription.limits.monthlyAppointments;
    const current = Math.max(
      subscription.usage.monthlyAppointments,
      currentMonthAppointmentsCount,
    );
    if (limit !== null && Number.isFinite(limit) && current >= limit) {
      addToast({
        type: 'warning',
        title: 'Limite mensal de agendamentos atingido',
        message: `Seu plano ${subscription.plan} permite até ${limit} agendamentos neste mês. Faça upgrade em "Meu Plano" para criar novos agendamentos.`,
      });
      return false;
    }
    return true;
  }, [subscription, currentMonthAppointmentsCount, addToast]);

  const guardServiceCreation = useCallback((): boolean => {
    if (!hasFeature('CREATE_CUSTOM_SERVICES')) {
      addToast({
        type: 'warning',
        title: 'Recurso indisponível no plano',
        message:
          'A criação de serviços personalizados está disponível a partir do plano Básico. Faça upgrade em "Meu Plano" para liberar.',
      });
      return false;
    }
    return true;
  }, [hasFeature, addToast]);

  const handleOpenNewTutor = useCallback(() => {
    if (!guardTutorCreation()) return;
    tutorForm.openModal();
  }, [guardTutorCreation, tutorForm]);

  const handleOpenNewPet = useCallback(
    (client: ClientWithPets) => {
      if (!guardPetCreation(client)) return;
      petForm.openForTutor(client);
    },
    [guardPetCreation, petForm],
  );

  const handleOpenNewAppointment = useCallback(
    (dateIso?: string, hour?: string) => {
      if (!guardAppointmentCreation()) return;
      scheduleForm.openModal(dateIso, hour);
    },
    [guardAppointmentCreation, scheduleForm],
  );

  const handleScheduleForClient = useCallback(
    (client: ClientWithPets) => {
      if (!guardAppointmentCreation()) return;
      scheduleForm.selectTutor(client);
      scheduleForm.openModal();
    },
    [guardAppointmentCreation, scheduleForm],
  );

  const handleOpenNewService = useCallback(() => {
    if (!guardServiceCreation()) return;
    setEditingService(null);
    setIsServiceModalOpen(true);
  }, [guardServiceCreation]);

  const handleOpenNewVeterinario = useCallback(() => {
    if (!guardVeterinarioCreation()) return;
    setEditingVeterinario(null);
    setIsVeterinarioModalOpen(true);
  }, [guardVeterinarioCreation]);

  // Agendamentos filtrados
  const filteredAppointments = useMemo(
    () => getFilteredAppointments(activeTab, searchQuery),
    [getFilteredAppointments, activeTab, searchQuery],
  );

  const isGridViewportLocked =
    activeTab === 'DASHBOARD' && displayMode === 'Calendario_WEEK';

  return (
    <div
      className={`relative text-slate-800 antialiased bg-slate-50 flex ${
        isGridViewportLocked ? 'h-dvh overflow-hidden' : 'min-h-dvh'
      }`}
    >
      {/* Trilho contínuo da barra lateral para cobrir toda a altura da página */}
      <div
        aria-hidden="true"
        className="sidebar-rail pointer-events-none absolute inset-y-0 left-0 bg-slate-900 z-40"
      />

      {/* SIDEBAR */}
      {/* Sidebar Fixa (Desktop) */}
      <Sidebar
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        features={subscription?.features}
      />

      {/* ÁREA PRINCIPAL */}
      <main
        className={`main-content flex-1 min-w-0 flex flex-col ${
          isGridViewportLocked ? 'h-dvh overflow-hidden' : 'min-h-dvh'
        }`}
      >
        {/* HEADER */}
        <Header
          activeTab={activeTab}
          setActiveTab={setActiveTab}
          plan={subscription?.plan}
          periodFilter={periodFilter}
          onPeriodChange={handlePeriodChange}
          displayMode={displayMode}
          setDisplayMode={setDisplayMode}
        />

        {/* CONTEÚDO PRINCIPAL DA ABA */}
        <div
          key={activeTab}
          className={`screen-content-transition flex-1 min-h-0 flex flex-col px-[var(--vc-page-pad-x)] py-[var(--vc-page-pad-y)] ${
            isGridViewportLocked ? 'overflow-hidden' : ''
          }`}
        >
          {/* Título & Subtítulo da Seção */}
          <div
            className={`${
              isGridViewportLocked ? 'mb-2 shrink-0' : 'mb-3.5'
            } flex flex-wrap items-baseline justify-between gap-x-4 gap-y-0.5`}
          >
            <div className="min-w-0">
              <h1
                className={`font-bold text-slate-800 leading-tight ${
                  isGridViewportLocked ? 'text-lg sm:text-xl' : 'text-xl sm:text-2xl'
                }`}
              >
                {TAB_LABELS[activeTab]}
              </h1>
              <p className="text-slate-500 text-xs sm:text-[13px] mt-0.5 truncate">
                {TAB_SUBTITLES[activeTab]}
              </p>
            </div>
          </div>

          {/* Renderização condicional de Abas */}
          {activeTab === 'DASHBOARD' && (
            <DashboardTab
              loading={initialLoading}
              searchQuery={searchQuery}
              onSearchQueryChange={setSearchQuery}
              displayMode={displayMode}
              appointments={getFilteredAppointments('DASHBOARD', '')}
              services={services}
              gridDays={gridDays}
              periodFilter={periodFilter}
              appointmentsByDateHour={appointmentsByDateHour}
              holidays={holidays}
              onSelectAppointment={(a) => setSelectedAppointment(a)}
              onSelectSlot={(dateIso, hour) => handleOpenNewAppointment(dateIso, hour)}
              onRequestReschedule={(appointment, targetDateIso, targetHour) =>
                setPendingReschedule({ appointment, targetDateIso, targetHour })
              }
              onOpenNewAppointmentModal={() => handleOpenNewAppointment()}
            />
          )}

          {activeTab === 'CLIENTES' && (
            <ClientsTab
              clientes={clientes}
              loading={clientsLoading}
              onOpenNewTutorModal={handleOpenNewTutor}
              onOpenNewPetModal={handleOpenNewPet}
              onEditClient={tutorForm.openForEdit}
              onEditPet={petForm.openForEdit}
              onDeletePet={(client, pet) =>
                setConfirmAction({
                  type: 'deletePet',
                  clientId: client.id,
                  petId: pet.id,
                  petName: pet.name,
                  clientName: client.name,
                })
              }
              onDeleteClient={(clientId, clientName) => {
                const client = clientes.find((item) => item.id === clientId);
                setConfirmAction({
                  type: 'deleteClient',
                  clientId,
                  clientName,
                  petCount: client?.pets.length ?? 0,
                });
              }}
              onScheduleForClient={handleScheduleForClient}
            />
          )}

          {activeTab === 'SERVICOS' && (
            <ServicesTab
              services={services}
              canCreateServices={hasFeature('CREATE_CUSTOM_SERVICES')}
              onGoToPlans={() => setActiveTab('PLANOS')}
              onOpenNewServiceModal={handleOpenNewService}
              onEditService={(srv) => {
                setEditingService(srv);
                setIsServiceModalOpen(true);
              }}
              onToggleActive={toggleServiceActive}
              onDeleteService={(serviceId, serviceName) =>
                setConfirmAction({
                  type: 'deleteService',
                  serviceId,
                  serviceName,
                })
              }
            />
          )}

          {activeTab === 'VETERINARIOS' && (
            <VeterinariosTab
              veterinarios={veterinarios}
              loading={veterinariosLoading}
              onCreate={handleOpenNewVeterinario}
              onEdit={(veterinario) => {
                setEditingVeterinario(veterinario);
                setIsVeterinarioModalOpen(true);
              }}
              onDelete={(veterinario) =>
                setConfirmAction({
                  type: 'deleteVeterinario',
                  veterinarioId: veterinario.id,
                  veterinarioName: veterinario.nome,
                })
              }
            />
          )}

          {activeTab === 'CONSULTORIOS' && (
            <ClinicResourcesTab
              resources={clinicResources}
              loading={resourcesLoading}
              onCreate={() => {
                setEditingResource(null);
                setIsResourceModalOpen(true);
              }}
              onEdit={(resource) => {
                setEditingResource(resource);
                setIsResourceModalOpen(true);
              }}
              onDelete={(resource) =>
                setConfirmAction({
                  type: 'deleteClinicResource',
                  resourceId: resource.id,
                  resourceName: resource.name,
                })
              }
            />
          )}

          {activeTab === 'CONSULTAS_REALIZADAS' && (
            <CompletedTab
              appointments={filteredAppointments}
              onSelectAppointment={(a) => setSelectedAppointment(a)}
            />
          )}

          {activeTab === 'CANCELADAS' && (
            <CancelledTab
              appointments={filteredAppointments}
              onSelectAppointment={(a) => setSelectedAppointment(a)}
            />
          )}

          {activeTab === 'RELATORIOS' && (
            <ReportsTab
              appointments={appointments}
              services={services}
              veterinarios={veterinarios}
              canExportReports={hasFeature('XML_REPORTS')}
              onGoToPlans={() => setActiveTab('PLANOS')}
            />
          )}

          {activeTab === 'HISTORICO' && (
            <AuditTab
              logs={auditLogs}
              plan={subscription?.plan}
              onGoToPlans={() => setActiveTab('PLANOS')}
            />
          )}

          {activeTab === 'SUPORTE' && (
            <SupportTab
              subscription={subscription}
              onToggleEarlyAccess={setEarlyAccessFlag}
              onGoToPlans={() => setActiveTab('PLANOS')}
            />
          )}

          {activeTab === 'PLANOS' && (
            <PlansTab
              subscription={subscription}
              loading={subscriptionLoading}
              onChangePlan={changePlan}
              onSaveReminders={saveReminderSettings}
              onNotify={addToast}
            />
          )}
        </div>
      </main>

      {/* MODAIS */}
      {/* 1. Detalhes do Agendamento */}
      <AppointmentDetailModal
        appointment={selectedAppointment}
        onClose={() => setSelectedAppointment(null)}
        onEdit={(appt) => {
          setSelectedAppointment(null);
          scheduleForm.openForEdit(appt);
        }}
        onUpdateStatus={async (id, status) => {
          await changeStatus(id, status);
          void loadSupplementaryData();
        }}
        onCancel={(id) => {
          setConfirmAction({
            type: 'cancel',
            appointmentId: id,
            petName: selectedAppointment?.petName || 'este pet',
          });
        }}
        onDelete={(id) => {
          setConfirmAction({
            type: 'delete',
            appointmentId: id,
            petName: selectedAppointment?.petName || 'este pet',
          });
        }}
      />

      {/* 2. Agendamento (Criação e Edição) */}
      <NewAppointmentModal
        isOpen={scheduleForm.isOpen}
        isEditing={Boolean(scheduleForm.editingAppointment)}
        onClose={scheduleForm.closeModal}
        tutorSearchInput={scheduleForm.tutorSearchInput}
        setTutorSearchInput={scheduleForm.setTutorSearchInput}
        isTutorDropdownOpen={scheduleForm.isTutorDropdownOpen}
        setIsTutorDropdownOpen={scheduleForm.setIsTutorDropdownOpen}
        selectedClient={scheduleForm.selectedClient}
        tutorRecommendations={scheduleForm.tutorRecommendations}
        onSelectTutor={scheduleForm.selectTutor}
        onClearTutor={scheduleForm.clearTutor}
        onOpenNewTutorModal={handleOpenNewTutor}
        onOpenNewPetModal={handleOpenNewPet}
        petId={scheduleForm.petId}
        setPetId={scheduleForm.setPetId}
        selectedPetIds={scheduleForm.selectedPetIds}
        onTogglePet={scheduleForm.togglePetSelection}
        serviceId={scheduleForm.serviceId}
        onServiceChange={scheduleForm.handleServiceChange}
        services={services}
        clinicResources={clinicResources}
        resourceId={scheduleForm.resourceId}
        setResourceId={scheduleForm.setResourceId}
        veterinarios={veterinarios}
        vetName={scheduleForm.vetName}
        setVetName={scheduleForm.setVetName}
        date={scheduleForm.date}
        setDate={scheduleForm.setDate}
        time={scheduleForm.time}
        setTime={scheduleForm.setTime}
        duration={scheduleForm.duration}
        setDuration={scheduleForm.setDuration}
        notes={scheduleForm.notes}
        setNotes={scheduleForm.setNotes}
        submitting={scheduleForm.submitting}
        errorMessage={scheduleForm.errorMessage}
        isEmergencyMode={scheduleForm.isEmergencyMode}
        onApplyEmergency={scheduleForm.applyEmergencyNow}
        conflictingAppointment={scheduleForm.conflictingAppointment}
        onSubmit={scheduleForm.handleSubmit}
        tutorInputRef={scheduleForm.tutorInputRef}
        dateCheckResult={scheduleForm.dateCheckResult}
        checkingDate={scheduleForm.checkingDate}
        showHolidayConfirmation={scheduleForm.showHolidayConfirmation}
        confirmHolidayAndSave={scheduleForm.confirmHolidayAndSave}
        dismissHolidayPrompt={scheduleForm.dismissHolidayPrompt}
      />

      {/* 3. Tutor (Criação e Edição) */}
      {tutorForm.isOpen && <NewTutorModal
        isOpen={tutorForm.isOpen}
        isEditing={Boolean(tutorForm.editingClient)}
        onClose={tutorForm.closeModal}
        name={tutorForm.name}
        setName={tutorForm.setName}
        phone={tutorForm.phone}
        setPhone={tutorForm.setPhone}
        email={tutorForm.email}
        setEmail={tutorForm.setEmail}
        cpf={tutorForm.cpf}
        setCpf={tutorForm.setCpf}
        submitting={tutorForm.submitting}
        error={tutorForm.error}
        onSubmit={(e) => {
          e.preventDefault();
          tutorForm.submit(addClient, editClient);
        }}
      />}

      {/* 4. Pet (Criação e Edição) */}
      {petForm.selectedTutor && <NewPetModal
        selectedTutor={petForm.selectedTutor}
        isEditing={Boolean(petForm.editingPet)}
        onClose={petForm.close}
        name={petForm.name}
        setName={petForm.setName}
        species={petForm.species}
        setSpecies={petForm.setSpecies}
        breed={petForm.breed}
        setBreed={petForm.setBreed}
        sex={petForm.sex}
        setSex={petForm.setSex}
        birthDate={petForm.birthDate}
        setBirthDate={petForm.setBirthDate}
        weightKg={petForm.weightKg}
        setWeightKg={petForm.setWeightKg}
        notes={petForm.notes}
        setNotes={petForm.setNotes}
        submitting={petForm.submitting}
        error={petForm.error}
        onSubmit={(e) => {
          e.preventDefault();
          petForm.submit(addPet, editPet);
        }}
      />}

      {/* 5. Serviço Clínico (Criação e Edição) */}
      <ServiceModal
        isOpen={isServiceModalOpen}
        editingService={editingService}
        onClose={() => {
          setIsServiceModalOpen(false);
          setEditingService(null);
        }}
        onSave={async (srv, editingId) => {
          if (editingId) {
            await editService(editingId, srv);
            addToast({
              type: 'success',
              title: 'Serviço atualizado',
              message: `${srv.name || 'Serviço'} salvo com sucesso no banco de dados.`,
            });
          } else {
            await addService(srv);
            addToast({
              type: 'success',
              title: 'Serviço cadastrado',
              message: `${srv.name || 'Serviço'} adicionado ao catálogo.`,
            });
          }
          loadSupplementaryData();
        }}
      />

      <VeterinarioModal
        isOpen={isVeterinarioModalOpen}
        editingVeterinario={editingVeterinario}
        onClose={() => {
          setIsVeterinarioModalOpen(false);
          setEditingVeterinario(null);
        }}
        onSave={async (data, editingId) => {
          if (editingId) {
            await editVeterinario(editingId, data);
            addToast({
              type: 'success',
              title: 'Veterinário atualizado',
              message: `${data.nome} foi atualizado com sucesso.`,
            });
          } else {
            await addVeterinario(data);
            addToast({
              type: 'success',
              title: 'Veterinário cadastrado',
              message: `${data.nome} foi adicionado à equipe.`,
            });
          }
          loadSupplementaryData();
        }}
      />

      <ClinicResourceModal
        isOpen={isResourceModalOpen}
        editingResource={editingResource}
        onClose={() => {
          setIsResourceModalOpen(false);
          setEditingResource(null);
        }}
        onSave={async (data, editingId) => {
          if (editingId) {
            await editClinicResource(editingId, data);
            addToast({
              type: 'success',
              title: 'Sala atualizada',
              message: `${data.name} foi atualizada com sucesso.`,
            });
          } else {
            await addClinicResource(data);
            addToast({
              type: 'success',
              title: 'Sala cadastrada',
              message: `${data.name} foi adicionada aos consultórios.`,
            });
          }
          loadSupplementaryData();
        }}
      />

      {/* 6. Confirmação de Remarcação (Drag & Drop na Grade) */}
      {pendingReschedule && <RescheduleConfirmModal
        pending={pendingReschedule}
        onCancel={() => setPendingReschedule(null)}
        onConfirm={async (appointmentId, newStartTimeIso, durationMinutes) => {
          const targetInfo = pendingReschedule;
          const result = await reschedule(appointmentId, newStartTimeIso, durationMinutes);
          setPendingReschedule(null);
          loadSupplementaryData();
          addToast({
            type: result.warning ? 'warning' : 'success',
            title: 'Agendamento remarcado',
            message: targetInfo
              ? `${targetInfo.appointment.petName} remarcado para ${formatDateBR(newStartTimeIso)} às ${targetInfo.targetHour}.`
              : 'Horário atualizado com sucesso.',
          });
        }}
      />}

      {/* Diálogo de Confirmação: Cancelar ou Excluir Agendamento */}
      <ConfirmDialog
        isOpen={Boolean(confirmAction)}
        title={
          confirmAction?.type === 'deleteClient'
            ? 'Excluir tutor e pets'
            : confirmAction?.type === 'deletePet'
              ? 'Excluir pet'
              : confirmAction?.type === 'deleteService'
                ? 'Excluir serviço clínico'
                : confirmAction?.type === 'deleteVeterinario'
                  ? 'Excluir veterinário'
                  : confirmAction?.type === 'deleteClinicResource'
                    ? 'Excluir consultório / sala'
                    : confirmAction?.type === 'delete'
                    ? 'Excluir Agendamento'
                    : 'Cancelar Consulta'
        }
        message={
          confirmAction?.type === 'deleteClient'
            ? `Tem certeza que deseja excluir o tutor ${confirmAction.clientName} e ${confirmAction.petCount} ${confirmAction.petCount === 1 ? 'pet vinculado' : 'pets vinculados'}? Essa acao e permanente.`
            : confirmAction?.type === 'deletePet'
              ? `Tem certeza que deseja excluir permanentemente o pet ${confirmAction.petName} de ${confirmAction.clientName}? Agendamentos e atendimentos vinculados a este pet também serão removidos.`
              : confirmAction?.type === 'deleteService'
                ? `Deseja excluir permanentemente o serviço ${confirmAction.serviceName} do catálogo? Os agendamentos existentes serão mantidos, mas podem deixar de exibir os dados deste serviço.`
                : confirmAction?.type === 'deleteVeterinario'
                  ? `Tem certeza que deseja excluir ${confirmAction.veterinarioName} da equipe? Registros de atendimento vinculados podem impedir a exclusão.`
                  : confirmAction?.type === 'deleteClinicResource'
                    ? `Tem certeza que deseja excluir ${confirmAction.resourceName}? Agendamentos vinculados perderão essa referência.`
                    : confirmAction?.type === 'delete'
                    ? `Tem certeza que deseja excluir permanentemente o agendamento de ${confirmAction.petName}? Esta ação remove o registro de tudo, inclusive do banco de dados.`
                    : `Deseja cancelar a consulta de ${confirmAction?.petName}? Ela continuará visível na grade com o status Cancelado.`
        }
        confirmLabel={confirmAction?.type === 'cancel' ? 'Sim, Cancelar' : 'Sim, Excluir'}
        cancelLabel="Voltar"
        loadingLabel={confirmAction?.type === 'cancel' ? 'Cancelando...' : 'Excluindo...'}
        isLoading={isConfirmLoading}
        isDestructive={confirmAction?.type !== 'cancel'}
        onCancel={() => {
          if (!isConfirmLoading) setConfirmAction(null);
        }}
        onConfirm={async () => {
          if (!confirmAction || isConfirmLoading) return;
          const action = confirmAction;
          setIsConfirmLoading(true);
          try {
            if (action.type === 'deleteClient') {
              await removeClient(action.clientId);
              addToast({
                type: 'success',
                title: 'Tutor excluido',
                message: `${action.clientName} e seus pets vinculados foram removidos.`,
              });
            } else if (action.type === 'deletePet') {
              await removePet(action.clientId, action.petId);
              addToast({
                type: 'success',
                title: 'Pet excluído',
                message: `${action.petName} foi removido de ${action.clientName}.`,
              });
            } else if (action.type === 'deleteService') {
              await removeService(action.serviceId);
              addToast({
                type: 'success',
                title: 'Serviço excluído',
                message: `${action.serviceName} foi removido do catálogo.`,
              });
            } else if (action.type === 'deleteVeterinario') {
              await removeVeterinario(action.veterinarioId);
              addToast({
                type: 'success',
                title: 'Veterinário excluído',
                message: `${action.veterinarioName} foi removido da equipe.`,
              });
            } else if (action.type === 'deleteClinicResource') {
              await removeClinicResource(action.resourceId);
              addToast({
                type: 'success',
                title: 'Sala excluída',
                message: `${action.resourceName} foi removida.`,
              });
            } else if (action.type === 'cancel') {
              await cancel(action.appointmentId);
              addToast({
                type: 'warning',
                title: 'Consulta cancelada',
                message: `O agendamento de ${action.petName} foi marcado como Cancelado e mantido na grade.`,
              });
            } else {
              await remove(action.appointmentId);
              addToast({
                type: 'success',
                title: 'Agendamento excluído',
                message: `O agendamento de ${action.petName} foi removido permanentemente do sistema e do banco.`,
              });
            }
            void loadSupplementaryData();
          } catch (err: any) {
            addToast({
              type: 'error',
              title: 'Erro na operação',
              message: err?.message || 'Não foi possível concluir a ação.',
            });
          } finally {
            setIsConfirmLoading(false);
            setConfirmAction(null);
          }
        }}
      />

      {/* Notificações Toast */}
      <ToastContainer
        toasts={toasts}
        onDismiss={(id) => setToasts((prev) => prev.filter((t) => t.id !== id))}
      />
    </div>
  );
}
