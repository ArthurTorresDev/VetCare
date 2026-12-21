import {
  CalendarCheck,
  ChartLineUp,
  ClockCounterClockwise,
  SquaresFour,
  Stethoscope,
  UserList,
  Users,
} from '@phosphor-icons/react/dist/ssr';

const DEMO_APPOINTMENTS = [
  {
    time: '08:30',
    pet: 'Thor (Golden Retriever)',
    tutor: 'Mariana Souza',
    service: 'Consulta Clínica',
    vet: 'Dra. Camila Andrade',
    status: 'Confirmado',
    badgeClass: 'bg-feedback-success-bg text-feedback-success border-brand-border',
  },
  {
    time: '09:15',
    pet: 'Luna (SRD Felino)',
    tutor: 'Rafael Lima',
    service: 'Vacinação V4',
    vet: 'Dr. Lucas Pereira',
    status: 'Em Atendimento',
    badgeClass: 'bg-feedback-warning-bg text-feedback-warning border-amber-200',
  },
  {
    time: '10:00',
    pet: 'Max (Bulldog Francês)',
    tutor: 'Beatriz Oliveira',
    service: 'Retorno',
    vet: 'Dra. Camila Andrade',
    status: 'Agendado',
    badgeClass: 'bg-feedback-info-bg text-feedback-info border-blue-200',
  },
] as const;

/**
 * Representação ilustrativa fiel à arquitetura real do painel VetCare
 * (sidebar compacta de 60px, header de 56px, alternância Cards/Grade e KPIs).
 */
export function ProductMockup() {
  return (
    <figure className="relative">
      <div
        className="overflow-hidden rounded-2xl border border-line bg-surface shadow-modal"
        aria-label="Prévia ilustrativa do painel operacional VetCare"
      >
        {/* Barra superior de navegador */}
        <div className="flex items-center justify-between border-b border-line bg-surface-raised px-4 py-2.5">
          <div className="flex items-center gap-1.5" aria-hidden="true">
            <span className="h-2.5 w-2.5 rounded-full bg-rose-400/80" />
            <span className="h-2.5 w-2.5 rounded-full bg-amber-400/80" />
            <span className="h-2.5 w-2.5 rounded-full bg-emerald-400/80" />
          </div>
          <span className="rounded-md border border-line bg-surface px-3 py-0.5 text-[11px] font-medium text-content-muted">
            vetcare.app/app · Agenda
          </span>
          <span className="text-[11px] font-semibold text-brand-text">Online</span>
        </div>

        <div className="flex min-h-[340px]">
          {/* Sidebar compacta espelhando a aplicação real */}
          <div
            className="hidden w-[56px] shrink-0 flex-col items-center gap-3 border-r border-slate-800 bg-slate-950 py-4 text-slate-400 sm:flex"
            aria-hidden="true"
          >
            <div className="mb-2 flex h-8 w-8 items-center justify-center rounded-xl bg-brand-primary text-xs font-extrabold text-white">
              V+
            </div>
            <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-emerald-500/20 text-emerald-400 ring-1 ring-emerald-500/30">
              <SquaresFour size={18} weight="duotone" />
            </span>
            <span className="flex h-9 w-9 items-center justify-center rounded-lg">
              <Users size={18} />
            </span>
            <span className="flex h-9 w-9 items-center justify-center rounded-lg">
              <Stethoscope size={18} />
            </span>
            <span className="flex h-9 w-9 items-center justify-center rounded-lg">
              <UserList size={18} />
            </span>
            <span className="flex h-9 w-9 items-center justify-center rounded-lg">
              <CalendarCheck size={18} />
            </span>
            <span className="flex h-9 w-9 items-center justify-center rounded-lg">
              <ChartLineUp size={18} />
            </span>
            <span className="mt-auto flex h-9 w-9 items-center justify-center rounded-lg">
              <ClockCounterClockwise size={18} />
            </span>
          </div>

          {/* Área principal do painel */}
          <div className="flex min-w-0 flex-1 flex-col bg-surface-canvas">
            {/* Header operacional */}
            <div className="flex h-12 items-center justify-between border-b border-line bg-surface px-4">
              <div className="flex items-center gap-2">
                <span className="rounded-lg border border-line bg-surface-muted px-2.5 py-1 text-[11px] font-semibold text-content-secondary">
                  Hoje
                </span>
                <div className="hidden rounded-lg border border-line bg-surface-raised p-0.5 text-[11px] font-semibold sm:flex">
                  <span className="rounded-md bg-surface px-2 py-0.5 text-brand-text shadow-xs">
                    Cards
                  </span>
                  <span className="px-2 py-0.5 text-content-muted">Grade</span>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <span className="hidden rounded-full border border-brand-border bg-brand-subtle px-2.5 py-0.5 text-[10px] font-semibold text-brand-text sm:inline-block">
                  Clínica Modelo
                </span>
                <span className="flex h-7 w-7 items-center justify-center rounded-full border border-brand bg-brand-subtle text-[10px] font-bold text-brand-text">
                  CM
                </span>
              </div>
            </div>

            {/* Conteúdo interno */}
            <div className="flex flex-1 flex-col gap-3 p-4">
              {/* KPIs */}
              <div className="grid grid-cols-3 gap-2.5">
                <div className="rounded-xl border border-line bg-surface p-3 shadow-card">
                  <p className="text-[10px] font-semibold uppercase tracking-wide text-content-muted">
                    Hoje
                  </p>
                  <p className="mt-1 font-display text-lg font-bold text-content-strong">14</p>
                </div>
                <div className="rounded-xl border border-line bg-surface p-3 shadow-card">
                  <p className="text-[10px] font-semibold uppercase tracking-wide text-content-muted">
                    Confirmados
                  </p>
                  <p className="mt-1 font-display text-lg font-bold text-brand-text">11</p>
                </div>
                <div className="rounded-xl border border-line bg-surface p-3 shadow-card">
                  <p className="text-[10px] font-semibold uppercase tracking-wide text-content-muted">
                    Concluídos
                  </p>
                  <p className="mt-1 font-display text-lg font-bold text-content-strong">6</p>
                </div>
              </div>

              {/* Lista de atendimentos */}
              <div className="flex flex-col gap-2">
                {DEMO_APPOINTMENTS.map((item) => (
                  <div
                    key={item.time}
                    className="flex flex-col gap-2 rounded-xl border border-line bg-surface p-3 shadow-card sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="flex items-start gap-3 min-w-0">
                      <span className="shrink-0 rounded-lg bg-surface-raised px-2 py-1 text-[11px] font-bold text-content-strong tabular-nums">
                        {item.time}
                      </span>
                      <div className="min-w-0">
                        <p className="truncate text-xs font-semibold text-content-strong">
                          {item.pet}
                        </p>
                        <p className="truncate text-[11px] text-content-muted">
                          {item.tutor} · {item.service} · {item.vet}
                        </p>
                      </div>
                    </div>
                    <span
                      className={`inline-flex shrink-0 self-start rounded-full border px-2.5 py-0.5 text-[10px] font-semibold sm:self-center ${item.badgeClass}`}
                    >
                      {item.status}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
      <figcaption className="mt-3 text-center text-xs text-content-muted">
        Representação ilustrativa baseada na estrutura real do painel VetCare.
      </figcaption>
    </figure>
  );
}
