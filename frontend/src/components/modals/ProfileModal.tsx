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

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="profile-modal-title"
      className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4 z-50"
    >
      <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-100">

        {/* Cabeçalho */}
        <div className="flex justify-between items-center mb-4">
          <h2 id="profile-modal-title" className="text-lg font-bold text-slate-800">
            Meu perfil
          </h2>

          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar perfil"
            className="w-8 h-8 rounded-full bg-slate-100 text-slate-500 hover:bg-slate-200 flex items-center justify-center cursor-pointer transition-colors"
          >
            <i className="ph ph-x text-base" />
          </button>
        </div>

        <p className="text-xs text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-lg p-3 mb-4">
          Suas alterações são salvas diretamente no perfil do usuário no servidor.
        </p>

        <form onSubmit={handleSubmit} className="space-y-3">

          {/* FOTO DE PERFIL */}
          <div className="flex flex-col items-center py-3">
            <label
              htmlFor="profile-photo"
              className="relative cursor-pointer group"
              aria-label="Clique para alterar sua foto de perfil"
            >
              <div className="w-24 h-24 rounded-full overflow-hidden border-4 border-emerald-100 bg-slate-100 flex items-center justify-center">
                {fotoLoading ? (
                  <i className="ph ph-spinner-gap text-3xl text-slate-400 animate-spin" />
                ) : fotoPerfil ? (
                  <img
                    src={fotoPerfil}
                    alt="Foto de perfil"
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <i className="ph ph-user text-4xl text-slate-400" />
                )}
              </div>

              <div className="absolute bottom-0 right-0 w-8 h-8 bg-emerald-500 rounded-full flex items-center justify-center text-white border-2 border-white group-hover:bg-emerald-600 transition-colors">
                <i className="ph ph-camera text-sm" />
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

            <p className="text-xs font-semibold text-slate-700 mt-2">Foto de perfil</p>
            <p className="text-[10px] text-slate-400">Clique na foto para alterar (máx. 2 MB)</p>

            {/* Botão remover foto */}
            {fotoPerfil && !fotoLoading && (
              <button
                type="button"
                onClick={() => {
                  setFotoPerfil(null);
                  if (fileInputRef.current) fileInputRef.current.value = '';
                }}
                className="mt-1 text-[10px] text-red-500 hover:text-red-700 underline cursor-pointer transition-colors"
              >
                Remover foto
              </button>
            )}

            {/* Erro de foto */}
            {fotoError && (
              <p className="text-xs text-red-600 bg-red-50 border border-red-200 rounded-lg px-3 py-1 mt-2 text-center">
                {fotoError}
              </p>
            )}
          </div>

          {/* Nome */}
          <div>
            <label htmlFor="profile-name" className="text-xs font-semibold text-slate-700">
              Nome
            </label>
            <input
              id="profile-name"
              type="text"
              required
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              className="w-full bg-slate-50 border border-slate-200 rounded-lg p-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500 mt-1"
            />
          </div>

          {/* E-mail */}
          <div>
            <label htmlFor="profile-email" className="text-xs font-semibold text-slate-700">
              E-mail
            </label>
            <input
              id="profile-email"
              type="email"
              required
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              className="w-full bg-slate-50 border border-slate-200 rounded-lg p-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500 mt-1"
            />
          </div>

          {/* Telefone */}
          <div>
            <label htmlFor="profile-phone" className="text-xs font-semibold text-slate-700">
              Telefone
            </label>
            <input
              id="profile-phone"
              type="tel"
              maxLength={15}
              value={form.phone}
              onChange={(e) => setForm({ ...form, phone: formatPhoneBR(e.target.value) })}
              placeholder="(11) 98765-4321"
              className="w-full bg-slate-50 border border-slate-200 rounded-lg p-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500 mt-1"
            />
          </div>

          {/* Cargo (somente leitura) */}
          <div>
            <label htmlFor="profile-role" className="text-xs font-semibold text-slate-700">
              Cargo
            </label>
            <input
              id="profile-role"
              type="text"
              readOnly
              value={form.role}
              className="w-full bg-slate-100 border border-slate-200 rounded-lg p-2.5 text-sm text-slate-500 mt-1 cursor-not-allowed"
            />
          </div>

          {/* Ações */}
          <div className="flex justify-end gap-2 pt-3">
            <button
              type="button"
              onClick={onClose}
              disabled={saving}
              className="px-4 py-2 border border-slate-200 rounded-lg text-slate-600 text-xs font-medium cursor-pointer hover:bg-slate-50 disabled:opacity-50"
            >
              Cancelar
            </button>

            <button
              type="submit"
              disabled={saving || fotoLoading}
              className="bg-emerald-500 hover:bg-emerald-600 disabled:bg-emerald-300 text-white font-medium text-xs px-5 py-2 rounded-lg cursor-pointer transition-colors flex items-center gap-1.5"
            >
              {saving && <i className="ph ph-spinner-gap animate-spin text-sm" />}
              {saving ? 'Salvando...' : 'Salvar perfil'}
            </button>
          </div>

        </form>
      </div>
    </div>
  );
};
