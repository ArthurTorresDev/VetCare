'use client';

import React from 'react';
import { Pet, getPetIcon, calculateAgeDescription } from '@vetcare/shared';
import { ClientWithPets } from '../../types/index';
import { normalizeBrazilianPhone } from '../../utils/whatsapp';

interface ClientCardProps {
  client: ClientWithPets;
  onAddPet: (client: ClientWithPets) => void;
  onScheduleForClient: (client: ClientWithPets) => void;
  onEditClient?: (client: ClientWithPets) => void;
  onEditPet?: (client: ClientWithPets, pet: Pet) => void;
  onDeletePet?: (client: ClientWithPets, pet: Pet) => void;
  onDeleteClient?: (id: string, name: string) => void;
}

export const ClientCard: React.FC<ClientCardProps> = ({
  client,
  onAddPet,
  onScheduleForClient,
  onEditClient,
  onEditPet,
  onDeletePet,
  onDeleteClient,
}) => {
  const normalizedPhone = normalizeBrazilianPhone(client.phone);
  const whatsappUrl = normalizedPhone
    ? `https://wa.me/${normalizedPhone}?text=${encodeURIComponent(`Olá, ${client.name}! Aqui é da clínica veterinária.`)}`
    : null;

  return (
    <article className="vc-tactile group flex flex-col justify-between rounded-2xl border border-line bg-surface p-5 shadow-card transition-all hover:-translate-y-0.5 hover:border-brand-border hover:shadow-card-hover">
      <div>
        <div className="mb-3 flex items-start justify-between gap-2.5">
          <div className="flex min-w-0 items-center gap-3">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border border-brand-border bg-brand-subtle font-display text-base font-extrabold text-brand-text">
              {client.name[0]}
            </div>
            <div className="min-w-0">
              <h4 className="truncate font-display text-sm font-bold leading-tight text-content-strong transition-colors group-hover:text-brand-text">
                {client.name}
              </h4>
              <p className="mt-0.5 flex items-center gap-1.5 text-xs text-content-secondary">
                <i className="ph ph-phone text-content-muted" aria-hidden="true"></i>
                <span>{client.phone}</span>
                {whatsappUrl && (
                  <a
                    href={whatsappUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    title="Abrir conversa no WhatsApp"
                    aria-label={`Conversar com ${client.name} no WhatsApp`}
                    className="inline-flex items-center text-brand-text transition-colors hover:opacity-80"
                  >
                    <i className="ph-fill ph-whatsapp-logo text-sm" aria-hidden="true"></i>
                  </a>
                )}
              </p>
              <p className="truncate text-[11px] text-content-muted">{client.email}</p>
            </div>
          </div>

          <div className="flex items-center gap-1 opacity-75 transition-opacity group-hover:opacity-100">
            {onEditClient && (
              <button
                type="button"
                onClick={() => onEditClient(client)}
                className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg text-content-muted transition-colors hover:bg-brand-subtle hover:text-brand-text"
                title="Editar dados do tutor"
                aria-label={`Editar tutor ${client.name}`}
              >
                <i className="ph ph-pencil-simple text-sm" aria-hidden="true"></i>
              </button>
            )}
            {onDeleteClient && (
              <button
                type="button"
                onClick={() => onDeleteClient(client.id, client.name)}
                className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg text-content-muted transition-colors hover:bg-rose-50 hover:text-rose-600"
                title="Excluir tutor"
                aria-label={`Excluir tutor ${client.name}`}
              >
                <i className="ph ph-trash text-sm" aria-hidden="true"></i>
              </button>
            )}
          </div>
        </div>

        {client.cpf && (
          <p className="mb-3 w-fit rounded-lg border border-line bg-surface-muted px-2.5 py-0.5 text-[11px] font-medium text-content-secondary">
            CPF: {client.cpf}
          </p>
        )}

        <div className="border-t border-line pt-3">
          <div className="mb-2 flex items-center justify-between">
            <span className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-content-muted">
              <i className="ph ph-paw-print text-brand" aria-hidden="true"></i>
              Animais ({client.pets.length})
            </span>
            <button
              type="button"
              onClick={() => onAddPet(client)}
              className="flex cursor-pointer items-center gap-1 text-xs font-bold text-brand-text hover:underline"
            >
              <i className="ph ph-plus-circle" aria-hidden="true"></i>
              Adicionar Pet
            </button>
          </div>

          {client.pets.length === 0 ? (
            <div className="rounded-xl border border-dashed border-line bg-surface-muted p-3 text-center">
              <p className="text-xs italic text-content-muted">Nenhum animal vinculado.</p>
              <button
                type="button"
                onClick={() => onAddPet(client)}
                className="mt-1 cursor-pointer text-xs font-bold text-brand-text hover:underline"
              >
                Cadastrar primeiro pet
              </button>
            </div>
          ) : (
            <div className="flex flex-col gap-1.5">
              {client.pets.map((p) => (
                <div
                  key={p.id}
                  className="flex items-center justify-between rounded-xl border border-line bg-surface-muted p-2.5 text-xs transition-colors hover:bg-surface-raised"
                >
                  <div className="flex min-w-0 items-center gap-2">
                    <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-line bg-surface text-brand-text">
                      <i className={`ph-fill ${getPetIcon(p.species)} text-xs`} aria-hidden="true"></i>
                    </div>
                    <div className="min-w-0 truncate">
                      <span className="font-bold text-content-strong">{p.name}</span>
                      <span className="ml-1.5 text-[10px] text-content-muted">
                        {p.species} &bull; {p.breed}
                      </span>
                    </div>
                  </div>

                  <div className="flex shrink-0 items-center gap-1 text-[10px] text-content-muted">
                    {p.sex && (
                      <span className="flex items-center gap-0.5 rounded-md border border-line bg-surface px-1.5 py-0.5 font-semibold text-content-secondary">
                        <i
                          className={`ph ${p.sex === 'Macho' ? 'ph-gender-male' : 'ph-gender-female'} text-xs`}
                          aria-hidden="true"
                        ></i>
                        {p.sex === 'Macho' ? 'M' : 'F'}
                      </span>
                    )}
                    {p.weightKg && (
                      <span className="rounded-md border border-line bg-surface px-1.5 py-0.5 font-semibold text-content-secondary">
                        {p.weightKg} kg
                      </span>
                    )}
                    {p.birthDate && (
                      <span className="hidden rounded-md border border-line bg-surface px-1.5 py-0.5 font-semibold text-content-secondary sm:inline-block">
                        {calculateAgeDescription(p.birthDate)}
                      </span>
                    )}
                    {onEditPet && (
                      <button
                        type="button"
                        onClick={() => onEditPet(client, p)}
                        className="ml-0.5 flex h-6 w-6 cursor-pointer items-center justify-center rounded-lg text-content-muted transition-colors hover:bg-brand-subtle hover:text-brand-text"
                        title={`Editar pet ${p.name}`}
                        aria-label={`Editar pet ${p.name}`}
                      >
                        <i className="ph ph-pencil-simple text-xs" aria-hidden="true"></i>
                      </button>
                    )}
                    {onDeletePet && (
                      <button
                        type="button"
                        onClick={() => onDeletePet(client, p)}
                        className="flex h-6 w-6 cursor-pointer items-center justify-center rounded-lg text-content-muted transition-colors hover:bg-rose-50 hover:text-rose-600"
                        title={`Excluir pet ${p.name}`}
                        aria-label={`Excluir pet ${p.name}`}
                      >
                        <i className="ph ph-trash text-xs" aria-hidden="true"></i>
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      <div className="mt-4 flex items-center justify-between gap-2 border-t border-line pt-3">
        <span className="text-[11px] text-content-muted">
          Desde {new Date(client.createdAt).toLocaleDateString('pt-BR')}
        </span>
        <button
          type="button"
          onClick={() => onScheduleForClient(client)}
          className="flex cursor-pointer items-center gap-1.5 rounded-xl px-2.5 py-1.5 text-xs font-bold text-brand-text transition-colors hover:bg-brand-subtle"
        >
          <i className="ph ph-calendar-plus text-sm" aria-hidden="true"></i>
          Agendar
        </button>
      </div>
    </article>
  );
};
