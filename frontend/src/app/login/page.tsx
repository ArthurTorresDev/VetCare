'use client';

import { FormEvent, useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  ArrowLeft,
  ArrowRight,
  CalendarCheck,
  Check,
  EnvelopeSimple,
  Eye,
  EyeSlash,
  Lock,
  Phone,
  ShieldCheck,
  Stethoscope,
  User,
  UsersThree,
} from '@phosphor-icons/react';
import { useAuth } from '../../context/index';
import { registerUser, resendEmailVerification, verifyEmail } from '../../services/auth.service';
import { VetCareLogo } from '../../components/ui/VetCareLogo';
import { formatPhoneBR, isValidPhoneBR } from '../../utils/masks';

const HIGHLIGHTS = [
  {
    icon: CalendarCheck,
    title: 'Agenda em Cards ou Grade semanal',
    description: 'Visualize horários por dia, semana ou mês sem choques.',
  },
  {
    icon: UsersThree,
    title: 'Tutores, Pets e Equipe (CRMV)',
    description: 'Histórico completo e cadastros organizados em um só lugar.',
  },
  {
    icon: Stethoscope,
    title: 'Catálogo de Serviços e Relatórios',
    description: 'Procedimentos, auditoria e exportação sob demanda.',
  },
] as const;

const INPUT_CLASS =
  'w-full rounded-xl border border-line bg-surface-muted py-3 pl-10 pr-4 text-sm text-content-primary shadow-xs transition-all placeholder:text-content-muted hover:border-line-strong focus:border-brand focus:bg-surface focus:outline-none focus:ring-4 focus:ring-brand/15';

export default function LoginPage() {
  const router = useRouter();
  const { login, setUser } = useAuth();
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [isRegisterMode, setIsRegisterMode] = useState(false);
  const [verificationMode, setVerificationMode] = useState(false);
  const [verificationCode, setVerificationCode] = useState('');
  const [notice, setNotice] = useState('');
  const [isError, setIsError] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Campos de formulário
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const params = new URLSearchParams(window.location.search);
    const mode = (params.get('mode') || params.get('tab') || '').toLowerCase();
    if (mode === 'cadastro' || mode === 'register' || mode === 'signup') {
      setIsRegisterMode(true);
    }
  }, []);

  const switchMode = (register: boolean) => {
    setVerificationMode(false);
    setVerificationCode('');
    setIsRegisterMode(register);
    setNotice('');
    setIsError(false);
    setConfirmPassword('');
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setNotice('');
    setIsError(false);

    if (isRegisterMode && !verificationMode) {
      if (password !== confirmPassword) {
        setIsError(true);
        setNotice('As senhas não coincidem. Verifique e tente novamente.');
        return;
      }
      if (phone.trim() && !isValidPhoneBR(phone)) {
        setIsError(true);
        setNotice('Informe um telefone válido com DDD (ex: (11) 98765-4321).');
        return;
      }
    }

    setIsSubmitting(true);

    try {
      if (verificationMode) {
        const result = await verifyEmail(email, verificationCode);
        setUser(result.user);
        router.replace('/app');
        return;
      }
      if (isRegisterMode) {
        const result = await registerUser({
          name,
          email,
          password,
          confirmPassword,
          phone,
          role: 'CLIENT',
        });
        if (!('user' in result)) {
          setVerificationMode(true);
          setNotice(`Enviamos um código de confirmação para ${result.email}.`);
          return;
        }
        setUser(result.user);
        router.replace('/app');
        return;
      }

      await login(email, password);
      setNotice('Autenticado com sucesso! Entrando...');

      setTimeout(() => {
        router.replace('/app');
      }, 700);
    } catch (err: any) {
      if (err?.code === 'EMAIL_NOT_VERIFIED') {
        setVerificationMode(true);
        setIsError(false);
        setNotice('Seu e-mail ainda não foi confirmado. Informe o código recebido ou solicite um novo código.');
      } else {
        setIsError(true);
        setNotice(err.message || 'Falha ao processar solicitação.');
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleResendVerification = async () => {
    setIsSubmitting(true);
    setIsError(false);
    try {
      await resendEmailVerification(email);
      setNotice('Se a conta precisar de confirmação, um novo código será enviado.');
    } catch (err: any) {
      setIsError(true);
      setNotice(err.message || 'Não foi possível solicitar outro código.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <main className="relative z-10 flex min-h-screen w-full items-center justify-center overflow-hidden bg-surface-canvas p-4 font-sans text-content antialiased sm:p-6 lg:p-10">
      <div className="pointer-events-none fixed inset-0 z-0 overflow-hidden" aria-hidden="true">
        <div className="absolute -left-[12%] -top-[20%] h-[55vw] w-[55vw] rounded-full bg-brand-subtle/90 blur-3xl" />
        <div className="absolute -bottom-[20%] -right-[10%] h-[50vw] w-[50vw] rounded-full bg-brand-100/40 blur-3xl" />
      </div>

      <div className="relative z-10 flex w-full max-w-5xl flex-col overflow-hidden rounded-3xl border border-line bg-surface shadow-card-hover transition-all duration-300 lg:flex-row">
        <section className="relative flex w-full flex-col justify-between border-b border-line bg-surface p-7 sm:p-10 lg:w-1/2 lg:border-b-0 lg:border-r lg:p-12">
          <div>
            <div className="flex items-center justify-between gap-4 pb-8">
              <Link
                href="/"
                className="inline-flex items-center gap-1.5 rounded-lg text-xs font-semibold text-content-muted transition-colors hover:text-brand-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"
              >
                <ArrowLeft size={14} weight="bold" aria-hidden="true" />
                Voltar ao site
              </Link>
              <span className="inline-flex rounded-full bg-brand-subtle px-3 py-1 text-[11px] font-bold tracking-wide text-brand-text">
                Painel VetCare
              </span>
            </div>

            <VetCareLogo size="medium" subtitle="Gestão Veterinária" />
          </div>

          <div className="my-auto py-7">
            {!verificationMode && (
              <div
                className="mb-6 grid grid-cols-2 gap-1 rounded-xl border border-line bg-surface-raised p-1"
                role="tablist"
                aria-label="Modo de acesso"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={!isRegisterMode}
                  onClick={() => switchMode(false)}
                  className={`rounded-lg px-3 py-2 text-xs font-bold transition-all cursor-pointer ${
                    !isRegisterMode
                      ? 'bg-surface text-content-strong shadow-card'
                      : 'text-content-muted hover:text-content-primary'
                  }`}
                >
                  Entrar
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={isRegisterMode}
                  onClick={() => switchMode(true)}
                  className={`rounded-lg px-3 py-2 text-xs font-bold transition-all cursor-pointer ${
                    isRegisterMode
                      ? 'bg-surface text-content-strong shadow-card'
                      : 'text-content-muted hover:text-content-primary'
                  }`}
                >
                  Criar conta
                </button>
              </div>
            )}

            <header className="mb-6">
              <h1 className="font-display text-2xl font-extrabold tracking-tight text-content-strong sm:text-3xl">
                {verificationMode
                  ? 'Confirme seu e-mail'
                  : isRegisterMode
                    ? 'Criar sua conta grátis'
                    : 'Bem-vindo de volta'}
              </h1>
              <p className="mt-1.5 text-sm leading-relaxed text-content-secondary">
                {verificationMode
                  ? 'Digite o código de seis dígitos enviado para concluir seu cadastro.'
                  : isRegisterMode
                    ? 'Comece a organizar a agenda, tutores, pets e equipe da sua clínica.'
                    : 'Entre para acessar a agenda e a rotina operacional da clínica.'}
              </p>
            </header>

            <form onSubmit={handleSubmit} className="space-y-4">
              {isRegisterMode && !verificationMode && (
                <>
                  <div>
                    <label
                      htmlFor="register-name"
                      className="mb-1.5 block text-xs font-semibold text-content-secondary"
                    >
                      Nome completo <span className="text-rose-500">*</span>
                    </label>
                    <div className="relative">
                      <span
                        className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3.5 text-content-muted"
                        aria-hidden="true"
                      >
                        <User size={18} weight="duotone" />
                      </span>
                      <input
                        id="register-name"
                        name="name"
                        type="text"
                        required
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        placeholder="Ex: Dra. Camila Rocha"
                        className={INPUT_CLASS}
                      />
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="register-phone"
                      className="mb-1.5 block text-xs font-semibold text-content-secondary"
                    >
                      Telefone / WhatsApp
                    </label>
                    <div className="relative">
                      <span
                        className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3.5 text-content-muted"
                        aria-hidden="true"
                      >
                        <Phone size={18} weight="duotone" />
                      </span>
                      <input
                        id="register-phone"
                        name="phone"
                        type="tel"
                        maxLength={15}
                        value={phone}
                        onChange={(e) => setPhone(formatPhoneBR(e.target.value))}
                        placeholder="(11) 98765-4321"
                        className={INPUT_CLASS}
                      />
                    </div>
                  </div>
                </>
              )}

              <div>
                <label
                  htmlFor="login-email"
                  className="mb-1.5 block text-xs font-semibold text-content-secondary"
                >
                  E-mail profissional <span className="text-rose-500">*</span>
                </label>
                <div className="relative">
                  <span
                    className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3.5 text-content-muted"
                    aria-hidden="true"
                  >
                    <EnvelopeSimple size={18} weight="duotone" />
                  </span>
                  <input
                    id="login-email"
                    name="email"
                    type="email"
                    autoComplete="username"
                    required
                    value={email}
                    readOnly={verificationMode}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="contato@suaclinica.com.br"
                    className={INPUT_CLASS}
                  />
                </div>
              </div>

              {!verificationMode && (
                <div>
                  <div className="mb-1.5 flex items-center justify-between">
                    <label
                      htmlFor="login-password"
                      className="block text-xs font-semibold text-content-secondary"
                    >
                      Senha de acesso <span className="text-rose-500">*</span>
                    </label>
                    {!isRegisterMode && (
                      <Link
                        href="/login/recuperar"
                        className="text-xs font-semibold text-brand-text transition-colors hover:underline"
                      >
                        Esqueceu sua senha?
                      </Link>
                    )}
                  </div>
                  <div className="relative">
                    <span
                      className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3.5 text-content-muted"
                      aria-hidden="true"
                    >
                      <Lock size={18} weight="duotone" />
                    </span>
                    <input
                      id="login-password"
                      name="password"
                      type={showPassword ? 'text' : 'password'}
                      autoComplete={isRegisterMode ? 'new-password' : 'current-password'}
                      required
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="••••••••••••"
                      className={`${INPUT_CLASS} pr-11 tracking-wider`}
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((visible) => !visible)}
                      aria-label={showPassword ? 'Ocultar senha' : 'Mostrar senha'}
                      className="absolute inset-y-0 right-0 flex items-center pr-3.5 text-content-muted transition-colors hover:text-content-primary focus:outline-none cursor-pointer"
                    >
                      {showPassword ? <EyeSlash size={18} /> : <Eye size={18} />}
                    </button>
                  </div>
                </div>
              )}

              {isRegisterMode && !verificationMode && (
                <div>
                  <label
                    htmlFor="register-confirm-password"
                    className="mb-1.5 block text-xs font-semibold text-content-secondary"
                  >
                    Confirmar senha <span className="text-rose-500">*</span>
                  </label>
                  <div className="relative">
                    <span
                      className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3.5 text-content-muted"
                      aria-hidden="true"
                    >
                      <ShieldCheck size={18} weight="duotone" />
                    </span>
                    <input
                      id="register-confirm-password"
                      name="confirmPassword"
                      type={showConfirmPassword ? 'text' : 'password'}
                      autoComplete="new-password"
                      required
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      placeholder="Repita sua senha"
                      className={`w-full rounded-xl border bg-surface-muted py-3 pl-10 pr-11 text-sm tracking-wider text-content-primary shadow-xs transition-all placeholder:text-content-muted hover:border-line-strong focus:bg-surface focus:outline-none focus:ring-4 ${
                        confirmPassword && confirmPassword !== password
                          ? 'border-rose-400 focus:border-rose-500 focus:ring-rose-500/15'
                          : 'border-line focus:border-brand focus:ring-brand/15'
                      }`}
                    />
                    <button
                      type="button"
                      onClick={() => setShowConfirmPassword((visible) => !visible)}
                      aria-label={
                        showConfirmPassword ? 'Ocultar confirmação de senha' : 'Mostrar confirmação de senha'
                      }
                      className="absolute inset-y-0 right-0 flex items-center pr-3.5 text-content-muted transition-colors hover:text-content-primary focus:outline-none cursor-pointer"
                    >
                      {showConfirmPassword ? <EyeSlash size={18} /> : <Eye size={18} />}
                    </button>
                  </div>
                  {confirmPassword && confirmPassword !== password && (
                    <p className="mt-1 text-xs font-medium text-rose-600">
                      As senhas digitadas não coincidem.
                    </p>
                  )}
                </div>
              )}

              {verificationMode && (
                <div>
                  <label
                    htmlFor="verification-code"
                    className="mb-1.5 block text-xs font-semibold text-content-secondary"
                  >
                    Código de confirmação enviado ao e-mail
                  </label>
                  <input
                    id="verification-code"
                    inputMode="numeric"
                    autoComplete="one-time-code"
                    maxLength={6}
                    pattern="[0-9]{6}"
                    required
                    value={verificationCode}
                    onChange={(event) =>
                      setVerificationCode(event.target.value.replace(/\D/g, '').slice(0, 6))
                    }
                    className="w-full rounded-xl border border-line bg-surface-muted px-4 py-3 text-center font-display text-xl font-bold tracking-[0.5em] text-content-strong focus:border-brand focus:bg-surface focus:outline-none focus:ring-4 focus:ring-brand/15"
                    placeholder="000000"
                  />
                  <div className="mt-2 flex items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => void handleResendVerification()}
                      disabled={isSubmitting}
                      className="text-xs font-semibold text-brand-text hover:underline disabled:opacity-50 cursor-pointer"
                    >
                      Enviar outro código
                    </button>
                    <button
                      type="button"
                      onClick={() => switchMode(false)}
                      className="text-xs font-semibold text-content-muted hover:text-content-primary cursor-pointer"
                    >
                      Voltar para entrar
                    </button>
                  </div>
                </div>
              )}

              {notice && (
                <p
                  role="status"
                  aria-live="polite"
                  className={`rounded-xl border p-3 text-xs font-medium ${
                    isError
                      ? 'border-rose-200 bg-rose-50 text-rose-800'
                      : 'border-brand-border bg-brand-subtle text-brand-text'
                  }`}
                >
                  {notice}
                </p>
              )}

              <div className="pt-2">
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="vc-tactile flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-brand-primary px-5 py-3 text-sm font-bold text-white shadow-brand transition hover:-translate-y-0.5 hover:bg-brand-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2 disabled:opacity-50 cursor-pointer"
                >
                  <span>
                    {isSubmitting
                      ? 'Processando...'
                      : verificationMode
                        ? 'Confirmar e-mail'
                        : isRegisterMode
                          ? 'Criar conta grátis'
                          : 'Entrar no painel'}
                  </span>
                  <ArrowRight size={17} weight="bold" aria-hidden="true" />
                </button>
              </div>
            </form>
          </div>

          <footer className="flex flex-wrap items-center justify-between gap-2 border-t border-line pt-4 text-xs text-content-muted">
            <span>VetCare · Gestão Veterinária</span>
            <div className="flex items-center gap-3">
              <Link href="/privacidade" className="hover:text-brand-text">
                Privacidade
              </Link>
              <Link href="/termos" className="hover:text-brand-text">
                Termos
              </Link>
            </div>
          </footer>
        </section>

        <section className="relative hidden w-1/2 flex-col justify-between overflow-hidden bg-gradient-to-br from-brand-900 via-brand-800 to-brand-700 p-10 text-white lg:flex xl:p-12">
          <div className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full bg-brand-400/20 blur-3xl" aria-hidden="true" />
          <div className="pointer-events-none absolute -bottom-24 -left-16 h-64 w-64 rounded-full bg-brand-300/15 blur-3xl" aria-hidden="true" />

          <div className="relative z-10 flex items-center justify-between">
            <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3.5 py-1.5 text-xs font-bold tracking-wide text-brand-100 backdrop-blur-md">
              <ShieldCheck size={15} weight="duotone" aria-hidden="true" />
              Plataforma Integrada
            </span>
            <span className="rounded-full border border-white/15 bg-white/10 px-3 py-1 text-xs font-medium text-white/80">
              LGPD & Segurança
            </span>
          </div>

          <div className="relative z-10 my-auto max-w-md py-8">
            <h2 className="font-display text-3xl font-extrabold leading-tight tracking-tight text-white">
              Tudo em ordem para sua equipe cuidar melhor.
            </h2>
            <p className="mt-3 text-base leading-relaxed text-white/80">
              Menos tempo procurando informações e mais clareza para organizar a rotina da clínica.
            </p>
            <div className="mt-8 space-y-3">
              {HIGHLIGHTS.map((item) => {
                const Icon = item.icon;
                return (
                  <div
                    key={item.title}
                    className="flex items-start gap-3.5 rounded-2xl border border-white/12 bg-white/8 p-4 backdrop-blur-sm"
                  >
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-400/20 text-brand-200">
                      <Icon size={20} weight="duotone" aria-hidden="true" />
                    </span>
                    <div>
                      <p className="font-display text-sm font-bold text-white">{item.title}</p>
                      <p className="mt-0.5 text-xs leading-relaxed text-white/75">
                        {item.description}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="relative z-10 flex items-center justify-between border-t border-white/15 pt-4 text-xs text-white/75">
            <span className="inline-flex items-center gap-1.5">
              <Check size={14} weight="bold" className="text-brand-200" aria-hidden="true" />
              Pronto para desktop e mobile
            </span>
            <Link href="/funcionalidades" className="font-semibold text-white hover:underline">
              Ver funcionalidades
            </Link>
          </div>
        </section>
      </div>
    </main>
  );
}
