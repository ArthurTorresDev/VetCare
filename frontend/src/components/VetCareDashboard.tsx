'use client';

import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import {
  AuditLogEntry,
  ClinicService,
  EmailNotification,
  formatDateBR,
  Veterinario,
} from '@vetcare/shared';
import { TabType } from '../types/index';
import { TAB_LABELS, TAB_SUBTITLES } from '../config/constants';
import { loadCoreAppData, loadSupplementaryAppData } from '../services/api.service';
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
import { useAuth } from '../context';

// Layout & View Components
import { Sidebar } from './layout/Sidebar';
import { Header } from './layout/Header';
import { DashboardTab } from './tabs/DashboardTab';
import { ClientsTab } from './tabs/ClientsTab';
import { ServicesTab } from './tabs/ServicesTab';
import { VeterinariosTab } from './tabs/VeterinariosTab';
import { CompletedTab } from './tabs/CompletedTab';
import { CancelledTab } from './tabs/CancelledTab';
import { ReportsTab } from './tabs/ReportsTab';
import { AuditTab } from './tabs/AuditTab';
import { NotificationsTab } from './tabs/NotificationsTab';

// Modals
import { AppointmentDetailModal } from './modals/AppointmentDetailModal';
import { NewAppointmentModal } from './modals/NewAppointmentModal';
import { NewTutorModal } from './modals/NewTutorModal';
import { NewPetModal } from './modals/NewPetModal';
import { ServiceModal } from './modals/ServiceModal';
import { VeterinarioModal } from './modals/VeterinarioModal';
import { RescheduleConfirmModal, PendingReschedule } from './modals/RescheduleConfirmModal';
import { ToastContainer, ToastMessage } from './ui/Toast';
import { ConfirmDialog } from './ui/ConfirmDialog';

export default function VetCareDashboard() {
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState<TabType>('DASHBOARD');
  const [searchQuery, setSearchQuery] = useState('');
  const [holidays, setHolidays] = useState<HolidayItem[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLogEntry[]>([]);
  const [notifications, setNotifications] = useState<EmailNotification[]>([]);
  const [isServiceModalOpen, setIsServiceModalOpen] = useState(false);
  const [editingService, setEditingService] = useState<ClinicService | null>(null);
  const [isVeterinarioModalOpen, setIsVeterinarioModalOpen] = useState(false);
  const [editingVeterinario, setEditingVeterinario] = useState<Veterinario | null>(null);
  const [initialLoading, setInitialLoading] = useState(true);
  const initialLoadStarted = useRef(false);
  const [pendingReschedule, setPendingReschedule] = useState<PendingReschedule | null>(null);
  const [confirmAction, setConfirmAction] = useState<
    | { type: 'cancel' | 'delete'; appointmentId: string; petName: string }
    | { type: 'deleteClient'; clientId: string; clientName: string; petCount: number }
    | { type: 'deleteVeterinario'; veterinarioId: string; veterinarioName: string }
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
  } = useAppointments();

  // Hook: Clientes e Pets
  const { clientes, setClients, addClient, editClient, removeClient, addPet, editPet } =
    useClients();

  const { veterinarios, setVeterinarios, addVeterinario, editVeterinario, removeVeterinario } =
    useVeterinarios();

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
    const data = await loadSupplementaryAppData();
    setAuditLogs(data.auditLogs);
    setNotifications(data.notifications);
    setHolidays(data.holidays);
  }, []);

  // Exibe agenda, tutores e serviços assim que estiverem prontos;
  // auditoria, notificações e feriados continuam carregando em paralelo.
  const loadData = useCallback(async () => {
    const supplementaryData = loadSupplementaryData();
    try {
      const coreData = await loadCoreAppData();
      setAppointments(coreData.appointments);
      setClients(coreData.clientes);
      setServices(coreData.services);
      setVeterinarios(coreData.veterinarios);
      setInitialLoading(false);

      await supplementaryData;
    } catch (err) {
      console.error('[VetCare Init Error]', err);
    } finally {
      setInitialLoading(false);
    }
  }, [setAppointments, setClients, setServices, setVeterinarios, loadSupplementaryData]);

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

  // Agendamentos filtrados
  const filteredAppointments = useMemo(
    () => getFilteredAppointments(activeTab, searchQuery),
    [getFilteredAppointments, activeTab, searchQuery],
  );

  return (
    <div className="text-slate-800 antialiased min-h-screen bg-slate-50 flex">
      {/* SIDEBAR */}
      <Sidebar activeTab={activeTab} setActiveTab={setActiveTab} />

      {/* ÁREA PRINCIPAL */}
      <main className="main-content flex-1 min-h-screen flex flex-col">
        {/* HEADER */}
        <Header
          activeTab={activeTab}
          setActiveTab={setActiveTab}
          periodFilter={periodFilter}
          onPeriodChange={handlePeriodChange}
          displayMode={displayMode}
          setDisplayMode={setDisplayMode}
        />

        {/* CONTEÚDO PRINCIPAL DA ABA */}
        <div key={activeTab} className="screen-content-transition flex-1 p-4 sm:p-6 lg:p-8">
          {/* Título & Subtítulo da Seção */}
          <div className="mb-5 flex justify-between items-end">
            <div>
              <h1 className="text-2xl font-bold text-slate-800">{TAB_LABELS[activeTab]}</h1>
              <p className="text-slate-500 text-sm mt-1">{TAB_SUBTITLES[activeTab]}</p>
            </div>
          </div>

          {/* Renderização condicional de Abas */}
          {activeTab === 'DASHBOARD' && (
            <DashboardTab
              loading={initialLoading}
              searchQuery={searchQuery}
              onSearchQueryChange={setSearchQuery}
              displayMode={displayMode}
              appointments={filteredAppointments}
              services={services}
              gridDays={gridDays}
              periodFilter={periodFilter}
              appointmentsByDateHour={appointmentsByDateHour}
              holidays={holidays}
              onSelectAppointment={(a) => setSelectedAppointment(a)}
              onSelectSlot={(dateIso, hour) => scheduleForm.openModal(dateIso, hour)}
              onRequestReschedule={(appointment, targetDateIso, targetHour) =>
                setPendingReschedule({ appointment, targetDateIso, targetHour })
              }
              onOpenNewAppointmentModal={() => scheduleForm.openModal()}
            />
          )}

          {activeTab === 'CLIENTES' && (
            <ClientsTab
              clientes={clientes}
              onOpenNewTutorModal={tutorForm.openModal}
              onOpenNewPetModal={petForm.openForTutor}
              onEditClient={tutorForm.openForEdit}
              onEditPet={petForm.openForEdit}
              onDeleteClient={(clientId, clientName) => {
                const client = clientes.find((item) => item.id === clientId);
                setConfirmAction({
                  type: 'deleteClient',
                  clientId,
                  clientName,
                  petCount: client?.pets.length ?? 0,
                });
              }}
              onScheduleForClient={(client) => {
                scheduleForm.selectTutor(client);
                scheduleForm.openModal();
              }}
            />
          )}

          {activeTab === 'SERVICOS' && (
            <ServicesTab
              services={services}
              onOpenNewServiceModal={() => {
                setEditingService(null);
                setIsServiceModalOpen(true);
              }}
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
              loading={initialLoading}
              onCreate={() => {
                setEditingVeterinario(null);
                setIsVeterinarioModalOpen(true);
              }}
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

          {activeTab === 'RELATORIOS' && <ReportsTab />}

          {activeTab === 'HISTORICO' && <AuditTab logs={auditLogs} />}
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
          loadSupplementaryData();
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
        onOpenNewTutorModal={tutorForm.openModal}
        onOpenNewPetModal={petForm.openForTutor}
        petId={scheduleForm.petId}
        setPetId={scheduleForm.setPetId}
        serviceId={scheduleForm.serviceId}
        onServiceChange={scheduleForm.handleServiceChange}
        services={services}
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
      <NewTutorModal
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
      />

      {/* 4. Pet (Criação e Edição) */}
      <NewPetModal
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
      />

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

      {/* 6. Confirmação de Remarcação (Drag & Drop na Grade) */}
      <RescheduleConfirmModal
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
      />

      {/* Diálogo de Confirmação: Cancelar ou Excluir Agendamento */}
      <ConfirmDialog
        isOpen={Boolean(confirmAction)}
        title={
          confirmAction?.type === 'deleteClient'
            ? 'Excluir tutor e pets'
            : confirmAction?.type === 'deleteService'
              ? 'Excluir serviço clínico'
              : confirmAction?.type === 'deleteVeterinario'
                ? 'Excluir veterinário'
                : confirmAction?.type === 'delete'
                  ? 'Excluir Agendamento'
                  : 'Cancelar Consulta'
        }
        message={
          confirmAction?.type === 'deleteClient'
            ? `Tem certeza que deseja excluir o tutor ${confirmAction.clientName} e ${confirmAction.petCount} ${confirmAction.petCount === 1 ? 'pet vinculado' : 'pets vinculados'}? Essa acao e permanente.`
            : confirmAction?.type === 'deleteService'
              ? `Deseja excluir permanentemente o serviço ${confirmAction.serviceName} do catálogo? Os agendamentos existentes serão mantidos, mas podem deixar de exibir os dados deste serviço.`
              : confirmAction?.type === 'deleteVeterinario'
                ? `Tem certeza que deseja excluir ${confirmAction.veterinarioName} da equipe? Registros de atendimento vinculados podem impedir a exclusão.`
                : confirmAction?.type === 'delete'
                  ? `Tem certeza que deseja excluir permanentemente o agendamento de ${confirmAction.petName}? Esta ação remove o registro de tudo, inclusive do banco de dados.`
                  : `Deseja cancelar a consulta de ${confirmAction?.petName}? Ela continuará visível na grade com o status Cancelado.`
        }
        confirmLabel={confirmAction?.type === 'cancel' ? 'Sim, Cancelar' : 'Sim, Excluir'}
        cancelLabel="Voltar"
        isDestructive={confirmAction?.type !== 'cancel'}
        onCancel={() => setConfirmAction(null)}
        onConfirm={async () => {
          if (!confirmAction) return;
          const action = confirmAction;
          setConfirmAction(null);
          try {
            if (action.type === 'deleteClient') {
              await removeClient(action.clientId);
              addToast({
                type: 'success',
                title: 'Tutor excluido',
                message: `${action.clientName} e seus pets vinculados foram removidos.`,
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
            loadSupplementaryData();
          } catch (err: any) {
            addToast({
              type: 'error',
              title: 'Erro na operação',
              message: err?.message || 'Não foi possível concluir a ação.',
            });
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
