'use client';

import { FormEvent, useState } from 'react';
import Link from 'next/link';
import { CheckCircle, PaperPlaneTilt, WarningCircle } from '@phosphor-icons/react';
import { formatPhoneBR, isValidPhoneBR } from '../../utils/masks';

interface DemoFormState {
  name: string;
  clinicName: string;
  email: string;
  phone: string;
  teamSize: string;
  message: string;
}

const INITIAL_STATE: DemoFormState = {
  name: '',
  clinicName: '',
  email: '',
  phone: '',
  teamSize: '1-5',
  message: '',
};

export function DemoRequestForm() {
  const [form, setForm] = useState<DemoFormState>(INITIAL_STATE);
  const [error, setError] = useState('');
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError('');

    if (!form.name.trim() || !form.clinicName.trim() || !form.email.trim()) {
      setError('Preencha nome, clínica e e-mail profissional para continuar.');
      return;
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) {
      setError('Informe um endereço de e-mail válido.');
      return;
    }

    if (form.phone.trim() && !isValidPhoneBR(form.phone)) {
      setError('Informe um telefone/WhatsApp válido com DDD.');
      return;
    }

    // Ponto de integração futura com backend/CRM (ex: POST /api/public/leads).
    // Mantemos o envio transparente até que o endpoint de captação seja configurado.
    setSubmitted(true);
  };

  if (submitted) {
    return (
      <div
        role="status"
        className="rounded-2xl border border-brand-border bg-brand-subtle p-6 sm:p-8"
      >
        <div className="flex items-start gap-3">
          <CheckCircle size={26} weight="duotone" className="mt-0.5 shrink-0 text-brand-text" />
          <div>
            <h3 className="font-display text-lg font-bold text-content-strong">
              Solicitação registrada localmente
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-content-secondary">
              Obrigado, <strong>{form.name}</strong>! Os dados da clínica{' '}
              <strong>{form.clinicName}</strong> foram validados com sucesso.
            </p>
            <p className="mt-2 text-xs leading-relaxed text-content-muted">
              Nota técnica: o envio automático para CRM/e-mail ainda depende da configuração do
              endpoint de captação no backend. Você já pode testar a plataforma criando uma conta
              em <strong className="text-content-primary">/login</strong>.
            </p>
            <div className="mt-5 flex flex-wrap gap-3">
              <button
                type="button"
                onClick={() => {
                  setSubmitted(false);
                  setForm(INITIAL_STATE);
                }}
                className="rounded-xl border border-line bg-surface px-4 py-2 text-sm font-semibold text-content-primary hover:bg-surface-raised"
              >
                Enviar outra solicitação
              </button>
              <Link
                href="/login"
                className="rounded-xl bg-brand-primary px-4 py-2 text-sm font-semibold text-white hover:bg-brand-hover"
              >
                Acessar a plataforma
              </Link>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <form
      onSubmit={handleSubmit}
      noValidate
      className="rounded-2xl border border-line bg-surface p-6 shadow-card-hover sm:p-8"
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="demo-name" className="mb-1.5 block text-xs font-semibold text-content-primary">
            Seu nome *
          </label>
          <input
            id="demo-name"
            name="name"
            type="text"
            required
            autoComplete="name"
            placeholder="Ex.: Dra. Ana Beatriz"
            value={form.name}
            onChange={(e) => setForm((prev) => ({ ...prev, name: e.target.value }))}
            className="w-full rounded-xl border border-line bg-surface-muted px-3.5 py-2.5 text-sm text-content-primary placeholder:text-content-muted focus:border-brand focus:bg-surface focus:outline-none focus:ring-2 focus:ring-brand/25"
          />
        </div>

        <div>
          <label htmlFor="demo-clinic" className="mb-1.5 block text-xs font-semibold text-content-primary">
            Nome da clínica *
          </label>
          <input
            id="demo-clinic"
            name="clinicName"
            type="text"
            required
            autoComplete="organization"
            placeholder="Ex.: Clínica Pet Vida"
            value={form.clinicName}
            onChange={(e) => setForm((prev) => ({ ...prev, clinicName: e.target.value }))}
            className="w-full rounded-xl border border-line bg-surface-muted px-3.5 py-2.5 text-sm text-content-primary placeholder:text-content-muted focus:border-brand focus:bg-surface focus:outline-none focus:ring-2 focus:ring-brand/25"
          />
        </div>

        <div>
          <label htmlFor="demo-email" className="mb-1.5 block text-xs font-semibold text-content-primary">
            E-mail profissional *
          </label>
          <input
            id="demo-email"
            name="email"
            type="email"
            required
            autoComplete="email"
            placeholder="contato@suaclinica.com.br"
            value={form.email}
            onChange={(e) => setForm((prev) => ({ ...prev, email: e.target.value }))}
            className="w-full rounded-xl border border-line bg-surface-muted px-3.5 py-2.5 text-sm text-content-primary placeholder:text-content-muted focus:border-brand focus:bg-surface focus:outline-none focus:ring-2 focus:ring-brand/25"
          />
        </div>

        <div>
          <label htmlFor="demo-phone" className="mb-1.5 block text-xs font-semibold text-content-primary">
            WhatsApp / Telefone
          </label>
          <input
            id="demo-phone"
            name="phone"
            type="tel"
            autoComplete="tel"
            placeholder="(11) 98765-4321"
            value={form.phone}
            onChange={(e) => setForm((prev) => ({ ...prev, phone: formatPhoneBR(e.target.value) }))}
            className="w-full rounded-xl border border-line bg-surface-muted px-3.5 py-2.5 text-sm text-content-primary placeholder:text-content-muted focus:border-brand focus:bg-surface focus:outline-none focus:ring-2 focus:ring-brand/25"
          />
        </div>
      </div>

      <div className="mt-4">
        <label htmlFor="demo-team" className="mb-1.5 block text-xs font-semibold text-content-primary">
          Tamanho da equipe
        </label>
        <select
          id="demo-team"
          name="teamSize"
          value={form.teamSize}
          onChange={(e) => setForm((prev) => ({ ...prev, teamSize: e.target.value }))}
          className="w-full rounded-xl border border-line bg-surface-muted px-3.5 py-2.5 text-sm text-content-primary focus:border-brand focus:bg-surface focus:outline-none focus:ring-2 focus:ring-brand/25"
        >
          <option value="1-5">1 a 5 profissionais</option>
          <option value="6-15">6 a 15 profissionais</option>
          <option value="16+">Mais de 15 profissionais</option>
        </select>
      </div>

      <div className="mt-4">
        <label htmlFor="demo-message" className="mb-1.5 block text-xs font-semibold text-content-primary">
          O que você gostaria de organizar primeiro?
        </label>
        <textarea
          id="demo-message"
          name="message"
          rows={3}
          placeholder="Conte brevemente sobre a rotina da sua clínica (agenda, equipe, relatórios...)"
          value={form.message}
          onChange={(e) => setForm((prev) => ({ ...prev, message: e.target.value }))}
          className="w-full resize-none rounded-xl border border-line bg-surface-muted px-3.5 py-2.5 text-sm text-content-primary placeholder:text-content-muted focus:border-brand focus:bg-surface focus:outline-none focus:ring-2 focus:ring-brand/25"
        />
      </div>

      {error && (
        <div
          role="alert"
          className="mt-4 flex items-center gap-2 rounded-xl border border-rose-200 bg-feedback-danger-bg px-3.5 py-2.5 text-xs font-medium text-feedback-danger"
        >
          <WarningCircle size={16} weight="bold" className="shrink-0" />
          {error}
        </div>
      )}

      <button
        type="submit"
        className="mt-5 inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-brand-primary px-5 text-sm font-semibold text-white shadow-brand transition-colors hover:bg-brand-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2"
      >
        Solicitar demonstração gratuita
        <PaperPlaneTilt size={16} weight="bold" aria-hidden="true" />
      </button>

      <p className="mt-3 text-center text-[11px] text-content-muted">
        Seus dados serão utilizados apenas para contato sobre a plataforma VetCare.
      </p>
    </form>
  );
}
