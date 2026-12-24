'use client';

import React, { useEffect, useRef, useState } from 'react';
import { fetchFotoPerfil, saveFotoPerfil } from '../../services/auth.service';
import { formatPhoneBR, isValidPhoneBR } from '../../utils/masks';

export interface ProfileDetails {
  name: string;
  role: string;
  email: string;
  phone: string;
  fotoPerfil?: string | null;
}

interface ProfileModalProps {
  isOpen: boolean;
  profile: ProfileDetails;
  onClose: () => void;
  onSave: (profile: ProfileDetails) => Promise<void> | void;
}

export const ProfileModal: React.FC<ProfileModalProps> = ({ isOpen, profile, onClose, onSave }) => {
  const [form, setForm] = useState<ProfileDetails>(profile);
  const [fotoPerfil, setFotoPerfil] = useState<string | null>(profile.fotoPerfil ?? null);
  const [fotoLoading, setFotoLoading] = useState(false);
  const [fotoError, setFotoError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Sincroniza o form e carrega a foto sempre que o modal abre
  useEffect(() => {
    if (!isOpen) return;
    setForm(profile);
    setFotoError(null);

    // Carrega foto de perfil do banco
    setFotoLoading(true);
    fetchFotoPerfil()
      .then((foto) => {
        setFotoPerfil(foto);
      })
      .catch(() => {
        // Silencioso: usa a foto do prop se existir
        setFotoPerfil(profile.fotoPerfil ?? null);
      })
      .finally(() => setFotoLoading(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !saving) onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, saving, onClose]);

  if (!isOpen) return null;

  const handleFotoChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    setFotoError(null);

    if (!file.type.startsWith('image/')) {
      setFotoError('Selecione um arquivo de imagem válido.');
      event.target.value = '';
      return;
    }

    if (file.size > 2 * 1024 * 1024) {
      setFotoError('A imagem deve ter no máximo 2 MB.');
      event.target.value = '';
      return;
    }

    const reader = new FileReader();
    reader.onloadend = () => {
      setFotoPerfil(reader.result as string);
    };
    reader.readAsDataURL(file);
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (form.phone.trim() && !isValidPhoneBR(form.phone)) {
      setFotoError('Informe um telefone válido com DDD (ex: (11) 98765-4321).');
      return;
    }
    setSaving(true);
    setFotoError(null);

    try {
      // Salva a foto no banco antes de chamar onSave
      await saveFotoPerfil(fotoPerfil);
      await onSave({ ...form, fotoPerfil });
    } catch (err: any) {
      setFotoError(err?.message || 'Erro ao salvar perfil.');
    } finally {
      setSaving(false);
    }
  };

  const fieldClass =
    'mt-1 w-full rounded-xl border border-line bg-surface-muted px-3.5 py-2.5 text-sm text-content-primary placeholder:text-content-muted transition-colors hover:border-line-strong focus:border-brand focus:bg-surface focus:outline-none focus:ring-2 focus:ring-brand/25';

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="profile-modal-title"
      className="fixed inset-0 z-[80] flex items-center justify-center overflow-y-auto bg-slate-950/60 p-4 backdrop-blur-sm modal-backdrop-enter"
    >
      <div className="my-auto max-h-[90dvh] w-full max-w-md overflow-y-auto rounded-3xl border border-line bg-surface p-6 shadow-modal sm:p-7 modal-panel-enter">
        {/* Cabeçalho */}
        <div className="mb-5 flex items-start justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border border-brand-border/60 bg-brand-subtle text-brand-text">
              <i className="ph-fill ph-user-circle text-xl" aria-hidden="true" />
            </div>
            <div>
              <h2
                id="profile-modal-title"
                className="font-display text-lg font-extrabold tracking-tight text-content-strong"
              >
                Meu perfil
              </h2>
              <p className="text-xs text-content-secondary">
                Gerencie sua foto e dados de contato na clínica.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            disabled={saving}
            aria-label="Fechar perfil"
            className="flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-xl border border-line bg-surface-muted text-content-muted transition-colors hover:bg-surface-raised hover:text-content-primary disabled:opacity-50"
          >
            <i className="ph ph-x text-base" aria-hidden="true" />
          </button>
        </div>

        <p className="mb-4 rounded-2xl border border-brand-border bg-brand-subtle p-3 text-xs font-medium text-brand-text">
          Suas alterações são salvas diretamente no perfil do usuário no servidor.
        </p>

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* FOTO DE PERFIL */}
          <div className="flex flex-col items-center py-2">
            <label
              htmlFor="profile-photo"
              className="group relative cursor-pointer"
              aria-label="Clique para alterar sua foto de perfil"
            >
              <div className="flex h-24 w-24 items-center justify-center overflow-hidden rounded-full border-4 border-brand-subtle bg-surface-raised ring-1 ring-line">
                {fotoLoading ? (
                  <i className="ph ph-spinner-gap animate-spin text-3xl text-content-muted" aria-hidden="true" />
                ) : fotoPerfil ? (
                  <img
                    src={fotoPerfil}
                    alt="Foto de perfil"
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <i className="ph ph-user text-4xl text-content-muted" aria-hidden="true" />
                )}
              </div>

              <div className="absolute bottom-0 right-0 flex h-8 w-8 items-center justify-center rounded-full border-2 border-surface bg-brand-primary text-white shadow-brand transition-colors group-hover:bg-brand-hover">
                <i className="ph ph-camera text-sm" aria-hidden="true" />
              </div>
            </label>

            <input
              ref={fileInputRef}
              id="profile-photo"
              type="file"
              accept="image/*"
              onChange={handleFotoChange}
              className="hidden"
            />

            <p className="mt-2.5 text-xs font-semibold text-content-primary">Foto de perfil</p>
            <p className="text-[11px] text-content-muted">Clique na foto para alterar (máx. 2 MB)</p>

            {/* Botão remover foto */}
            {fotoPerfil && !fotoLoading && (
              <button
                type="button"
                onClick={() => {
                  setFotoPerfil(null);
                  if (fileInputRef.current) fileInputRef.current.value = '';
                }}
                className="mt-1 cursor-pointer text-[11px] font-medium text-rose-500 underline transition-colors hover:text-rose-700"
              >
                Remover foto
              </button>
            )}

            {/* Erro de foto */}
            {fotoError && (
              <p
                role="alert"
                className="mt-2 rounded-xl border border-rose-200 bg-rose-50 px-3 py-1.5 text-center text-xs text-rose-600"
              >
                {fotoError}
              </p>
            )}
          </div>

          {/* Nome */}
          <div>
            <label htmlFor="profile-name" className="text-xs font-semibold text-content-secondary">
              Nome
            </label>
            <input
              id="profile-name"
              type="text"
              required
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              className={fieldClass}
            />
          </div>

          {/* E-mail */}
          <div>
            <label htmlFor="profile-email" className="text-xs font-semibold text-content-secondary">
              E-mail
            </label>
            <input
              id="profile-email"
              type="email"
              required
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              className={fieldClass}
            />
          </div>

          {/* Telefone */}
          <div>
            <label htmlFor="profile-phone" className="text-xs font-semibold text-content-secondary">
              Telefone
            </label>
            <input
              id="profile-phone"
              type="tel"
              maxLength={15}
              value={form.phone}
              onChange={(e) => setForm({ ...form, phone: formatPhoneBR(e.target.value) })}
              placeholder="(11) 98765-4321"
              className={`${fieldClass} tabular-nums`}
            />
          </div>

          {/* Cargo (somente leitura) */}
          <div>
            <label htmlFor="profile-role" className="text-xs font-semibold text-content-secondary">
              Cargo
            </label>
            <input
              id="profile-role"
              type="text"
              readOnly
              value={form.role}
              className="mt-1 w-full cursor-not-allowed rounded-xl border border-line bg-surface-raised px-3.5 py-2.5 text-sm text-content-muted"
            />
          </div>

          {/* Ações */}
          <div className="flex justify-end gap-2.5 border-t border-line pt-4">
            <button
              type="button"
              onClick={onClose}
              disabled={saving}
              className="cursor-pointer rounded-xl border border-line bg-surface px-4 py-2.5 text-xs font-bold text-content-secondary transition-colors hover:bg-surface-raised disabled:opacity-50"
            >
              Cancelar
            </button>

            <button
              type="submit"
              disabled={saving || fotoLoading}
              className="vc-tactile flex cursor-pointer items-center gap-1.5 rounded-xl bg-brand-primary px-5 py-2.5 text-xs font-bold text-white shadow-brand transition-colors hover:bg-brand-hover disabled:opacity-60"
            >
              {saving && <i className="ph ph-spinner-gap animate-spin text-sm" aria-hidden="true" />}
              {saving ? 'Salvando...' : 'Salvar perfil'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
