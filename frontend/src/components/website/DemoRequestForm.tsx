'use client';

import { FormEvent, useState } from 'react';
import Link from 'next/link';
import { CheckCircle, CircleNotch, PaperPlaneTilt, WarningCircle } from '@phosphor-icons/react';
import { API_URL } from '../../config/constants';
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
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const errorId = 'demo-form-error';

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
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

    setSubmitting(true);
    try {
      const response = await fetch(`${API_URL}/public/leads`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: form.name.trim(),
          clinicName: form.clinicName.trim(),
          email: form.email.trim(),
          phone: form.phone.trim() || undefined,
          teamSize: form.teamSize,
          message: form.message.trim() || undefined,
        }),
      });

      const payload = await response.json().catch(() => ({}));
      if (!response.ok) {
        const detailMessage = Array.isArray(payload?.details) && payload.details.length > 0
          ? payload.details.join(' ')
          : payload?.error || 'Não foi possível enviar sua solicitação. Tente novamente.';
        setError(detailMessage);
        return;
      }

      setSubmitted(true);
    } catch {
      setError('Não foi possível conectar ao servidor no momento. Tente novamente em instantes.');
    } finally {
      setSubmitting(false);
    }
  };

  if (submitted) {
    return (
      <div
        role="status"
        className="rounded-2xl border border-brand-border bg-brand-subtle p-6 sm:p-8"
      >
        <div className="flex items-start gap-3">
          <CheckCircle size={26} weight="duotone" className="mt-0.5 shrink-0 text-brand-text" aria-hidden="true" />
          <div>
            <h3 className="font-display text-lg font-bold text-content-strong">
              Solicitação enviada com sucesso
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-content-secondary">
              Obrigado, <strong>{form.name}</strong>! Recebemos os dados da clínica{' '}
              <strong>{form.clinicName}</strong> e retornaremos pelo e-mail ou WhatsApp informado.
            </p>
            <div className="mt-5 flex flex-wrap gap-3">
              <button
                type="button"
                onClick={() => {
                  setSubmitted(false);
                  setForm(INITIAL_STATE);
                }}
                className="rounded-xl border border-line bg-surface px-4 py-2 text-sm font-semibold text-content-primary hover:bg-surface-raised focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2"
              >
                Enviar outra solicitação
              </button>
              <Link
                href="/login"
                className="rounded-xl bg-brand-primary px-4 py-2 text-sm font-semibold text-white hover:bg-brand-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2"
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
      aria-describedby={error ? errorId : undefined}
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
            disabled={submitting}
            autoComplete="name"
            aria-invalid={Boolean(error && !form.name.trim())}
            placeholder="Ex.: Dra. Ana Beatriz"
            value={form.name}
            onChange={(e) => setForm((prev) => ({ ...prev, name: e.target.value }))}
            className="w-full rounded-xl border border-line bg-surface-muted px-3.5 py-2.5 text-sm text-content-primary placeholder:text-content-muted focus:border-brand focus:bg-surface focus:outline-none focus:ring-2 focus:ring-brand/25 disabled:opacity-60"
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
            disabled={submitting}
            autoComplete="organization"
            aria-invalid={Boolean(error && !form.clinicName.trim())}
            placeholder="Ex.: Clínica Pet Vida"
            value={form.clinicName}
            onChange={(e) => setForm((prev) => ({ ...prev, clinicName: e.target.value }))}
            className="w-full rounded-xl border border-line bg-surface-muted px-3.5 py-2.5 text-sm text-content-primary placeholder:text-content-muted focus:border-brand focus:bg-surface focus:outline-none focus:ring-2 focus:ring-brand/25 disabled:opacity-60"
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
            disabled={submitting}
            autoComplete="email"
            aria-invalid={Boolean(error && (!form.email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())))}
            placeholder="contato@suaclinica.com.br"
            value={form.email}
            onChange={(e) => setForm((prev) => ({ ...prev, email: e.target.value }))}
            className="w-full rounded-xl border border-line bg-surface-muted px-3.5 py-2.5 text-sm text-content-primary placeholder:text-content-muted focus:border-brand focus:bg-surface focus:outline-none focus:ring-2 focus:ring-brand/25 disabled:opacity-60"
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
            disabled={submitting}
            autoComplete="tel"
            aria-invalid={Boolean(error && form.phone.trim() && !isValidPhoneBR(form.phone))}
            placeholder="(11) 98765-4321"
            value={form.phone}
            onChange={(e) => setForm((prev) => ({ ...prev, phone: formatPhoneBR(e.target.value) }))}
            className="w-full rounded-xl border border-line bg-surface-muted px-3.5 py-2.5 text-sm text-content-primary placeholder:text-content-muted focus:border-brand focus:bg-surface focus:outline-none focus:ring-2 focus:ring-brand/25 disabled:opacity-60"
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
          disabled={submitting}
          value={form.teamSize}
          onChange={(e) => setForm((prev) => ({ ...prev, teamSize: e.target.value }))}
          className="w-full rounded-xl border border-line bg-surface-muted px-3.5 py-2.5 text-sm text-content-primary focus:border-brand focus:bg-surface focus:outline-none focus:ring-2 focus:ring-brand/25 disabled:opacity-60"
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
          disabled={submitting}
          placeholder="Conte brevemente sobre a rotina da sua clínica (agenda, equipe, relatórios...)"
          value={form.message}
          onChange={(e) => setForm((prev) => ({ ...prev, message: e.target.value }))}
          className="w-full resize-none rounded-xl border border-line bg-surface-muted px-3.5 py-2.5 text-sm text-content-primary placeholder:text-content-muted focus:border-brand focus:bg-surface focus:outline-none focus:ring-2 focus:ring-brand/25 disabled:opacity-60"
        />
      </div>

      {error && (
        <div
          id={errorId}
          role="alert"
          className="mt-4 flex items-center gap-2 rounded-xl border border-rose-200 bg-feedback-danger-bg px-3.5 py-2.5 text-xs font-medium text-feedback-danger"
        >
          <WarningCircle size={16} weight="bold" className="shrink-0" aria-hidden="true" />
          {error}
        </div>
      )}

      <button
        type="submit"
        disabled={submitting}
        className="mt-5 inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-brand-primary px-5 text-sm font-semibold text-white shadow-brand transition-colors hover:bg-brand-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2 disabled:opacity-60"
      >
        {submitting ? (
          <>
            <CircleNotch size={16} weight="bold" className="animate-spin" aria-hidden="true" />
            Enviando solicitação...
          </>
        ) : (
          <>
            Solicitar demonstração gratuita
            <PaperPlaneTilt size={16} weight="bold" aria-hidden="true" />
          </>
        )}
      </button>

      <p className="mt-3 text-center text-xs text-content-muted">
        Seus dados serão utilizados apenas para contato sobre a plataforma VetCare. Consulte nossa{' '}
        <Link href="/privacidade" className="font-semibold text-brand-text underline underline-offset-2 hover:text-brand-hover">
          Política de Privacidade
        </Link>
        .
      </p>
    </form>
  );
}
