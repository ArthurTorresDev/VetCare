import { useState, useMemo, useCallback, useRef, useEffect } from 'react';
import {
  ClinicRoomResource,
  ClinicService,
  filterClientsByPrefix,
  AppointmentDetailedView,
  DateCheckResult,
  Veterinario,
  Pet,
} from '@vetcare/shared';
import { ClientWithPets } from '../types/index';
import * as appointmentService from '../services/appointment.service';
import { checkDateAvailability, formatToDateISO } from '../services/holiday.service';

export function useScheduleForm(
  clientes: ClientWithPets[],
  services: ClinicService[],
  onSuccess: (saved: AppointmentDetailedView, isEdit: boolean) => void,
  veterinarios: Veterinario[] = [],
  loggedInUserName = '',
  clinicResources: ClinicRoomResource[] = [],
) {
  const [isOpen, setIsOpen] = useState(false);
  const [editingAppointment, setEditingAppointment] = useState<AppointmentDetailedView | null>(
    null,
  );
  const [tutorSearchInput, setTutorSearchInput] = useState('');
  const [isTutorDropdownOpen, setIsTutorDropdownOpen] = useState(false);
  const [selectedClient, setSelectedClient] = useState<ClientWithPets | null>(null);
  const [petId, setPetId] = useState('');
  const [selectedPetIds, setSelectedPetIds] = useState<string[]>([]);
  const [serviceId, setServiceId] = useState('');
  const [resourceId, setResourceId] = useState('');
  const [vetName, setVetName] = useState('Veterinário(a) Clínico');
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
  const [previousValidDate, setPreviousValidDate] = useState(
    new Date().toISOString().split('T')[0],
  );
  const [time, setTime] = useState('14:30');
  const [duration, setDuration] = useState(30);
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [conflictingAppointment, setConflictingAppointment] = useState<any | null>(null);
  const [isEmergencyMode, setIsEmergencyMode] = useState(false);

  // Estados de Feriados Nacionais (Brasil API) e Horários Especiais da VetCare
  const [dateCheckResult, setDateCheckResult] = useState<DateCheckResult | null>(null);
  const [showHolidayConfirmation, setShowHolidayConfirmation] = useState(false);
  const [checkingDate, setCheckingDate] = useState(false);
  const [holidayConfirmedForDate, setHolidayConfirmedForDate] = useState<string | null>(null);

  const tutorInputRef = useRef<HTMLInputElement>(null);

  const togglePetSelection = useCallback((id: string) => {
    setSelectedPetIds((current) => {
      const next = current.includes(id) ? current.filter((item) => item !== id) : [...current, id];
      setPetId(next[0] || '');
      return next;
    });
  }, []);

  const tutorRecommendations = useMemo(
    () => filterClientsByPrefix(clientes, tutorSearchInput) as ClientWithPets[],
    [clientes, tutorSearchInput],
  );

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
        const startIso = new Date(`${date}T${time}:00`).toISOString();
        const conflictCheck = await appointmentService.checkScheduleConflict(
          startIso,
          duration,
          editingAppointment?.id,
          serviceId,
          vetName,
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
  }, [isOpen, date, time, duration, holidayConfirmedForDate, editingAppointment, serviceId, vetName]);

  const handleDateChange = useCallback(
    (newDateRaw: string) => {
      const isoDate = formatToDateISO(newDateRaw);
      if (isoDate !== date) {
        setPreviousValidDate(date);
        setDate(isoDate);
        // Reseta confirmação para a nova data
        if (holidayConfirmedForDate !== isoDate) {
          setHolidayConfirmedForDate(null);
        }
      }
    },
    [date, holidayConfirmedForDate],
  );

  const openModal = useCallback(
    (datePreset?: string, timePreset?: string) => {
      setEditingAppointment(null);
      setIsEmergencyMode(false);
      setTutorSearchInput('');
      setSelectedClient(null);
      setPetId('');
      setSelectedPetIds([]);
      setIsTutorDropdownOpen(false);
      setNotes('');
      setErrorMessage(null);
      setConflictingAppointment(null);
      setShowHolidayConfirmation(false);
      setHolidayConfirmedForDate(null);

      const defaultTomorrow = new Date(Date.now() + 24 * 60 * 60 * 1000);
      const tomorrowDate = [
        defaultTomorrow.getFullYear(),
        String(defaultTomorrow.getMonth() + 1).padStart(2, '0'),
        String(defaultTomorrow.getDate()).padStart(2, '0'),
      ].join('-');
      const tomorrowTime = [
        String(defaultTomorrow.getHours()).padStart(2, '0'),
        String(defaultTomorrow.getMinutes()).padStart(2, '0'),
      ].join(':');

      const targetDate = datePreset ? formatToDateISO(datePreset) : tomorrowDate;
      setDate(targetDate);
      setPreviousValidDate(targetDate);
      setTime(timePreset || tomorrowTime);
      setVetName('');
      setServiceId('');
      setResourceId(clinicResources.length === 1 ? clinicResources[0].id : '');
      setDuration(0);

      setIsOpen(true);
    },
    [clinicResources],
  );

  const openForEdit = useCallback(
    (appt: AppointmentDetailedView) => {
      if (appt.status === 'CONCLUIDO') return;

      setEditingAppointment(appt);
      setIsEmergencyMode(false);
      const matchingClient = clientes.find((c) => c.id === appt.clientId) || null;
      setSelectedClient(matchingClient);
      setTutorSearchInput(matchingClient?.name || appt.clientName || '');
      setIsTutorDropdownOpen(false);
      setPetId(appt.petId);
      setSelectedPetIds([appt.petId]);
      setServiceId(appt.serviceId);
      setResourceId(appt.resourceId || '');
      setVetName(appt.veterinarianName || 'Veterinário(a) Clínico');

      const start = new Date(appt.startTime);
      const end = new Date(appt.endTime);
      const localDate = `${start.getFullYear()}-${String(start.getMonth() + 1).padStart(2, '0')}-${String(start.getDate()).padStart(2, '0')}`;
      const localTime = `${String(start.getHours()).padStart(2, '0')}:${String(start.getMinutes()).padStart(2, '0')}`;
      const diffMins = Math.max(0, Math.round((end.getTime() - start.getTime()) / 60_000));

      setDate(localDate);
      setPreviousValidDate(localDate);
      setTime(localTime);
      setDuration(isNaN(diffMins) ? 0 : diffMins);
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
    setIsEmergencyMode(false);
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
    setSelectedPetIds(client.pets?.[0]?.id ? [client.pets[0].id] : []);
  }, []);

  const clearTutor = useCallback(() => {
    setSelectedClient(null);
    setTutorSearchInput('');
    setPetId('');
    setSelectedPetIds([]);
    setIsTutorDropdownOpen(false);
    tutorInputRef.current?.focus();
  }, []);

  const addPetToSelectedClient = useCallback((pet: Pet, isEdit = false) => {
    setSelectedClient((current) => {
      if (!current) return current;
      const alreadySelected = current.pets.some((item) => item.id === pet.id);
      return {
        ...current,
        pets: isEdit
          ? current.pets.map((item) => (item.id === pet.id ? pet : item))
          : alreadySelected
            ? current.pets
            : [...current.pets, pet],
      };
    });
    if (!isEdit) {
      setPetId(pet.id);
      setSelectedPetIds((current) => current.includes(pet.id) ? current : [...current, pet.id]);
    }
  }, []);

  const handleServiceChange = useCallback(
    (newServiceId: string) => {
      setServiceId(newServiceId);
      const srv = services.find((s) => s.id === newServiceId);
      if (srv) {
        setDuration(srv.durationMinutes ?? 0);
        setIsEmergencyMode(srv.category === 'EMERGENCIA');
      }
    },
    [services],
  );

  const applyEmergencyNow = useCallback(() => {
    const now = new Date();
    const nowDate = [
      now.getFullYear(),
      String(now.getMonth() + 1).padStart(2, '0'),
      String(now.getDate()).padStart(2, '0'),
    ].join('-');
    const nowTime = [
      String(now.getHours()).padStart(2, '0'),
      String(now.getMinutes()).padStart(2, '0'),
    ].join(':');
    const emergencyService =
      services.find((s) => s.category === 'EMERGENCIA' && s.isActive !== false) ||
      services.find((s) => s.category === 'EMERGENCIA');

    setDate(nowDate);
    setPreviousValidDate(nowDate);
    setTime(nowTime);
    setHolidayConfirmedForDate(nowDate);
    setShowHolidayConfirmation(false);
    setErrorMessage(null);
    setIsEmergencyMode(true);

    if (emergencyService) {
      setServiceId(emergencyService.id);
      setDuration(emergencyService.durationMinutes ?? 0);
    }
  }, [services]);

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
    if (!serviceId) {
      setErrorMessage('Por favor, selecione o procedimento / serviço clínico.');
      return;
    }
    if (!vetName) {
      setErrorMessage('Por favor, selecione o veterinário responsável.');
      return;
    }

    setSubmitting(true);
    try {
      const startIso = new Date(`${date}T${time}:00`).toISOString();
      if (editingAppointment) {
        const updated = await appointmentService.updateAppointment(editingAppointment.id, {
          clientId: selectedClient.id,
          petId,
          serviceId,
          resourceId: resourceId || undefined,
          veterinarianName: vetName,
          startTime: startIso,
          durationMinutes: Number(duration),
          notes,
          updatedByUser: loggedInUserName || 'Usuário autenticado',
        });
        onSuccess(updated, true);
      } else {
        const created = await appointmentService.createAppointment({
          clientId: selectedClient.id,
          petId,
          petIds: selectedPetIds,
          serviceId,
          resourceId: resourceId || undefined,
          veterinarianName: vetName,
          startTime: startIso,
          durationMinutes: Number(duration),
          notes,
          createdByUser: loggedInUserName || 'Usuário autenticado',
        });
        for (const saved of created.appointments || [created]) onSuccess(saved, false);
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
    selectedPetIds,
    serviceId,
    resourceId,
    vetName,
    date,
    time,
    duration,
    notes,
    loggedInUserName,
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
      if (!serviceId) {
        setErrorMessage('Por favor, selecione o procedimento / serviço clínico.');
        return;
      }
      if (!vetName) {
        setErrorMessage('Por favor, selecione o veterinário responsável.');
        return;
      }

      // Se houver aviso de feriado ou horário especial e ainda não tiver sido confirmado explicitamente:
      if (
        !isEmergencyMode &&
        dateCheckResult?.hasWarning &&
        !showHolidayConfirmation &&
        holidayConfirmedForDate !== date
      ) {
        setShowHolidayConfirmation(true);
        return;
      }

      await executeCreateAppointment();
    },
    [
      selectedClient,
      petId,
      isEmergencyMode,
      dateCheckResult,
      showHolidayConfirmation,
      holidayConfirmedForDate,
      date,
      executeCreateAppointment,
    ],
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
    clearTutor,
    addPetToSelectedClient,
    petId,
    selectedPetIds,
    togglePetSelection,
    setPetId,
    serviceId,
    handleServiceChange,
    resourceId,
    setResourceId,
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
    isEmergencyMode,
    applyEmergencyNow,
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
