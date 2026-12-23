
import type { Metadata } from 'next';
import Link from 'next/link';

import {
  ArrowRight,
  BookOpen,
  CreditCard,
  LockKey,
  Question,
  SquaresFour,
} from '@phosphor-icons/react/dist/ssr';

import { SiteHeader } from '../../components/website/SiteHeader';

import { SiteFooter } from '../../components/website/SiteFooter';

import {
  Reveal,
  RippleAction,
} from '../../components/website/MotionPrimitives';

import {
  buildBreadcrumbSchema,
  buildOrganizationSchema,
  publicSiteUrl,
  serializeJsonLd,
} from '../../lib/seo';

// ============================================================
// SEO
// ============================================================

export const metadata: Metadata = {
  title: 'Dúvidas Frequentes sobre a VetCare | Plataforma e Planos',

  description:
    'Conheça a plataforma VetCare, entenda seus recursos, compare os planos e consulte respostas sobre agendamentos veterinários, gestão, pagamentos e segurança.',

  alternates: {
    canonical: publicSiteUrl('/duvidas'),
  },
};

// ============================================================
// CATEGORIAS E PERGUNTAS FREQUENTES
// ============================================================

const FAQ_CATEGORIES = [
  {
    id: 'geral',

    icon: SquaresFour,

    title: 'Sobre a plataforma',

    items: [
      {
        q: 'O que é a VetCare?',

        a:
          'A VetCare é uma plataforma SaaS de gestão desenvolvida para clínicas veterinárias. Ela reúne ferramentas para organizar agendamentos, responsáveis pelos animais, pacientes, serviços e equipe, ajudando a substituir controles dispersos por uma operação mais centralizada. O acesso é realizado pela internet, mediante uma conta da clínica.',
      },

      {
        q: 'Quais funcionalidades estão disponíveis?',

        a:
          'A plataforma oferece agenda em Cards e Grade semanal, cadastro de responsáveis e pets, catálogo de serviços clínicos, equipe de veterinários com registro CRMV, histórico de atendimentos realizados e cancelados, relatórios e exportações XML, Excel e CSV conforme o plano, trilha de auditoria de atividades, suporte via WhatsApp e gerenciamento de assinatura.',
      },

      {
        q: 'Como funciona a agenda veterinária?',

        a:
          'A VetCare disponibiliza duas formas de visualizar os agendamentos. A visualização em Cards facilita consultar os dados de cada atendimento e seu status. Já a Grade semanal permite observar a distribuição dos compromissos ao longo dos dias. Também existem filtros por hoje, semana e mês, facilitando o acompanhamento da rotina da recepção.',
      },

      {
        q: 'A VetCare permite que os tutores agendem consultas diretamente pela internet?',

        a:
          'Os recursos atualmente apresentados contemplam o gerenciamento dos agendamentos pelo painel da clínica. Não confunda isso com um portal público de autoagendamento pelo qual o tutor escolhe sozinho um horário. Para conhecer os recursos efetivamente disponíveis, consulte a apresentação da plataforma.',
      },

      {
        q: 'A VetCare substitui um prontuário médico-veterinário?',

        a:
          'Não se deve confundir gestão administrativa com prontuário clínico. Os recursos apresentados da VetCare permitem organizar cadastros, agendamentos e informações operacionais, mas não devem ser considerados substitutos de um prontuário médico-veterinário completo. A documentação clínica precisa observar as exigências do CFMV, incluindo a Resolução nº 1.321/2020 e suas atualizações.',
      },

      {
        q: 'Posso acessar a VetCare pelo celular ou tablet?',

        a:
          'Sim. A interface é responsiva e pode ser utilizada em computadores, tablets e smartphones com acesso à internet. Isso permite consultar a operação sem depender exclusivamente de um computador na recepção.',
      },

      {
        q: 'A plataforma possui modo escuro?',

        a:
          'Sim. A VetCare disponibiliza Light Mode e Dark Mode, permitindo escolher entre a interface clara e a escura conforme a preferência do usuário.',
      },

      {
        q: 'O que significa SaaS e por que isso é importante para uma clínica?',

        a:
          'SaaS significa Software as a Service, ou software como serviço. Em vez de comprar uma licença para instalar e administrar o sistema localmente, a clínica utiliza uma plataforma online por assinatura. Esse modelo facilita o acesso por diferentes dispositivos e centraliza a utilização em um ambiente disponibilizado pelo fornecedor.',
      },
    ],
  },

  {
    id: 'planos',

    icon: CreditCard,

    title: 'Planos, limites e pagamentos',

    items: [
      {
        q: 'Quais são os planos e quanto custam?',

        a:
          'Atualmente, a VetCare possui quatro opções: Free (R$ 0/mês), Básico (R$ 29,90/mês), Plus (R$ 59,90/mês) e Premium (R$ 129,90/mês). Cada plano possui limites e recursos próprios. Consulte a página de planos para comparar as condições antes de escolher.',
      },

      {
        q: 'O plano Free é realmente gratuito?',

        a:
          'Sim. O plano Free não possui mensalidade e não exige o cadastro de cartão para começar. Ele permite cadastrar até 30 responsáveis, 3 pets por responsável, 1 veterinário e realizar até 60 agendamentos por mês. É uma opção para conhecer a plataforma e organizar uma operação de menor porte.',
      },

      {
        q: 'O que acontece quando atinjo o limite do meu plano?',

        a:
          'Os limites são aplicados conforme as condições da assinatura. Quando a clínica atinge sua cota, novos cadastros que ultrapassariam o limite ficam impedidos até que a quantidade seja adequada ou o plano seja atualizado. Os registros existentes não são automaticamente excluídos por atingir o limite.',
      },

      {
        q: 'Posso mudar de plano posteriormente?',

        a:
          'Sim. A clínica pode escolher outro plano de acordo com suas necessidades. Se a operação crescer e os limites atuais deixarem de ser suficientes, é possível avaliar um upgrade. As condições e os limites de cada modalidade estão disponíveis na página de planos.',
      },

      {
        q: 'O que acontece com meus dados se eu fizer downgrade?',

        a:
          'A alteração do plano não provoca a exclusão automática dos registros existentes. Os dados permanecem disponíveis para consulta, enquanto novos cadastros que ultrapassem os limites da modalidade contratada ficam pausados até a adequação da utilização ou um novo upgrade.',
      },

      {
        q: 'Como são realizadas as cobranças?',

        a:
          'As assinaturas pagas são cobradas mensalmente em reais (BRL), com processamento pelo Mercado Pago. A gestão da assinatura e as informações de pagamento ficam disponíveis na área "Meu Plano" do painel. A aprovação e o processamento das transações também dependem das condições do meio de pagamento utilizado.',
      },

      {
        q: 'Todos os planos possuem os mesmos recursos?',

        a:
          'Não. Alguns recursos e limites variam conforme a assinatura. Relatórios, exportações de dados e condições de suporte devem ser conferidos na comparação dos planos. Assim, você pode escolher uma modalidade compatível com o tamanho e as necessidades da clínica.',
      },

      {
        q: 'Existe algum período de teste?',

        a:
          'A VetCare oferece o plano Free, que permite experimentar os recursos disponíveis dentro dos limites definidos para essa modalidade. Não é necessário contratar um plano pago para começar a utilizar a plataforma.',
      },
    ],
  },

  {
    id: 'seguranca',

    icon: LockKey,

    title: 'Segurança, privacidade e controle',

    items: [
      {
        q: 'Como o acesso à plataforma é protegido?',

        a:
          'A VetCare utiliza autenticação baseada em JWT, verificação de e-mail, permissões por perfil de usuário (RBAC), limitação de requisições e revogação persistida da sessão no logout. Essas camadas ajudam a controlar o acesso e reduzir usos indevidos. Cada colaborador também deve utilizar suas próprias credenciais.',
      },

      {
        q: 'É possível controlar o que cada colaborador pode acessar?',

        a:
          'Sim. A plataforma utiliza controle de acesso por papéis (RBAC), permitindo organizar permissões de acordo com os perfis dos usuários. Isso ajuda a diferenciar as responsabilidades administrativas e operacionais de cada integrante da equipe.',
      },

      {
        q: 'Existe registro de alterações realizadas no sistema?',

        a:
          'Sim. A VetCare mantém uma trilha de auditoria das operações registradas no painel, disponível para consulta por usuários administradores. Esse histórico ajuda a identificar ações realizadas e acompanhar alterações operacionais. O escopo depende dos eventos efetivamente registrados pelo sistema e não equivale a uma auditoria contábil ou a um prontuário clínico.',
      },

      {
        q: 'A VetCare garante que minha clínica está adequada à LGPD?',

        a:
          'Não. Utilizar um software não garante, por si só, conformidade com a LGPD. A clínica também precisa definir a finalidade da coleta de dados, controlar os acessos, estabelecer procedimentos de armazenamento e retenção e respeitar os direitos dos titulares. As responsabilidades relativas ao tratamento de dados devem ser avaliadas conforme a operação de cada estabelecimento.',
      },

      {
        q: 'Posso solicitar a exclusão da minha conta?',

        a:
          'Sim. A solicitação de exclusão definitiva pode ser iniciada pelo menu de perfil dentro do painel, mediante confirmação da senha atual. O tratamento da solicitação deve observar a Política de Privacidade e eventuais obrigações legais de conservação de informações.',
      },
    ],
  },
] as const;

// ============================================================
// PUBLICAÇÕES E REFERÊNCIAS CIENTÍFICAS
// ============================================================

const FAQ_REFERENCES = [
  {
    category: 'Sistemas de gestão veterinária',

    title:
      'VETelgeuse: Um Sistema de Gerenciamento Móvel e Web para Clínicas Veterinárias de Pequeno e Médio Porte.',

    organization:
      'Research Journal of Education, Science and Technology',

    authors:
      'Winna Bucao, Ma. Allyza Ann Quinones, Rose Antonette Abong, Christian Penuela e Kelly Jo Sun',

    year: '2023',

    evidenceType:
      'Desenvolvimento de sistema e avaliação de usabilidade',

    description:
      'Pesquisa sobre o desenvolvimento de um sistema web e mobile para clínicas veterinárias de pequeno e médio porte. O sistema contempla agendamento online, comunicação e registros digitais. A avaliação de usabilidade envolveu 30 usuários.',

    relevance:
      'Relaciona diretamente tecnologia, gestão de clínicas veterinárias e experiência de utilização.',

    href:
      'https://doi.org/10.63179/rjest.v3i1.55',
  },

  {
    category: 'Agendamento veterinário',

    title:
      'Uma Plataforma Online de Agendamento de Consultas Veterinárias.',

    organization:
      'Jurnal Intelek, Universiti Teknologi MARA',

    authors:
      'Arifah Fasha Rosmani e Muhammad Harith Mokhtar',

    year: '2023',

    evidenceType:
      'Desenvolvimento de plataforma e testes de usabilidade',

    description:
      'Pesquisa sobre o desenvolvimento de uma plataforma web para agendamento de consultas veterinárias. O trabalho aborda requisitos, implementação, testes funcionais e avaliação de facilidade de utilização.',

    relevance:
      'Fundamenta a utilização de sistemas digitais para organizar e simplificar o processo de agendamento veterinário.',

    href:
      'https://journal.uitm.edu.my/index.php/JI/article/view/6631',
  },

  {
    category: 'Gestão de clínicas veterinárias',

    title:
      'Sistema de Aplicativo para Gerenciamento de Clínicas Veterinárias.',

    organization:
      'Applied Information Technology and Computer Science',

    authors:
      'Muhammad Zulkarnain Abidin e Munirah Mohd Yusof',

    year: '2022',

    evidenceType:
      'Desenvolvimento de sistema de informação',

    description:
      'Apresenta um sistema de gestão desenvolvido para uma clínica veterinária, contemplando administração de usuários, cadastro de animais, agendamento, confirmação de consultas, comunicação e relatórios mensais.',

    relevance:
      'Demonstra como diferentes processos administrativos podem ser integrados em uma aplicação veterinária.',

    href:
      'https://periodical.uthm.edu.my/index.php/aitcs/article/view/2344',
  },

  {
    category: 'Prontuários eletrônicos e integração de dados',

    title:
      'Um método para extrair dados de prontuários eletrônicos de pacientes de sistemas de gerenciamento utilizados em clínicas veterinárias.',

    organization:
      'BMC Veterinary Research',

    authors:
      'Julie S. Jones-Diette e colaboradores',

    year: '2016',

    evidenceType:
      'Artigo metodológico e validação de extração de dados',

    description:
      'Estudo sobre extração estruturada de informações clínicas de sistemas de gestão veterinária. Foram analisados 4.946 registros de 1.279 pacientes em uma clínica, utilizando um esquema XML para organizar os dados.',

    relevance:
      'Especialmente útil para compreender registros digitais, interoperabilidade e exportação de informações entre sistemas veterinários.',

    href:
      'https://doi.org/10.1186/s12917-016-0861-y',
  },

  {
    category: 'Qualidade dos registros eletrônicos',

    title:
      'Precisão dos prontuários eletrônicos de pacientes em uma clínica veterinária de atendimento primário.',

    organization:
      'Preventive Veterinary Medicine',

    authors:
      'Julie Jones-Diette, Natalie J. Robinson, Malcolm Cobb, Marnie L. Brennan e Rachel S. Dean',

    year: '2017',

    evidenceType:
      'Estudo observacional de registros clínicos',

    description:
      'Pesquisa que comparou informações observadas diretamente em 36 consultas veterinárias com os dados posteriormente registrados nos prontuários eletrônicos.',

    relevance:
      'Mostra a importância da qualidade e da completude das informações registradas nos sistemas de gestão veterinária.',

    href:
      'https://doi.org/10.1016/j.prevetmed.2016.11.014',
  },

  {
    category: 'Comunicação e confirmação de consultas',

    title:
      "Atualizações Médicas e Confirmações de Consultas: Percepções e Preferências dos Tutores de Animais de Estimação em Relação às Práticas Atuais.",

    organization:
      'Frontiers in Veterinary Science',

    authors:
      'Lori Kogan, Rachel Schoenfeld e Sarah Santi',

    year: '2019',

    evidenceType:
      'Pesquisa observacional com 1.031 responsáveis por animais',

    description:
      'Investigou as preferências dos responsáveis quanto à comunicação e às confirmações de consultas veterinárias. Na amostra, 25,2% recebiam confirmações por mensagem de texto, enquanto 51,5% indicavam preferência por esse canal.',

    relevance:
      'Oferece evidências sobre a experiência dos responsáveis, comunicação digital e oportunidades de melhorar os processos de confirmação.',

    href:
      'https://doi.org/10.3389/fvets.2019.00080',
  },

  {
    category: 'Eficiência da agenda veterinária',

    title:
      'Como utilizar a definição de pautas: uma ferramenta de comunicação para aumentar a eficiência das consultas.',

    organization:
      'Journal of the American Veterinary Medical Association',

    authors:
      'Katja A. Sutherland, Natasha Janke e Jane R. Shaw',

    year: '2025',

    evidenceType:
      'Artigo científico sobre organização das consultas',

    description:
      'Apresenta uma metodologia de nove etapas para identificar as prioridades dos responsáveis, considerar a perspectiva do profissional e estabelecer uma pauta compartilhada para a consulta.',

    relevance:
      'Relaciona organização dos atendimentos, comunicação clínica e melhor aproveitamento do tempo disponível.',

    href:
      'https://doi.org/10.2460/javma.25.06.0377',
  },

  {
    category: 'Gestão e desempenho financeiro veterinário',

    title:
      'Fatores associados ao desempenho financeiro de clínicas veterinárias independentes especializadas em animais de companhia e em atendimento misto.',

    organization:
      'Journal of the American Veterinary Medical Association',

    authors:
      'Lynn E. Dodge, Stephen R. Koontz e Joleen C. Hadrich',

    year: '2019',

    evidenceType:
      'Estudo quantitativo com demonstrações financeiras de 45 clínicas',

    description:
      'Analisou balanços e demonstrações de resultados de 45 clínicas veterinárias durante três anos, investigando relações entre liquidez, solvência, endividamento e desempenho financeiro.',

    relevance:
      'Fundamenta conteúdos sobre indicadores, relatórios, planejamento financeiro e gestão de clínicas veterinárias.',

    href:
      'https://pubmed.ncbi.nlm.nih.gov/31517585/',
  },
] as const;

// ============================================================
// PÁGINA DE DÚVIDAS
// ============================================================

export default function FaqPage() {
  const allFaqs = FAQ_CATEGORIES.flatMap(
    (category) => [...category.items],
  );

  // ----------------------------------------------------------
  // STRUCTURED DATA / SEO
  // ----------------------------------------------------------

  const jsonLd = {
    '@context': 'https://schema.org',

    '@graph': [
      buildOrganizationSchema(),

      buildBreadcrumbSchema([
        {
          name: 'Início',
          path: '/',
        },
        {
          name: 'Dúvidas',
          path: '/duvidas',
        },
      ]),

      {
        '@type': 'FAQPage',

        mainEntity: allFaqs.map((item) => ({
          '@type': 'Question',

          name: item.q,

          acceptedAnswer: {
            '@type': 'Answer',
            text: item.a,
          },
        })),
      },
    ],
  };

  return (
    <div className="min-h-screen bg-surface-canvas text-content">

      {/* STRUCTURED DATA */}

      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: serializeJsonLd(jsonLd),
        }}
      />

      <SiteHeader />

      <main
        id="main-content"
        className="py-[var(--vc-web-section-y-compact)]"
      >

        <div className="vc-web-container max-w-5xl">

          {/* ================================================
              BREADCRUMB
          ================================================ */}

          <nav
            aria-label="Breadcrumb"
            className="mb-8 text-sm text-content-muted"
          >
            <ol className="flex items-center gap-2">

              <li>
                <Link
                  href="/"
                  className="transition-colors hover:text-brand-text"
                >
                  Início
                </Link>
              </li>

              <li aria-hidden="true">/</li>

              <li
                aria-current="page"
                className="font-semibold text-content-primary"
              >
                Dúvidas
              </li>

            </ol>
          </nav>

          {/* ================================================
              INTRODUÇÃO
          ================================================ */}

          <div className="max-w-3xl">

            <span className="vc-pop-in inline-flex items-center gap-2 rounded-full border border-brand-border bg-brand-subtle px-4 py-2 text-sm font-bold tracking-wider text-brand-text">

              <Question
                size={18}
                weight="duotone"
              />

              Central de conhecimento

            </span>

            <h1 className="vc-web-page-title mt-5">
              Tudo o que você precisa saber sobre a VetCare.
            </h1>

            <p className="mt-5 text-lg leading-8 text-content-secondary sm:text-xl">
              Entenda como a plataforma funciona, conheça os recursos
              disponíveis e encontre respostas sobre planos, pagamentos,
              segurança e gestão veterinária.
            </p>

          </div>

          {/* ================================================
              ATALHOS DAS CATEGORIAS
          ================================================ */}

          <div className="mt-9 flex flex-wrap gap-2">

            {FAQ_CATEGORIES.map((category) => {

              const Icon = category.icon;

              return (

                <a
                  key={category.id}
                  href={`#${category.id}`}
                  className="inline-flex items-center gap-2 rounded-xl border border-line bg-surface px-4 py-3 text-sm font-semibold text-content-secondary transition hover:border-brand-border hover:text-brand-text"
                >

                  <Icon
                    size={19}
                    weight="duotone"
                  />

                  {category.title}

                </a>

              );

            })}

          </div>

          {/* ================================================
              PERGUNTAS FREQUENTES
          ================================================ */}

          <div className="mt-14 space-y-12">

            {FAQ_CATEGORIES.map((category) => {

              const Icon = category.icon;

              return (

                <section
                  key={category.id}
                  id={category.id}
                  aria-labelledby={`${category.id}-heading`}
                  className="scroll-mt-28"
                >

                  {/* CATEGORY HEADER */}

                  <div className="mb-5 flex items-center gap-3">

                    <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-brand-subtle text-brand-text">

                      <Icon
                        size={23}
                        weight="duotone"
                      />

                    </span>

                    <div>

                      <h2
                        id={`${category.id}-heading`}
                        className="font-display text-2xl font-bold text-content-strong sm:text-3xl"
                      >
                        {category.title}
                      </h2>

                      <p className="mt-1 text-sm text-content-muted">
                        {category.items.length} perguntas e respostas
                      </p>

                    </div>

                  </div>

                  {/* QUESTIONS */}

                  <div className="space-y-3">

                    {category.items.map((item, index) => (

                      <Reveal
                        key={item.q}
                        delay={index * 40}
                      >

                        <details className="group rounded-2xl border border-line bg-surface p-5 shadow-card transition-colors hover:border-brand-border open:border-brand-border sm:p-6">

                          <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-display text-base font-bold leading-snug text-content-strong sm:text-lg">

                            <span>
                              {item.q}
                            </span>

                            <span
                              aria-hidden="true"
                              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-surface-raised text-lg text-content-secondary transition-transform duration-200 group-open:rotate-45 group-open:bg-brand-subtle group-open:text-brand-text"
                            >
                              +
                            </span>

                          </summary>

                          <p className="vc-faq-body mt-4 max-w-4xl text-base leading-7 text-content-secondary">
                            {item.a}
                          </p>

                        </details>

                      </Reveal>

                    ))}

                  </div>

                </section>

              );

            })}

          </div>

          {/* ================================================
              REFERÊNCIAS CIENTÍFICAS
          ================================================ */}

          <section
            id="referencias"
            aria-labelledby="references-heading"
            className="mt-16 border-t border-line pt-10"
          >

            {/* SECTION HEADER */}

            <div className="flex items-start gap-3">

              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-brand-subtle text-brand-text">

                <BookOpen
                  size={23}
                  weight="duotone"
                />

              </span>

              <div>

                <h2
                  id="references-heading"
                  className="font-display text-2xl font-bold text-content-strong sm:text-3xl"
                >
                  Pesquisas e referências científicas
                </h2>

                <p className="mt-2 max-w-2xl text-sm leading-6 text-content-secondary sm:text-base">
                  Conheça estudos sobre sistemas de gestão veterinária,
                  agendamento eletrônico, prontuários digitais, comunicação
                  com responsáveis e administração de clínicas.
                </p>

              </div>

            </div>

            {/* REFERENCES COUNT */}

            <div className="mt-6 flex items-center justify-between gap-3">

              <span className="text-sm text-content-muted">
                Publicações científicas selecionadas
              </span>

              <span className="rounded-full border border-line bg-surface px-3 py-1 text-xs font-semibold text-content-secondary">
                {FAQ_REFERENCES.length} referências
              </span>

            </div>

            {/* REFERENCES GRID */}

            <div className="mt-4 grid gap-3 sm:grid-cols-2">

              {FAQ_REFERENCES.map((reference, index) => (

                <Reveal
                  key={reference.href}
                  delay={(index % 2) * 45}
                >

                  <article className="flex h-full flex-col rounded-2xl border border-line bg-surface p-5 transition-colors hover:border-brand-border">

                    {/* CATEGORY */}

                    <span className="text-xs font-bold uppercase tracking-wide text-brand-text">
                      {reference.category}
                    </span>

                    {/* TITLE */}

                    <h3 className="mt-3 font-display text-base font-bold leading-snug text-content-strong">
                      {reference.title}
                    </h3>

                    {/* AUTHORS */}

                    <p className="mt-3 text-sm leading-5 text-content-secondary">
                      {reference.authors}
                    </p>

                    {/* PUBLICATION */}

                    <p className="mt-2 text-xs leading-5 text-content-muted">
                      {reference.organization} · {reference.year}
                    </p>

                    {/* EVIDENCE TYPE */}

                    <span className="mt-3 inline-flex w-fit max-w-full rounded-lg bg-brand-subtle px-2.5 py-1.5 text-xs font-semibold leading-5 text-brand-text">
                      {reference.evidenceType}
                    </span>

                    {/* DESCRIPTION */}

                    <p className="mt-4 text-sm leading-6 text-content-secondary">
                      {reference.description}
                    </p>

                    {/* RELEVANCE */}

                    <div className="mt-3 rounded-xl bg-surface-raised p-3">

                      <p className="text-xs leading-5 text-content-secondary">

                        <span className="font-bold text-content-strong">
                          Relevância:
                        </span>{' '}

                        {reference.relevance}

                      </p>

                    </div>

                    {/* ARTICLE LINK */}

                    <a
                      href={reference.href}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={`Consultar publicação: ${reference.title}`}
                      className="mt-auto inline-flex items-center gap-2 pt-5 text-sm font-bold text-brand-text transition-colors hover:text-content-strong"
                    >

                      Consultar publicação

                      <ArrowRight
                        size={16}
                        weight="bold"
                      />

                    </a>

                  </article>

                </Reveal>

              ))}

            </div>

            {/* REFERENCES DISCLAIMER */}

            <p className="mt-5 text-xs leading-5 text-content-muted">
              As publicações são apresentadas para fins informativos e
              educacionais. Os estudos possuem metodologias, populações e
              contextos distintos. Seus resultados não representam
              necessariamente o desempenho da VetCare ou de todas as
              clínicas veterinárias.
            </p>

          </section>

          {/* ================================================
              CTA FINAL
          ================================================ */}

          <section className="mt-16 overflow-hidden rounded-3xl bg-gradient-to-br from-[#0F7A49] to-[#0B5031] p-8 text-white sm:p-10">

            <span className="inline-flex items-center gap-2 text-sm font-semibold text-emerald-100">

              <SquaresFour
                size={19}
                weight="duotone"
              />

              Conheça a VetCare

            </span>

            <h2 className="mt-4 max-w-2xl font-display text-3xl font-bold text-white sm:text-4xl">
              Sua clínica pode ter uma gestão mais organizada.
            </h2>

            <p className="mt-4 max-w-2xl text-base leading-7 text-emerald-100 sm:text-lg">
              Centralize os agendamentos, organize os cadastros e acompanhe
              a operação em uma plataforma desenvolvida para a rotina
              veterinária. Comece gratuitamente ou conheça as opções
              disponíveis para sua clínica.
            </p>

            <div className="mt-7 flex flex-wrap gap-3">

              <RippleAction
                href="/login?mode=cadastro"
                useNextLink
                className="inline-flex h-14 items-center gap-2 rounded-xl bg-white px-6 text-base font-bold text-[#0C643C] transition-colors hover:bg-emerald-50"
              >

                Criar conta grátis

                <ArrowRight
                  size={17}
                  weight="bold"
                  className="vc-arrow-icon"
                />

              </RippleAction>

              <RippleAction
                href="/planos"
                useNextLink
                className="inline-flex h-14 items-center rounded-xl border border-white/30 bg-white/10 px-6 text-base font-semibold text-white transition-colors hover:bg-white/20"
              >

                Conhecer os planos

              </RippleAction>

            </div>

          </section>

        </div>

      </main>

      <SiteFooter />

    </div>
  );
}
