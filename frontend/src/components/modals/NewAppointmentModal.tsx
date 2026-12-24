'use client';

import React, { useEffect } from 'react';
import {
  ClinicRoomResource,
  ClinicService,
  DateCheckResult,
  formatCurrencyBRL,
  getPetIcon,
  Veterinario,
} from '@vetcare/shared';
import { ClientWithPets } from '../../types/index';
import { useModalPresence } from '../../hooks/useModalPresence';
import DatePicker from 'react-datepicker';
import { ptBR } from 'date-fns/locale';
import 'react-datepicker/dist/react-datepicker.css';

interface NewAppointmentModalProps {
  isOpen: boolean;
  isEditing?: boolean;
  onClose: () => void;
  tutorSearchInput: string;
  setTutorSearchInput: (val: string) => void;
  isTutorDropdownOpen: boolean;
  setIsTutorDropdownOpen: (open: boolean) => void;
  selectedClient: ClientWithPets | null;
  tutorRecommendations: ClientWithPets[];
  onSelectTutor: (client: ClientWithPets) => void;
  onClearTutor: () => void;
  onOpenNewTutorModal: () => void;
  onOpenNewPetModal: (tutor: ClientWithPets) => void;
  petId: string;
  setPetId: (val: string) => void;
  selectedPetIds: string[];
  onTogglePet: (id: string) => void;
  serviceId: string;
  onServiceChange: (val: string) => void;
  services: ClinicService[];
  clinicResources?: ClinicRoomResource[];
  resourceId: string;
  setResourceId: (val: string) => void;
  veterinarios: Veterinario[];
  vetName: string;
  setVetName: (val: string) => void;
  date: string;
  setDate: (val: string) => void;
  time: string;
  setTime: (val: string) => void;
  duration: number;
  setDuration: (val: number) => void;
  notes: string;
  setNotes: (val: string) => void;
  submitting: boolean;
  errorMessage: string | null;
  isEmergencyMode?: boolean;
  onApplyEmergency?: () => void;
  conflictingAppointment: any | null;
  onSubmit: (e: React.FormEvent) => void;
  tutorInputRef: React.RefObject<HTMLInputElement | null>;

  //Verificação de Feriados & Horários VetCare
  dateCheckResult?: DateCheckResult | null;
  checkingDate?: boolean;
  showHolidayConfirmation?: boolean;
  confirmHolidayAndSave?: () => void;
  dismissHolidayPrompt?: () => void;
}

export const NewAppointmentModal: React.FC<NewAppointmentModalProps> = ({
  isOpen,
  isEditing = false,
  onClose,
  tutorSearchInput,
  setTutorSearchInput,
  isTutorDropdownOpen,
  setIsTutorDropdownOpen,
  selectedClient,
  tutorRecommendations,
  onSelectTutor,
  onClearTutor,
  onOpenNewTutorModal,
  onOpenNewPetModal,
  petId,
  setPetId,
  selectedPetIds,
  onTogglePet,
  serviceId,
  onServiceChange,
  services,
  clinicResources = [],
  resourceId,
  setResourceId,
  veterinarios,
  vetName,
  setVetName,
  date,
  setDate,
  time,
  setTime,
  duration,
  setDuration,
  notes,
  setNotes,
  submitting,
  errorMessage,
  isEmergencyMode = false,
  onApplyEmergency,
  conflictingAppointment,
  onSubmit,
  tutorInputRef,

  dateCheckResult,
  checkingDate,
  showHolidayConfirmation,
  confirmHolidayAndSave,
  dismissHolidayPrompt,
}) => {
  const { shouldRender, backdropAnimationClass, panelAnimationClass } = useModalPresence(isOpen);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      if (showHolidayConfirmation && dismissHolidayPrompt) {
        dismissHolidayPrompt();
      } else {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, showHolidayConfirmation, dismissHolidayPrompt, onClose]);

  if (!shouldRender) return null;

  const veterinarianNames = veterinarios.map((veterinario) => veterinario.nome);

  const selectedService = services.find((s) => s.id === serviceId);
  const timeOptions = Array.from({ length: 49 }, (_, index) => {
    const minutes = 7 * 60 + index * 15;
    return `${String(Math.floor(minutes / 60)).padStart(2, '0')}:${String(minutes % 60).padStart(2, '0')}`;
  });
  const durationOptions = Array.from({ length: 13 }, (_, index) => index * 15);

  const fieldClass =
    'w-full rounded-xl border border-line bg-surface px-3.5 py-2.5 text-sm font-medium text-content-primary placeholder:text-content-muted transition-colors hover:border-line-strong focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/25';

  const step1Done = Boolean(selectedClient && (isEditing ? petId : selectedPetIds.length > 0 || petId));
  const step2Done = Boolean(serviceId);
  const step3Done = Boolean(date && time);

  return (
    <>
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="new-appointment-title"
        className={`fixed inset-0 z-[80] flex items-center justify-center overflow-y-auto bg-slate-950/60 p-4 backdrop-blur-sm ${backdropAnimationClass}`}
      >
        <div
          className={`relative my-auto flex max-h-[90dvh] w-full max-w-xl flex-col overflow-hidden rounded-3xl border border-line bg-surface shadow-modal ${panelAnimationClass}`}
        >
          <div className="vc-modal-scroll flex-1 overflow-y-auto p-6 sm:p-7">
        {/* Cabeçalho Didático */}
        <div className="mb-5 flex items-start justify-between gap-4">
          <div className="flex items-start gap-3.5">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border border-brand-border/60 bg-brand-subtle text-brand-text">
              <i className="ph-fill ph-calendar-plus text-xl" aria-hidden="true" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="h-2 w-2 animate-pulse rounded-full bg-brand-primary" />
                <span className="text-[11px] font-bold uppercase tracking-wider text-brand-text">
                  {isEditing ? 'Editar Consulta' : 'Novo Agendamento Clínico'}
                </span>
              </div>
              <h3
                id="new-appointment-title"
                className="mt-1 font-display text-xl font-extrabold tracking-tight text-content-strong"
              >
                {isEditing ? 'Atualizar Consulta ou Procedimento' : 'Marcar Consulta ou Procedimento'}
              </h3>
              <p className="mt-0.5 text-xs text-content-secondary">
                Siga os passos abaixo. O sistema verifica feriados, disponibilidade e sincroniza no calendário.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-xl border border-line bg-surface-muted text-content-muted transition-colors hover:bg-surface-raised hover:text-content-primary"
            aria-label="Fechar modal"
          >
            <i className="ph ph-x text-base" aria-hidden="true" />
          </button>
        </div>

        {/* Guia Didático por Etapas */}
        <div className="mb-5 grid grid-cols-3 gap-2 text-center text-[11px] font-bold">
          {[
            { num: '1', label: 'Paciente', done: step1Done },
            { num: '2', label: 'Serviço', done: step2Done },
            { num: '3', label: 'Data & Hora', done: step3Done },
          ].map((step) => (
            <div
              key={step.num}
              className={`flex items-center justify-center gap-1.5 rounded-xl border px-2.5 py-2 transition-colors ${
                step.done
                  ? 'border-brand-border bg-brand-subtle text-brand-text'
                  : 'border-line bg-surface-muted text-content-secondary'
              }`}
            >
              <span
                className={`flex h-4 w-4 items-center justify-center rounded-full text-[10px] font-extrabold ${
                  step.done ? 'bg-brand-primary text-white' : 'bg-surface-raised text-content-secondary'
                }`}
              >
                {step.done ? <i className="ph-bold ph-check text-[9px]" aria-hidden="true" /> : step.num}
              </span>
              <span>{step.label}</span>
            </div>
          ))}
        </div>

        {/* Atalho de Urgência / Emergência */}
        {!isEditing && onApplyEmergency && (
          <div className="mb-4 flex flex-col gap-2.5 rounded-2xl border border-rose-200 bg-rose-50/70 p-3.5 sm:flex-row sm:items-center sm:justify-between">
            <div className="text-xs text-rose-900">
              <p className="flex items-center gap-1.5 font-bold">
                <i className="ph-fill ph-siren text-sm text-rose-600" aria-hidden="true" />
                Atendimento imediato de urgência?
              </p>
              <p className="mt-0.5 text-[11px] text-rose-700">
                Define o horário para este exato instante e seleciona o serviço de emergência.
              </p>
            </div>
            <button
              type="button"
              onClick={onApplyEmergency}
              className="vc-tactile inline-flex shrink-0 cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-rose-600 px-3.5 py-2 text-xs font-bold text-white shadow-sm transition-colors hover:bg-rose-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500 focus-visible:ring-offset-2"
            >
              <i className="ph-fill ph-lightning text-sm" aria-hidden="true" />
              {isEmergencyMode ? 'Atualizar horário de urgência' : 'É uma urgência (Agendar agora)'}
            </button>
          </div>
        )}

        {isEmergencyMode && (
          <div
            role="status"
            aria-live="polite"
            className="mb-4 flex items-center gap-2 rounded-2xl border border-rose-300 bg-rose-100/80 px-3.5 py-2.5 text-xs font-semibold text-rose-900"
          >
            <i className="ph-fill ph-warning-octagon shrink-0 text-base text-rose-600" aria-hidden="true" />
            <span>
              Modo Emergência ativo: horário definido para agora ({time}) com atendimento prioritário.
            </span>
          </div>
        )}

        {/* Horário ocupado por profissional ou recurso compartilhado */}
        {conflictingAppointment && (
          <div
            role="alert"
            className="mb-4 flex items-start gap-2.5 rounded-2xl border border-amber-300 bg-amber-50 p-3.5 text-xs text-amber-900 animate-fadeIn"
          >
            <i className="ph-fill ph-warning mt-0.5 shrink-0 text-base text-amber-600" aria-hidden="true" />
            <div>
              <p className="font-bold text-amber-900">Horário indisponível:</p>
              <p className="mt-0.5 leading-relaxed text-amber-800">
                O profissional ou o recurso necessário já está reservado neste intervalo:
              </p>
              <div className="mt-1.5 rounded-xl border border-amber-200 bg-amber-100/70 p-2 text-[11px] text-amber-900">
                <strong>Paciente:</strong>{' '}
                {conflictingAppointment.patientName || conflictingAppointment.petName || 'Paciente'}{' '}
                (
                {conflictingAppointment.procedure ||
                  conflictingAppointment.serviceName ||
                  'Consulta'}
                ) &bull; <strong>Profissional:</strong>{' '}
                {conflictingAppointment.veterinarian ||
                  conflictingAppointment.veterinarianName ||
                  'Clínico'}
              </div>
              <p className="mt-1 text-[10px] italic text-amber-700">
                Escolha outro horário para evitar conflito de agenda ou de recurso clínico.
              </p>
            </div>
          </div>
        )}

        {/* Alerta de Erro de Validação de Campos */}
        {errorMessage && (
          <div
            role="alert"
            className="mb-4 flex items-start gap-2.5 rounded-2xl border border-rose-200 bg-rose-50 p-3.5 text-xs text-rose-700 animate-fadeIn"
          >
            <i className="ph-fill ph-warning-circle mt-0.5 shrink-0 text-base text-rose-500" aria-hidden="true" />
            <div>
              <p className="font-bold">Atenção ao preencher:</p>
              <p className="mt-0.5">{errorMessage}</p>
            </div>
          </div>
        )}

        <form onSubmit={onSubmit} className="space-y-4">
          {/* SEÇÃO 1: TUTOR E PACIENTE */}
          <div className="space-y-3.5 rounded-2xl border border-line bg-surface-muted p-4">
            <div className="relative">
              <div className="mb-1.5 flex items-center justify-between">
                <label className="flex items-center gap-1.5 text-xs font-bold text-content-primary">
                  <i className="ph ph-user text-brand-text" aria-hidden="true" />
                  1. Tutor Responsável (Cliente):
                </label>
                <button
                  type="button"
                  onClick={onOpenNewTutorModal}
                  className="cursor-pointer text-xs font-bold text-brand-text hover:underline"
                >
                  + Cadastrar Novo Tutor
                </button>
              </div>

              {selectedClient ? (
                <div className="flex items-center justify-between rounded-xl border border-brand-border bg-surface p-3 text-sm shadow-xs">
                  <div className="flex items-center gap-3">
                    <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-brand-primary text-xs font-bold text-white">
                      {selectedClient.name[0].toUpperCase()}
                    </div>
                    <div>
                      <div className="font-display font-extrabold leading-tight text-content-strong">
                        {selectedClient.name}
                      </div>
                      <div className="text-xs tabular-nums text-content-secondary">
                        Tel: {selectedClient.phone}{' '}
                        {selectedClient.cpf && `• CPF: ${selectedClient.cpf}`}
                      </div>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={onClearTutor}
                    className="cursor-pointer rounded-lg px-2.5 py-1.5 text-xs font-bold text-content-secondary transition-colors hover:bg-surface-raised hover:text-rose-600"
                    title="Trocar de tutor"
                  >
                    <span className="flex items-center gap-1">
                      <i className="ph ph-arrows-clockwise text-xs" aria-hidden="true" />
                      Trocar
                    </span>
                  </button>
                </div>
              ) : (
                <div>
                  <div className="relative">
                    <input
                      ref={tutorInputRef}
                      type="text"
                      value={tutorSearchInput}
                      onChange={(e) => {
                        setTutorSearchInput(e.target.value);
                        setIsTutorDropdownOpen(e.target.value.trim().length >= 2);
                      }}
                      onFocus={() => {
                        if (tutorSearchInput.trim().length >= 2) setIsTutorDropdownOpen(true);
                      }}
                      placeholder="Digite ao menos 2 letras do nome do tutor..."
                      className="w-full rounded-xl border border-line bg-surface py-2.5 pl-9 pr-3 text-sm font-medium text-content-primary placeholder:text-content-muted transition-colors hover:border-line-strong focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/25"
                    />
                    <i className="ph ph-magnifying-glass absolute left-3 top-1/2 -translate-y-1/2 text-content-muted" aria-hidden="true" />
                  </div>

                  {tutorSearchInput.trim().length === 1 && (
                    <p className="mt-1.5 flex items-center gap-1 pl-1 text-[11px] text-content-muted">
                      <i className="ph ph-info text-xs" aria-hidden="true" />
                      Digite mais 1 letra para ver as recomendações de tutores...
                    </p>
                  )}

                  {isTutorDropdownOpen && tutorSearchInput.trim().length >= 2 && (
                    <div className="absolute left-0 right-0 top-full z-40 mt-1.5 max-h-52 divide-y divide-line-subtle overflow-y-auto rounded-2xl border border-line bg-surface shadow-modal">
                      {tutorRecommendations.length === 0 ? (
                        <div className="p-4 text-center text-xs text-content-muted">
                          Nenhum tutor encontrado com &quot;{tutorSearchInput}&quot;.
                          <button
                            type="button"
                            onClick={onOpenNewTutorModal}
                            className="mx-auto mt-2 block cursor-pointer font-bold text-brand-text hover:underline"
                          >
                            + Cadastrar &quot;{tutorSearchInput}&quot; agora
                          </button>
                        </div>
                      ) : (
                        tutorRecommendations.map((c) => (
                          <div
                            key={c.id}
                            onClick={() => onSelectTutor(c)}
                            className="flex cursor-pointer items-center justify-between p-3 text-sm transition-colors hover:bg-brand-subtle"
                          >
                            <div>
                              <span className="font-bold text-content-strong">{c.name}</span>
                              <span className="ml-2 text-xs tabular-nums text-content-secondary">
                                ({c.phone}) &bull; {c.pets.length} pets
                              </span>
                            </div>
                            <span className="text-xs font-bold text-brand-text">
                              Selecionar &rarr;
                            </span>
                          </div>
                        ))
                      )}
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Pet do Tutor */}
            <div>
              <div className="mb-1.5 flex items-center justify-between">
                <label className="flex items-center gap-1.5 text-xs font-bold text-content-primary">
                  <i className="ph ph-paw-print text-brand-text" aria-hidden="true" />
                  Animal Paciente:
                </label>
                {selectedClient && (
                  <button
                    type="button"
                    onClick={() => onOpenNewPetModal(selectedClient)}
                    className="cursor-pointer text-xs font-bold text-brand-text hover:underline"
                  >
                    + Cadastrar Pet para {selectedClient.name.split(' ')[0]}
                  </button>
                )}
              </div>

              {!selectedClient ? (
                <div className="flex w-full items-center gap-1.5 rounded-xl border border-line bg-surface-raised p-2.5 text-xs italic text-content-muted">
                  <i className="ph ph-info text-sm text-content-muted" aria-hidden="true" />
                  Primeiro selecione um tutor acima para carregar seus animais vinculados.
                </div>
              ) : selectedClient.pets.length === 0 ? (
                <div className="flex items-center justify-between rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-800">
                  <span>Este tutor ainda não possui pets cadastrados.</span>
                  <button
                    type="button"
                    onClick={() => onOpenNewPetModal(selectedClient)}
                    className="cursor-pointer font-bold text-brand-text hover:underline"
                  >
                    + Cadastrar Pet Agora
                  </button>
                </div>
              ) : (
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-[11px] text-content-secondary">
                    <span>
                      {isEditing
                        ? 'Selecione o pet deste atendimento:'
                        : 'Selecione um ou mais pets para esta visita:'}
                    </span>
                    {!isEditing && selectedPetIds.length > 0 && (
                      <span className="rounded-full border border-brand-border bg-brand-subtle px-2 py-0.5 font-bold tabular-nums text-brand-text">
                        {selectedPetIds.length} {selectedPetIds.length === 1 ? 'selecionado' : 'selecionados'}
                      </span>
                    )}
                  </div>
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                    {selectedClient.pets.map((p) => {
                      const isSelected = isEditing ? petId === p.id : selectedPetIds.includes(p.id);
                      const petIcon = getPetIcon(p.species);
                      return (
                        <label
                          key={p.id}
                          className={`group flex cursor-pointer items-center justify-between gap-2.5 rounded-xl border p-2.5 transition-all focus-within:ring-2 focus-within:ring-brand/40 ${
                            isSelected
                              ? 'border-brand-primary bg-brand-subtle shadow-xs'
                              : 'border-line bg-surface hover:border-brand-border hover:bg-surface-raised/60'
                          }`}
                        >
                          <input
                            type={isEditing ? 'radio' : 'checkbox'}
                            name={isEditing ? 'editing-pet' : undefined}
                            checked={isSelected}
                            onChange={() => (isEditing ? setPetId(p.id) : onTogglePet(p.id))}
                            className="sr-only"
                          />
                          <div className="flex min-w-0 items-center gap-2.5">
                            <div
                              className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border text-base transition-colors ${
                                isSelected
                                  ? 'border-brand-primary bg-brand-primary text-white'
                                  : 'border-line bg-surface-raised text-content-muted group-hover:bg-brand-subtle group-hover:text-brand-text'
                              }`}
                            >
                              <i className={`ph-fill ${petIcon}`} aria-hidden="true" />
                            </div>
                            <div className="min-w-0">
                              <div className="truncate text-xs font-bold text-content-strong">{p.name}</div>
                              <div className="truncate text-[11px] text-content-secondary">
                                {p.species}
                                {p.breed ? ` • ${p.breed}` : ''}
                              </div>
                            </div>
                          </div>
                          <span
                            aria-hidden="true"
                            className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border text-xs transition-colors ${
                              isSelected
                                ? 'border-brand-primary bg-brand-primary text-white'
                                : 'border-line-strong bg-surface text-transparent group-hover:border-brand-border'
                            }`}
                          >
                            <i className="ph-bold ph-check" />
                          </span>
                        </label>
                      );
                    })}
                  </div>
                  {!isEditing && selectedPetIds.length > 1 && (
                    <div className="flex items-center gap-1.5 rounded-xl border border-brand-border bg-brand-subtle px-3 py-2 text-[11px] font-semibold text-brand-text">
                      <i className="ph-fill ph-calendar-check shrink-0 text-sm" aria-hidden="true" />
                      <span>
                        Serão reservados {selectedPetIds.length} blocos consecutivos na agenda deste profissional.
                      </span>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>

          {/* SEÇÃO 2: SERVIÇO & DURAÇÃO */}
          <div className="space-y-3 rounded-2xl border border-line bg-surface-muted p-4">
            <div>
              <label
                htmlFor="appointment-service"
                className="mb-1.5 flex items-center gap-1.5 text-xs font-bold text-content-primary"
              >
                <i className="ph ph-stethoscope text-brand-text" aria-hidden="true" />
                2. Procedimento / Serviço Clínico:
              </label>
              <select
                id="appointment-service"
                value={serviceId}
                onChange={(e) => onServiceChange(e.target.value)}
                className={fieldClass}
                required
              >
                <option value="" disabled>
                  Selecione um procedimento...
                </option>
                {services.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name} — {formatCurrencyBRL(s.price)}
                  </option>
                ))}
              </select>
            </div>

            {selectedService && (
              <div className="flex items-center justify-between rounded-xl border border-line bg-surface p-3 text-xs text-content-secondary">
                <span>
                  <strong className="text-content-primary">Categoria:</strong> {selectedService.category}
                </span>
                <span className="font-display text-sm font-extrabold tabular-nums text-brand-text">
                  {formatCurrencyBRL(selectedService.price)}
                </span>
              </div>
            )}
          </div>

          {/* SEÇÃO 3: DATA, HORÁRIO & VETERINÁRIO */}
          <div className="space-y-3.5 rounded-2xl border border-line bg-surface-muted p-4">
            <label className="flex items-center gap-1.5 text-xs font-bold text-content-primary">
              <i className="ph ph-clock text-brand-text" aria-hidden="true" />
              3. Data, Horário e Profissional:
            </label>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div>
                <label className="mb-1 block text-[11px] font-semibold text-content-secondary">Data:</label>

                <DatePicker
                  selected={date ? new Date(`${date}T12:00:00`) : null}
                  onChange={(selectedDate: Date | null) => {
                    setDate(
                      selectedDate
                        ? [
                            selectedDate.getFullYear(),
                            String(selectedDate.getMonth() + 1).padStart(2, '0'),
                            String(selectedDate.getDate()).padStart(2, '0'),
                          ].join('-')
                        : '',
                    );
                  }}
                  dateFormat="dd/MM/yyyy"
                  locale={ptBR}
                  placeholderText="dd/mm/aaaa"
                  className={`${fieldClass} tabular-nums`}
                  required
                />
              </div>

              <div>
                <label
                  htmlFor="appointment-time"
                  className="mb-1 block text-[11px] font-semibold text-content-secondary"
                >
                  Horário de Início:
                </label>
                <select
                  id="appointment-time"
                  value={time}
                  onChange={(e) => setTime(e.target.value)}
                  className={`${fieldClass} tabular-nums`}
                  required
                  aria-label="Selecione o horário de início, em formato 24 horas"
                >
                  {!timeOptions.includes(time) && time && (
                    <option value={time}>{time} (selecionado)</option>
                  )}
                  {timeOptions.map((option) => (
                    <option key={option} value={option}>
                      {option}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor="appointment-duration"
                  className="mb-1 block text-[11px] font-semibold text-content-secondary"
                >
                  Duração:
                </label>
                <select
                  id="appointment-duration"
                  value={duration}
                  onChange={(e) => setDuration(Number(e.target.value))}
                  className={`${fieldClass} tabular-nums`}
                  aria-label="Selecione a duração do atendimento"
                >
                  {!durationOptions.includes(duration) && (
                    <option value={duration}>
                      {duration === 0 ? 'Tempo indeterminado' : `${duration} minutos`}
                    </option>
                  )}
                  {[...durationOptions.filter((option) => option !== 0), 0].map((option) => (
                    <option key={option} value={option}>
                      {option === 0 ? 'Indeterminado' : `${option} minutos`}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Alerta de Feriado Nacional (Brasil API) e Horário Especial */}
            {!checkingDate && dateCheckResult && dateCheckResult.hasWarning && (
              <div className="space-y-1.5 rounded-2xl border border-amber-200 bg-amber-50/90 p-3 text-xs text-amber-900 shadow-xs animate-fadeIn">
                <div className="flex items-center gap-1.5 font-bold text-amber-800">
                  <i className="ph-fill ph-warning-circle text-base text-amber-600" aria-hidden="true" />
                  <span>Aviso de Calendário e Expediente:</span>
                </div>
                <ul className="list-inside list-disc space-y-1 pl-1 text-[11px] leading-relaxed">
                  {dateCheckResult.warnings.map((w, idx) => (
                    <li key={idx}>{w}</li>
                  ))}
                </ul>
                {dateCheckResult.isHoliday && (
                  <div className="flex items-center gap-1 pt-0.5 text-[10px] italic text-amber-700">
                    <i className="ph ph-flag-banner" aria-hidden="true" />
                    <span>Feriado Nacional validado com a Brasil API.</span>
                  </div>
                )}
              </div>
            )}

            <div>
              <label
                htmlFor="appointment-vet"
                className="mb-1 block text-[11px] font-semibold text-content-secondary"
              >
                Veterinário Responsável:
              </label>
              <select
                id="appointment-vet"
                value={vetName}
                onChange={(e) => setVetName(e.target.value)}
                className={fieldClass}
                required
              >
                <option value="" disabled>
                  Selecione um veterinário...
                </option>
                {vetName && !veterinarianNames.includes(vetName) && (
                  <option key={vetName} value={vetName}>
                    {vetName} (do agendamento)
                  </option>
                )}
                {veterinarianNames.map((vet) => (
                  <option key={vet} value={vet}>
                    {vet}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="appointment-resource"
                className="mb-1 block text-[11px] font-semibold text-content-secondary"
              >
                Consultório / Sala (opcional):
              </label>
              <select
                id="appointment-resource"
                value={resourceId}
                onChange={(e) => setResourceId(e.target.value)}
                className={fieldClass}
              >
                <option value="">Nenhuma sala vinculada</option>
                {clinicResources.map((res) => {
                  const statusLabel =
                    res.status === 'DISPONIVEL'
                      ? ''
                      : res.status === 'EM_MANUTENCAO'
                        ? ' • Em manutenção'
                        : ' • Indisponível';
                  return (
                    <option key={res.id} value={res.id}>
                      {res.name}
                      {res.officeName ? ` (${res.officeName})` : ''}
                      {statusLabel}
                    </option>
                  );
                })}
              </select>
            </div>

            <div>
              <label
                htmlFor="appointment-notes"
                className="mb-1 block text-[11px] font-semibold text-content-secondary"
              >
                Observações Clínicas / Instruções de Jejum:
              </label>
              <textarea
                id="appointment-notes"
                rows={2}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Ex: Animal em jejum de 8h, trazer exames de sangue anteriores..."
                className={fieldClass}
              />
            </div>
          </div>

          {/* BOTÕES DE AÇÃO COM FEEDBACK */}
          <div className="flex justify-end gap-2.5 border-t border-line pt-4">
            <button
              type="button"
              onClick={onClose}
              className="cursor-pointer rounded-xl border border-line bg-surface px-5 py-2.5 text-sm font-bold text-content-secondary transition-colors hover:bg-surface-raised"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="vc-tactile flex cursor-pointer items-center gap-2 rounded-xl bg-brand-primary px-6 py-2.5 text-sm font-bold text-white shadow-brand transition-colors hover:bg-brand-hover disabled:opacity-60"
            >
              {submitting ? (
                <>
                  <i className="ph ph-spinner animate-spin text-base" aria-hidden="true" />
                  <span>Validando e Salvando...</span>
                </>
              ) : (
                <>
                  <i className="ph-bold ph-check text-base" aria-hidden="true" />
                  <span>{isEditing ? 'Salvar Alterações' : 'Confirmar e Salvar'}</span>
                </>
              )}
            </button>
          </div>
          </form>
        </div>
      </div>
    </div>

    {/* DIÁLOGO MODAL DE CONFIRMAÇÃO EM FERIADO / HORÁRIO ESPECIAL (fora do container com transform/scroll para blur total) */}
    {showHolidayConfirmation && dateCheckResult && (
      <div
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="holiday-confirm-title"
        className="fixed inset-0 z-[95] flex items-center justify-center bg-slate-950/75 p-4 backdrop-blur-md modal-backdrop-enter"
      >
        <div className="w-full max-w-md rounded-3xl border border-amber-200 bg-surface p-6 shadow-modal modal-panel-enter">
          <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-amber-100 text-amber-600">
            <i className="ph-fill ph-calendar-x text-2xl" aria-hidden="true" />
          </div>
          <h4
            id="holiday-confirm-title"
            className="text-center font-display text-base font-extrabold text-content-strong"
          >
            {dateCheckResult.isHoliday
              ? `Agendamento no Feriado: ${dateCheckResult.holidayName || 'Feriado'}`
              : 'Agendamento em Horário Especial'}
          </h4>
          <div className="my-3.5 space-y-1.5 rounded-2xl bg-amber-50 p-3.5 text-xs text-amber-900">
            {dateCheckResult.warnings.map((w, i) => (
              <p key={i} className="leading-relaxed">
                {w}
              </p>
            ))}
            <p className="pt-1 font-semibold text-content-primary">
              Deseja realmente confirmar esta consulta como exceção / emergência?
            </p>
          </div>
          <div className="flex justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={dismissHolidayPrompt}
              className="cursor-pointer rounded-xl border border-line bg-surface px-4 py-2 text-xs font-bold text-content-secondary transition-colors hover:bg-surface-raised"
            >
              Corrigir Data / Horário
            </button>
            <button
              type="button"
              onClick={confirmHolidayAndSave}
              disabled={submitting}
              className="vc-tactile flex cursor-pointer items-center gap-1.5 rounded-xl bg-amber-600 px-4 py-2 text-xs font-bold text-white shadow-sm transition-colors hover:bg-amber-700"
            >
              {submitting ? (
                <i className="ph ph-spinner animate-spin text-sm" aria-hidden="true" />
              ) : (
                <i className="ph-bold ph-check text-sm" aria-hidden="true" />
              )}
              Sim, Confirmar Agendamento
            </button>
          </div>
        </div>
      </div>
    )}
    </>
  );
};
