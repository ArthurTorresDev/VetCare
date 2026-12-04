import { useState, useMemo, useCallback, useRef, useEffect } from 'react';
import {
  ClinicService,
  filterClientsByPrefix,
  AppointmentDetailedView,
  DateCheckResult,
  Pet,
  toLocalDateISO,
  localDateTimeToISOString,
} from '@vetcare/shared';
import { ClientWithPets } from '../types/index';
import * as appointmentService from '../services/appointment.service';
import { checkDateAvailability, formatToDateISO } from '../services/holiday.service';

export function useScheduleForm(
  clientes: ClientWithPets[],
  services: ClinicService[],
  onSuccess: (saved: AppointmentDetailedView, isEdit: boolean) => void,
) {
  const [isOpen, setIsOpen] = useState(false);
  const [editingAppointment, setEditingAppointment] =
    useState<AppointmentDetailedView | null>(null);
  const [tutorSearchInput, setTutorSearchInput] = useState('');
  const [isTutorDropdownOpen, setIsTutorDropdownOpen] = useState(false);
  const [selectedClient, setSelectedClient] = useState<ClientWithPets | null>(null);
  const [petId, setPetId] = useState('');
  const [serviceId, setServiceId] = useState('');
  const [vetName, setVetName] = useState('Veterinário(a) Clínico');
  const [date, setDate] = useState(toLocalDateISO(new Date()));
  const [previousValidDate, setPreviousValidDate] = useState(toLocalDateISO(new Date()));
  const [time, setTime] = useState('14:30');
  const [duration, setDuration] = useState(30);
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [conflictingAppointment, setConflictingAppointment] = useState<any | null>(null);

  // Estados de Feriados Nacionais (Brasil API) e Horários Especiais da VetCare
  const [dateCheckResult, setDateCheckResult] = useState<DateCheckResult | null>(null);
  const [showHolidayConfirmation, setShowHolidayConfirmation] = useState(false);
  const [checkingDate, setCheckingDate] = useState(false);
  const [holidayConfirmedForDate, setHolidayConfirmedForDate] = useState<string | null>(null);

  const tutorInputRef = useRef<HTMLInputElement>(null);

  const tutorRecommendations = useMemo(
    () => filterClientsByPrefix(clientes, tutorSearchInput) as ClientWithPets[],
    [clientes, tutorSearchInput],
  );

  // Mantém o paciente selecionado alinhado com a lista do tutor, inclusive
  // quando um pet é cadastrado em um modal filho e retorna ao agendamento.
  useEffect(() => {
    if (!selectedClient) {
      if (petId) setPetId('');
      return;
    }

    if (selectedClient.pets.length === 0) {
      if (petId) setPetId('');
      return;
    }

    if (!selectedClient.pets.some((pet) => pet.id === petId)) {
      setPetId(selectedClient.pets[0].id);
    }
  }, [selectedClient, petId]);

  // Checagem automática em tempo real de feriados e conflitos de horários
  useEffect(() => {
    if (!isOpen || !date) return;

    let isMounted = true;
    setCheckingDate(true);

    const timer = setTimeout(async () => {
      try {
        const result = await checkDateAvailability(date, time);
        if (isMounted) {
          setDateCheckResult(result);
          if (result.isHoliday && holidayConfirmedForDate !== date) {
            setShowHolidayConfirmation(true);
          }
        }

        // Checagem prévia informativa de conflito
        const startIso = localDateTimeToISOString(date, time);
        const conflictCheck = await appointmentService.checkScheduleConflict(
          startIso,
          duration,
          editingAppointment?.id,
        );
        if (isMounted) {
          if (conflictCheck.hasConflict) {
            setConflictingAppointment(conflictCheck.conflictingWith);
          } else {
            setConflictingAppointment(null);
          }
        }
      } catch (err) {
        console.warn('[checkDateAvailability/Conflict Warning]', err);
      } finally {
        if (isMounted) setCheckingDate(false);
      }
    }, 250);

    return () => {
      isMounted = false;
      clearTimeout(timer);
    };
  }, [isOpen, date, time, duration, holidayConfirmedForDate, editingAppointment]);

  const handleDateChange = useCallback((newDateRaw: string) => {
    const isoDate = formatToDateISO(newDateRaw);
    if (isoDate !== date) {
      setPreviousValidDate(date);
      setDate(isoDate);
      // Reseta confirmação para a nova data
      if (holidayConfirmedForDate !== isoDate) {
        setHolidayConfirmedForDate(null);
      }
    }
  }, [date, holidayConfirmedForDate]);

  const openModal = useCallback(
    (datePreset?: string, timePreset?: string) => {
      setEditingAppointment(null);
      setTutorSearchInput('');
      setSelectedClient(null);
      setPetId('');
      setIsTutorDropdownOpen(false);
      setNotes('');
      setErrorMessage(null);
      setConflictingAppointment(null);
      setShowHolidayConfirmation(false);
      setHolidayConfirmedForDate(null);

      const targetDate = datePreset ? formatToDateISO(datePreset) : toLocalDateISO(new Date());
      setDate(targetDate);
      setPreviousValidDate(targetDate);
      if (timePreset) setTime(timePreset);

      if (services.length > 0) {
        setServiceId(services[0].id);
        setDuration(services[0].durationMinutes);
      }

      setIsOpen(true);
    },
    [services],
  );

  const openForEdit = useCallback(
    (appt: AppointmentDetailedView) => {
      if (appt.status === 'CONCLUIDO') return;

      setEditingAppointment(appt);
      const matchingClient =
        clientes.find((c) => c.id === appt.clientId) || null;
      setSelectedClient(matchingClient);
      setTutorSearchInput(matchingClient?.name || appt.clientName || '');
      setIsTutorDropdownOpen(false);
      setPetId(appt.petId);
      setServiceId(appt.serviceId);
      setVetName(appt.veterinarianName || 'Veterinário(a) Clínico');

      const start = new Date(appt.startTime);
      const end = new Date(appt.endTime);
      const localDate = `${start.getFullYear()}-${String(start.getMonth() + 1).padStart(2, '0')}-${String(start.getDate()).padStart(2, '0')}`;
      const localTime = `${String(start.getHours()).padStart(2, '0')}:${String(start.getMinutes()).padStart(2, '0')}`;
      const diffMins = Math.max(15, Math.round((end.getTime() - start.getTime()) / 60_000));

      setDate(localDate);
      setPreviousValidDate(localDate);
      setTime(localTime);
      setDuration(isNaN(diffMins) ? 30 : diffMins);
      setNotes(appt.notes || '');
      setErrorMessage(null);
      setConflictingAppointment(null);
      setShowHolidayConfirmation(false);
      setHolidayConfirmedForDate(localDate);
      setIsOpen(true);
    },
    [clientes],
  );

  const closeModal = useCallback(() => {
    setIsOpen(false);
    setEditingAppointment(null);
    setErrorMessage(null);
    setConflictingAppointment(null);
    setShowHolidayConfirmation(false);
    setHolidayConfirmedForDate(null);
  }, []);

  const selectTutor = useCallback((client: ClientWithPets) => {
    setSelectedClient(client);
    setTutorSearchInput(client.name);
    setIsTutorDropdownOpen(false);
    setPetId(client.pets?.[0]?.id ?? '');
  }, []);

  const addPetToSelectedClient = useCallback((pet: Pet) => {
    setSelectedClient((current) => {
      if (!current || current.id !== pet.clientId) return current;
      const pets = current.pets.some((item) => item.id === pet.id)
        ? current.pets.map((item) => (item.id === pet.id ? pet : item))
        : [...current.pets, pet];
      return { ...current, pets };
    });
    setPetId((currentPetId) => currentPetId || pet.id);
  }, []);

  const clearTutor = useCallback(() => {
    setSelectedClient(null);
    setTutorSearchInput('');
    setPetId('');
    setIsTutorDropdownOpen(false);
    tutorInputRef.current?.focus();
  }, []);

  const handleServiceChange = useCallback(
    (newServiceId: string) => {
      setServiceId(newServiceId);
      const srv = services.find((s) => s.id === newServiceId);
      if (srv) {
        setDuration(srv.durationMinutes);
      }
    },
    [services],
  );

  /**
   * Executa a criação efetiva do agendamento
   * NÃO bloqueia o salvamento quando há conflito de horário (alerta é meramente informativo)
   */
  const executeCreateAppointment = useCallback(async () => {
    if (!selectedClient) {
      setErrorMessage('Por favor, selecione um tutor na lista de sugestões.');
      return;
    }
    if (!petId) {
      setErrorMessage('Por favor, selecione um paciente (pet) deste tutor.');
      return;
    }

    setSubmitting(true);
    try {
      const startIso = localDateTimeToISOString(date, time);
      if (editingAppointment) {
        const updated = await appointmentService.updateAppointment(editingAppointment.id, {
          clientId: selectedClient.id,
          petId,
          serviceId,
          veterinarianName: vetName,
          startTime: startIso,
          durationMinutes: Number(duration),
          notes,
          updatedByUser: 'Recepção (VetCare)',
        });
        onSuccess(updated, true);
      } else {
        const created = await appointmentService.createAppointment({
          clientId: selectedClient.id,
          petId,
          serviceId,
          veterinarianName: vetName,
          startTime: startIso,
          durationMinutes: Number(duration),
          notes,
          createdByUser: 'Recepção (VetCare)',
        });
        onSuccess(created, false);
      }
      closeModal();
    } catch (err: any) {
      setErrorMessage(err.message || 'Falha ao salvar agendamento');
      if (err.conflictingAppointment) {
        setConflictingAppointment(err.conflictingAppointment);
      }
    } finally {
      setSubmitting(false);
    }
  }, [
    editingAppointment,
    selectedClient,
    petId,
    serviceId,
    vetName,
    date,
    time,
    duration,
    notes,
    onSuccess,
    closeModal,
  ]);

  /**
   * Submissão do formulário com interceptação de aviso de feriado/horário
   */
  const handleSubmit = useCallback(
    async (e: React.FormEvent) => {
      e.preventDefault();
      setErrorMessage(null);

      if (!selectedClient) {
        setErrorMessage('Por favor, selecione um tutor na lista de sugestões.');
        return;
      }
      if (!petId) {
        setErrorMessage('Por favor, selecione um paciente (pet) deste tutor.');
        return;
      }

      // Se houver aviso de feriado ou horário especial e ainda não tiver sido confirmado explicitamente:
      if (dateCheckResult?.hasWarning && !showHolidayConfirmation && holidayConfirmedForDate !== date) {
        setShowHolidayConfirmation(true);
        return;
      }

      await executeCreateAppointment();
    },
    [selectedClient, petId, dateCheckResult, showHolidayConfirmation, holidayConfirmedForDate, date, executeCreateAppointment],
  );

  /**
   * Usuário confirma que deseja agendar mesmo sendo feriado ou horário especial
   */
  const confirmHolidayAndSave = useCallback(async () => {
    setShowHolidayConfirmation(false);
    setHolidayConfirmedForDate(date);
    await executeCreateAppointment();
  }, [date, executeCreateAppointment]);

  /**
   * Usuário decide cancelar ou trocar a data do agendamento (restaura data anterior)
   */
  const dismissHolidayPrompt = useCallback(() => {
    setShowHolidayConfirmation(false);
    setDate(previousValidDate);
    setHolidayConfirmedForDate(previousValidDate);
  }, [previousValidDate]);

  return {
    isOpen,
    editingAppointment,
    openModal,
    openForEdit,
    closeModal,
    tutorSearchInput,
    setTutorSearchInput,
    isTutorDropdownOpen,
    setIsTutorDropdownOpen,
    selectedClient,
    tutorRecommendations,
    selectTutor,
    addPetToSelectedClient,
    clearTutor,
    petId,
    setPetId,
    serviceId,
    handleServiceChange,
    vetName,
    setVetName,
    date,
    setDate: handleDateChange,
    time,
    setTime,
    duration,
    setDuration,
    notes,
    setNotes,
    submitting,
    errorMessage,
    conflictingAppointment,
    handleSubmit,
    tutorInputRef,

    // Suporte a feriados e alertas
    dateCheckResult,
    checkingDate,
    showHolidayConfirmation,
    confirmHolidayAndSave,
    dismissHolidayPrompt,
  };
}
