'use client';

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  AuditLogEntry,
  ClinicService,
  EmailNotification,
  formatDateBR,
} from '@vetcare/shared';
import { TabType } from '../types/index';
import { TAB_LABELS, TAB_SUBTITLES } from '../config/constants';
import { loadInitialAppData } from '../services/api.service';
import { HolidayItem } from '../services/holiday.service';

// Hooks (Controllers)
import { useAppointments } from '../hooks/useAppointments';
import { useClients } from '../hooks/useClients';
import { useServiceCatalog } from '../hooks/useServiceCatalog';
import { useCalendarView } from '../hooks/useCalendarView';
import { useScheduleForm } from '../hooks/useScheduleForm';
import { useTutorForm } from '../hooks/useTutorForm';
import { usePetForm } from '../hooks/usePetForm';

// Layout & View Components
import { Sidebar } from './layout/Sidebar';
import { Header } from './layout/Header';
import { DashboardTab } from './tabs/DashboardTab';
import { ClientsTab } from './tabs/ClientsTab';
import { ServicesTab } from './tabs/ServicesTab';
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
import {
  RescheduleConfirmModal,
  PendingReschedule,
} from './modals/RescheduleConfirmModal';
import { ToastContainer, ToastMessage } from './ui/Toast';

export default function VetCareDashboard() {
  const [activeTab, setActiveTab] = useState<TabType>('DASHBOARD');
  const [searchQuery, setSearchQuery] = useState('');
  const [holidays, setHolidays] = useState<HolidayItem[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLogEntry[]>([]);
  const [notifications, setNotifications] = useState<EmailNotification[]>([]);
  const [isServiceModalOpen, setIsServiceModalOpen] = useState(false);
  const [editingService, setEditingService] = useState<ClinicService | null>(null);
  const [initialLoading, setInitialLoading] = useState(true);
  const [pendingReschedule, setPendingReschedule] = useState<PendingReschedule | null>(null);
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
    getFilteredAppointments,
  } = useAppointments();

  // Hook: Clientes e Pets
  const { clientes, setClients, addClient, editClient, addPet, editPet } = useClients();

  // Hook: Catálogo de Serviços (Req 3.3)
  const {
    services,
    setServices,
    addService,
    editService,
    toggleServiceActive,
  } = useServiceCatalog();

  // Hook: Calendário / Grade / Filtros de período
  const {
    periodFilter,
    handlePeriodChange,
    displayMode,
    setDisplayMode,
    gridDays,
    appointmentsByDateHour,
  } = useCalendarView(appointments);

  // Carregamento inicial em lote
  const loadData = useCallback(async () => {
    try {
      const data = await loadInitialAppData();
      setAppointments(data.appointments);
      setClients(data.clientes);
      setServices(data.services);
      setAuditLogs(data.auditLogs);
      setNotifications(data.notifications);
      setHolidays(data.holidays || []);
    } catch (err) {
      console.error('[VetCare Init Error]', err);
    } finally {
      setInitialLoading(false);
    }
  }, [setAppointments, setClients, setServices]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  // Hook: Formulário de Agendamento (Criação e Edição)
  const scheduleForm = useScheduleForm(clientes, services, async (saved, isEdit) => {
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
    loadData();
  });

  // Hook: Formulário de Tutor (Criação e Edição)
  const tutorForm = useTutorForm(async (savedClient, isEdit) => {
    if (!isEdit) {
      scheduleForm.selectTutor(savedClient);
    }
    loadData();
    addToast({
      type: 'success',
      title: isEdit ? 'Tutor atualizado' : 'Tutor cadastrado',
      message: `${savedClient.name} salvo com sucesso no banco de dados.`,
    });
  });

  // Hook: Formulário de Pet (Criação e Edição)
  const petForm = usePetForm(async (savedPet, isEdit) => {
    loadData();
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
      <Sidebar
        activeTab={activeTab}
        setActiveTab={setActiveTab}
      />

      {/* ÁREA PRINCIPAL */}
      <main className="main-content flex-1 min-h-screen flex flex-col">
        {/* HEADER */}
        <Header
          activeTab={activeTab}
          setActiveTab={setActiveTab}
          searchQuery={searchQuery}
          setSearchQuery={setSearchQuery}
          periodFilter={periodFilter}
          onPeriodChange={handlePeriodChange}
          displayMode={displayMode}
          setDisplayMode={setDisplayMode}
          onOpenNewAppointmentModal={() => scheduleForm.openModal()}
        />

        {/* CONTEÚDO PRINCIPAL DA ABA */}
        <div className="p-8 flex-1">
          {/* Título & Subtítulo da Seção */}
          <div className="mb-6 flex justify-between items-end">
            <div>
              <h1 className="text-2xl font-bold text-slate-800">{TAB_LABELS[activeTab]}</h1>
              <p className="text-slate-500 text-sm mt-1">{TAB_SUBTITLES[activeTab]}</p>
            </div>
          </div>

          {/* Renderização condicional de Abas */}
          {activeTab === 'DASHBOARD' && (
            <DashboardTab
              loading={initialLoading}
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
          loadData();
        }}
        onCancel={async (id) => {
          await cancel(id);
          loadData();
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
          loadData();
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
          loadData();
          addToast({
            type: result.warning ? 'warning' : 'success',
            title: 'Agendamento remarcado',
            message: targetInfo
              ? `${targetInfo.appointment.petName} remarcado para ${formatDateBR(newStartTimeIso)} às ${targetInfo.targetHour}.`
              : 'Horário atualizado com sucesso.',
          });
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
