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

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="new-appointment-title"
      className={`fixed inset-0 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4 z-50 ${backdropAnimationClass}`}
    >
      <div className={`bg-white rounded-2xl max-w-xl w-full p-5 sm:p-6 shadow-2xl border border-slate-100 max-h-[90dvh] overflow-y-auto relative ${panelAnimationClass}`}>
        {/* Cabeçalho Didático */}
        <div className="flex justify-between items-start mb-4">
          <div>
            <div className="flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
              <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-700">
                {isEditing ? 'Editar Consulta' : 'Novo Agendamento Clínico'}
              </span>
            </div>
            <h3 id="new-appointment-title" className="text-xl font-bold text-slate-800 mt-1">
              {isEditing ? 'Atualizar Consulta ou Procedimento' : 'Marcar Consulta ou Procedimento'}
            </h3>
            <p className="text-xs text-slate-400 mt-0.5">
              Siga os passos abaixo. O sistema verificará feriados, disponibilidade e sincronizará
              no calendário.
            </p>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-slate-100 text-slate-500 hover:bg-slate-200 flex items-center justify-center cursor-pointer transition-colors"
            aria-label="Fechar modal"
          >
            <i className="ph ph-x text-base"></i>
          </button>
        </div>

        {/* Guia Didático por Etapas */}
        <div className="grid grid-cols-3 gap-2 mb-5 text-center text-[11px] font-semibold">
          <div
            className={`py-1.5 px-2 rounded-lg border flex items-center justify-center gap-1.5 ${selectedClient && petId
              ? 'bg-emerald-50 border-emerald-300 text-emerald-700'
              : 'bg-slate-50 border-slate-200 text-slate-600'
              }`}
          >
            <span className="w-4 h-4 rounded-full bg-slate-200 text-slate-700 text-[10px] flex items-center justify-center font-bold">
              1
            </span>
            <span>Paciente</span>
          </div>
          <div
            className={`py-1.5 px-2 rounded-lg border flex items-center justify-center gap-1.5 ${serviceId
              ? 'bg-emerald-50 border-emerald-300 text-emerald-700'
              : 'bg-slate-50 border-slate-200 text-slate-600'
              }`}
          >
            <span className="w-4 h-4 rounded-full bg-slate-200 text-slate-700 text-[10px] flex items-center justify-center font-bold">
              2
            </span>
            <span>Serviço</span>
          </div>
          <div
            className={`py-1.5 px-2 rounded-lg border flex items-center justify-center gap-1.5 ${date && time
              ? 'bg-emerald-50 border-emerald-300 text-emerald-700'
              : 'bg-slate-50 border-slate-200 text-slate-600'
              }`}
          >
            <span className="w-4 h-4 rounded-full bg-slate-200 text-slate-700 text-[10px] flex items-center justify-center font-bold">
              3
            </span>
            <span>Data & Hora</span>
          </div>
        </div>

        {/* Atalho de Urgência / Emergência */}
        {!isEditing && onApplyEmergency && (
          <div className="mb-4 flex flex-col gap-2 rounded-xl border border-rose-200 bg-rose-50/70 p-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="text-xs text-rose-900">
              <p className="font-bold flex items-center gap-1.5">
                <i className="ph-fill ph-siren text-rose-600 text-sm"></i>
                Atendimento imediato de urgência?
              </p>
              <p className="text-[11px] text-rose-700 mt-0.5">
                Define o horário para este exato instante e seleciona o serviço de emergência.
              </p>
            </div>
            <button
              type="button"
              onClick={onApplyEmergency}
              className="shrink-0 rounded-lg bg-rose-600 px-3.5 py-2 text-xs font-bold text-white shadow-sm hover:bg-rose-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500 focus-visible:ring-offset-2 cursor-pointer transition-colors inline-flex items-center justify-center gap-1.5"
            >
              <i className="ph-fill ph-lightning text-sm"></i>
              {isEmergencyMode ? 'Atualizar horário de urgência' : 'É uma urgência (Agendar agora)'}
            </button>
          </div>
        )}

        {isEmergencyMode && (
          <div
            role="status"
            aria-live="polite"
            className="mb-4 rounded-xl border border-rose-300 bg-rose-100/80 px-3.5 py-2.5 text-xs font-semibold text-rose-900 flex items-center gap-2"
          >
            <i className="ph-fill ph-warning-octagon text-base text-rose-600 shrink-0"></i>
            <span>
              Modo Emergência ativo: horário definido para agora ({time}) com atendimento prioritário.
            </span>
          </div>
        )}

        {/* Horário ocupado por profissional ou recurso compartilhado */}
        {conflictingAppointment && (
          <div
            role="alert"
            className="bg-amber-50 border border-amber-300 text-amber-900 text-xs p-3.5 rounded-xl mb-4 flex items-start gap-2.5 animate-fadeIn"
          >
            <i className="ph-fill ph-warning text-base text-amber-600 shrink-0 mt-0.5"></i>
            <div>
              <p className="font-bold text-amber-900">
                Horário indisponível:
              </p>
              <p className="mt-0.5 text-amber-800 leading-relaxed">
                O profissional ou o recurso necessário já está reservado neste intervalo:
              </p>
              <div className="mt-1 text-[11px] text-amber-900 bg-amber-100/70 p-2 rounded-lg border border-amber-200">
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
              <p className="mt-1 text-[10px] text-amber-700 italic">
                Escolha outro horário para evitar conflito de agenda ou de recurso clínico.
              </p>
            </div>
          </div>
        )}

        {/* Alerta de Erro de Validação de Campos */}
        {errorMessage && (
          <div
            role="alert"
            className="bg-rose-50 border border-rose-200 text-rose-700 text-xs p-3.5 rounded-xl mb-4 flex items-start gap-2.5 animate-fadeIn"
          >
            <i className="ph-fill ph-warning-circle text-base text-rose-500 shrink-0 mt-0.5"></i>
            <div>
              <p className="font-bold">Atenção ao preencher:</p>
              <p className="mt-0.5">{errorMessage}</p>
            </div>
          </div>
        )}

        <form onSubmit={onSubmit} className="space-y-4">
          {/* SEÇÃO 1: TUTOR E PACIENTE */}
          <div className="bg-slate-50/70 p-4 rounded-xl border border-slate-200/80 space-y-3">
            <div className="relative">
              <div className="flex justify-between items-center mb-1">
                <label className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
                  <i className="ph ph-user text-emerald-600"></i>
                  1. Tutor Responsável (Cliente):
                </label>
                <button
                  type="button"
                  onClick={onOpenNewTutorModal}
                  className="text-xs font-bold text-emerald-600 hover:underline cursor-pointer"
                >
                  + Cadastrar Novo Tutor
                </button>
              </div>

              {selectedClient ? (
                <div className="flex items-center justify-between p-3 bg-white border border-emerald-300 rounded-xl text-sm shadow-xs">
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-full bg-emerald-600 text-white flex items-center justify-center font-bold text-xs">
                      {selectedClient.name[0].toUpperCase()}
                    </div>
                    <div>
                      <div className="font-bold text-slate-800 leading-tight">
                        {selectedClient.name}
                      </div>
                      <div className="text-xs text-slate-500">
                        Tel: {selectedClient.phone}{' '}
                        {selectedClient.cpf && `• CPF: ${selectedClient.cpf}`}
                      </div>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={onClearTutor}
                    className="text-xs text-slate-500 hover:text-rose-600 font-bold px-2 py-1 rounded hover:bg-slate-50 transition-colors cursor-pointer"
                    title="Trocar de tutor"
                  >
                    <span className="flex items-center gap-1">
                      <i className="ph ph-arrows-clockwise text-xs"></i>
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
                      className="w-full bg-white border border-slate-200 rounded-lg pl-9 pr-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500 font-medium"
                    />
                    <i className="ph ph-magnifying-glass absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"></i>
                  </div>

                  {tutorSearchInput.trim().length === 1 && (
                    <p className="text-[11px] text-slate-500 mt-1 pl-1 flex items-center gap-1">
                      <i className="ph ph-info text-xs"></i>
                      Digite mais 1 letra para ver as recomendações de tutores...
                    </p>
                  )}

                  {isTutorDropdownOpen && tutorSearchInput.trim().length >= 2 && (
                    <div className="absolute left-0 right-0 top-full mt-1.5 bg-white border border-slate-200 rounded-xl shadow-xl max-h-52 overflow-y-auto z-40 divide-y divide-slate-100">
                      {tutorRecommendations.length === 0 ? (
                        <div className="p-3.5 text-xs text-slate-400 text-center">
                          Nenhum tutor encontrado com &quot;{tutorSearchInput}&quot;.
                          <button
                            type="button"
                            onClick={onOpenNewTutorModal}
                            className="block mx-auto mt-2 text-emerald-600 font-bold hover:underline"
                          >
                            + Cadastrar &quot;{tutorSearchInput}&quot; agora
                          </button>
                        </div>
                      ) : (
                        tutorRecommendations.map((c) => (
                          <div
                            key={c.id}
                            onClick={() => onSelectTutor(c)}
                            className="p-2.5 hover:bg-emerald-50/70 cursor-pointer flex items-center justify-between text-sm transition-colors"
                          >
                            <div>
                              <span className="font-bold text-slate-800">{c.name}</span>
                              <span className="text-xs text-slate-500 ml-2">
                                ({c.phone}) &bull; {c.pets.length} pets
                              </span>
                            </div>
                            <span className="text-xs text-emerald-600 font-semibold">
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
              <div className="flex justify-between items-center mb-1">
                <label className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
                  <i className="ph ph-paw-print text-emerald-600"></i>
                  Animal Paciente:
                </label>
                {selectedClient && (
                  <button
                    type="button"
                    onClick={() => onOpenNewPetModal(selectedClient)}
                    className="text-xs font-bold text-emerald-600 hover:underline cursor-pointer"
                  >
                    + Cadastrar Pet para {selectedClient.name.split(' ')[0]}
                  </button>
                )}
              </div>

              {!selectedClient ? (
                <div className="w-full bg-slate-100/80 border border-slate-200 rounded-lg p-2.5 text-xs text-slate-500 italic flex items-center gap-1.5">
                  <i className="ph ph-info text-sm text-slate-400"></i>
                  Primeiro selecione um tutor acima para carregar seus animais vinculados.
                </div>
              ) : selectedClient.pets.length === 0 ? (
                <div className="p-3 bg-amber-50 border border-amber-200 rounded-lg flex items-center justify-between text-xs text-amber-800">
                  <span>Este tutor ainda não possui pets cadastrados.</span>
                  <button
                    type="button"
                    onClick={() => onOpenNewPetModal(selectedClient)}
                    className="font-bold text-emerald-600 hover:underline cursor-pointer"
                  >
                    + Cadastrar Pet Agora
                  </button>
                </div>
              ) : (
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-[11px] text-slate-500">
                    <span>
                      {isEditing
                        ? 'Selecione o pet deste atendimento:'
                        : 'Selecione um ou mais pets para esta visita:'}
                    </span>
                    {!isEditing && selectedPetIds.length > 0 && (
                      <span className="font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-full">
                        {selectedPetIds.length} {selectedPetIds.length === 1 ? 'selecionado' : 'selecionados'}
                      </span>
                    )}
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {selectedClient.pets.map((p) => {
                      const isSelected = isEditing ? petId === p.id : selectedPetIds.includes(p.id);
                      const petIcon = getPetIcon(p.species);
                      return (
                        <label
                          key={p.id}
                          className={`group flex cursor-pointer items-center justify-between gap-2.5 rounded-xl border p-2.5 transition-all focus-within:ring-2 focus-within:ring-emerald-500 ${isSelected
                            ? 'border-emerald-400 bg-emerald-50/70 shadow-xs'
                            : 'border-slate-200 bg-white hover:border-emerald-200 hover:bg-slate-50'
                            }`}
                        >
                          <input
                            type={isEditing ? 'radio' : 'checkbox'}
                            name={isEditing ? 'editing-pet' : undefined}
                            checked={isSelected}
                            onChange={() => (isEditing ? setPetId(p.id) : onTogglePet(p.id))}
                            className="sr-only"
                          />
                          <div className="flex items-center gap-2.5 min-w-0">
                            <div
                              className={`w-8 h-8 rounded-full flex items-center justify-center text-base shrink-0 border transition-colors ${isSelected
                                ? 'bg-emerald-600 text-white border-emerald-600'
                                : 'bg-slate-100 text-slate-500 border-slate-200 group-hover:bg-emerald-50 group-hover:text-emerald-600'
                                }`}
                            >
                              <i className={`ph-fill ${petIcon}`}></i>
                            </div>
                            <div className="min-w-0">
                              <div className="font-bold text-xs text-slate-800 truncate">{p.name}</div>
                              <div className="text-[11px] text-slate-500 truncate">
                                {p.species}{p.breed ? ` • ${p.breed}` : ''}
                              </div>
                            </div>
                          </div>
                          <span
                            aria-hidden="true"
                            className={`w-5 h-5 rounded-full flex items-center justify-center text-xs shrink-0 border transition-colors ${isSelected
                              ? 'bg-emerald-600 border-emerald-600 text-white'
                              : 'bg-white border-slate-300 text-transparent group-hover:border-emerald-300'
                              }`}
                          >
                            <i className="ph-bold ph-check"></i>
                          </span>
                        </label>
                      );
                    })}
                  </div>
                  {!isEditing && selectedPetIds.length > 1 && (
                    <div className="rounded-lg border border-emerald-200 bg-emerald-50/70 px-3 py-2 text-[11px] font-semibold text-emerald-800 flex items-center gap-1.5">
                      <i className="ph-fill ph-calendar-check text-sm text-emerald-600 shrink-0"></i>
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
          <div className="bg-slate-50/70 p-4 rounded-xl border border-slate-200/80 space-y-3">
            <div>
              <label htmlFor="appointment-service" className="block text-xs font-bold text-slate-700 mb-1 flex items-center gap-1.5">
                <i className="ph ph-stethoscope text-emerald-600"></i>
                2. Procedimento / Serviço Clínico:
              </label>
              <select
                id="appointment-service"
                value={serviceId}
                onChange={(e) => onServiceChange(e.target.value)}
                className="w-full bg-white border border-slate-200 rounded-lg p-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500 font-medium"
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
              <div className="bg-white p-2.5 rounded-lg border border-slate-200 text-xs text-slate-600 flex items-center justify-between">
                <span>
                  <strong>Categoria:</strong> {selectedService.category}
                </span>
                <span className="font-bold text-emerald-700">
                  {formatCurrencyBRL(selectedService.price)}
                </span>
              </div>
            )}
          </div>

          {/* SEÇÃO 3: DATA, HORÁRIO & VETERINÁRIO */}
          <div className="bg-slate-50/70 p-4 rounded-xl border border-slate-200/80 space-y-3">
            <label className="block text-xs font-bold text-slate-700 flex items-center gap-1.5">
              <i className="ph ph-clock text-emerald-600"></i>
              3. Data, Horário e Profissional:
            </label>

            <div className="grid grid-cols-3 gap-3">
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">Data:</label>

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
                  className="w-full bg-white border border-slate-200 rounded-lg p-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500 font-medium"
                  required
                />
              </div>

              <div>
                <label htmlFor="appointment-time" className="block text-[11px] font-semibold text-slate-600 mb-1">
                  Horário de Início:
                </label>
                <select
                  id="appointment-time"
                  value={time}
                  onChange={(e) => setTime(e.target.value)}
                  className="w-full bg-white border border-slate-200 rounded-lg p-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500 font-medium"
                  required
                  aria-label="Selecione o horário de início, em formato 24 horas"
                >
                  {!timeOptions.includes(time) && time && <option value={time}>{time} (selecionado)</option>}
                  {timeOptions.map((option) => <option key={option} value={option}>{option}</option>)}
                </select>
              </div>

              <div>
                <label htmlFor="appointment-duration" className="block text-[11px] font-semibold text-slate-600 mb-1">
                  Duração:
                </label>
                <select
                  id="appointment-duration"
                  value={duration}
                  onChange={(e) => setDuration(Number(e.target.value))}
                  className="w-full bg-white border border-slate-200 rounded-lg p-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500 font-medium"
                  aria-label="Selecione a duração do atendimento"
                >
                  {!durationOptions.includes(duration) && <option value={duration}>{duration === 0 ? 'Tempo indeterminado' : `${duration} minutos`}</option>}
                  {[...durationOptions.filter((option) => option !== 0), 0].map((option) => (
                    <option key={option} value={option}>
                      {option === 0 ? 'Indeterminado' : `${option} minutos`}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Alerta de Feriado Nacional (Brasil API) e Horário Especial */}
            {!checkingDate &&
              dateCheckResult &&
              dateCheckResult.hasWarning && (
                <div className="bg-amber-50/90 border border-amber-200 rounded-xl p-3 text-xs text-amber-900 animate-fadeIn space-y-1.5 shadow-xs">
                  <div className="flex items-center gap-1.5 font-bold text-amber-800">
                    <i className="ph-fill ph-warning-circle text-base text-amber-600"></i>
                    <span>Aviso de Calendário e Expediente:</span>
                  </div>
                  <ul className="list-disc list-inside space-y-1 pl-1 text-[11px] leading-relaxed">
                    {dateCheckResult.warnings.map((w, idx) => (
                      <li key={idx}>{w}</li>
                    ))}
                  </ul>
                  {dateCheckResult.isHoliday && (
                    <div className="flex items-center gap-1 text-[10px] text-amber-700 italic pt-0.5">
                      <i className="ph ph-flag-banner"></i>
                      <span>Feriado Nacional validado com a Brasil API.</span>
                    </div>
                  )}
                </div>
              )}

            <div>
              <label htmlFor="appointment-vet" className="block text-[11px] font-semibold text-slate-600 mb-1">
                Veterinário Responsável:
              </label>
              <select
                id="appointment-vet"
                value={vetName}
                onChange={(e) => setVetName(e.target.value)}
                className="w-full bg-white border border-slate-200 rounded-lg p-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500 font-medium"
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
              <label htmlFor="appointment-resource" className="block text-[11px] font-semibold text-slate-600 mb-1">
                Consultório / Sala (opcional):
              </label>
              <select
                id="appointment-resource"
                value={resourceId}
                onChange={(e) => setResourceId(e.target.value)}
                className="w-full bg-white border border-slate-200 rounded-lg p-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500 font-medium"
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
              <label htmlFor="appointment-notes" className="block text-[11px] font-semibold text-slate-600 mb-1">
                Observações Clínicas / Instruções de Jejum:
              </label>
              <textarea
                id="appointment-notes"
                rows={2}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Ex: Animal em jejum de 8h, trazer exames de sangue anteriores..."
                className="w-full bg-white border border-slate-200 rounded-lg p-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
              ></textarea>
            </div>
          </div>

          {/* BOTÕES DE AÇÃO COM FEEDBACK */}
          <div className="flex justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-5 py-2.5 border border-slate-200 rounded-lg text-slate-600 text-sm font-semibold hover:bg-slate-50 transition-colors cursor-pointer"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-sm px-6 py-2.5 rounded-lg transition-colors cursor-pointer disabled:opacity-60 flex items-center gap-2 shadow-sm shadow-emerald-600/30"
            >
              {submitting ? (
                <>
                  <i className="ph ph-spinner animate-spin text-base"></i>
                  <span>Validando e Salvando...</span>
                </>
              ) : (
                <>
                  <i className="ph ph-check text-base"></i>
                  <span>{isEditing ? 'Salvar Alterações' : 'Confirmar e Salvar'}</span>
                </>
              )}
            </button>
          </div>
        </form>

        {/* DIÁLOGO MODAL DE CONFIRMAÇÃO EM FERIADO / HORÁRIO ESPECIAL */}
        {showHolidayConfirmation && dateCheckResult && (
          <div
            role="alertdialog"
            aria-modal="true"
            className="fixed inset-0 bg-slate-900/75 backdrop-blur-sm flex items-center justify-center p-4 z-60 animate-fadeIn"
          >
            <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-amber-200">
              <div className="w-12 h-12 rounded-full bg-amber-100 text-amber-600 flex items-center justify-center mx-auto mb-3">
                <i className="ph-fill ph-calendar-x text-2xl"></i>
              </div>
              <h4 className="text-base font-bold text-slate-800 text-center">
                {dateCheckResult.isHoliday
                  ? `Agendamento no Feriado: ${dateCheckResult.holidayName || 'Feriado'}`
                  : 'Agendamento em Horário Especial'}
              </h4>
              <div className="bg-amber-50 rounded-xl p-3.5 my-3.5 text-xs text-amber-900 space-y-1.5">
                {dateCheckResult.warnings.map((w, i) => (
                  <p key={i} className="leading-relaxed">
                    {w}
                  </p>
                ))}
                <p className="font-semibold pt-1 text-slate-700">
                  Deseja realmente confirmar esta consulta como exceção / emergência?
                </p>
              </div>
              <div className="flex justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={dismissHolidayPrompt}
                  className="px-4 py-2 border border-slate-200 rounded-lg text-slate-600 text-xs font-semibold hover:bg-slate-50 cursor-pointer transition-colors"
                >
                  Corrigir Data / Horário
                </button>
                <button
                  type="button"
                  onClick={confirmHolidayAndSave}
                  disabled={submitting}
                  className="bg-amber-600 hover:bg-amber-700 text-white font-semibold text-xs px-4 py-2 rounded-lg transition-colors cursor-pointer flex items-center gap-1.5 shadow-sm"
                >
                  {submitting ? (
                    <i className="ph ph-spinner animate-spin text-sm"></i>
                  ) : (
                    <i className="ph ph-check text-sm"></i>
                  )}
                  Sim, Confirmar Agendamento
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

