import { existsSync, readFileSync } from 'node:fs';
import { Pool } from 'pg';
import { env } from '../config/env.js';

export interface IDbResult<T = unknown> {
  rows: T[];
  rowCount?: number | null;
}

export interface IDbPool {
  query<T = unknown>(text: string, params?: any[]): Promise<IDbResult<T>>;
}

export interface IDbTransaction extends IDbPool {
  commit(): Promise<void>;
  rollback(): Promise<void>;
}

class DatabaseConnection {
  private static instance: DatabaseConnection;
  private pool: Pool | null = null;
  private isConnected = false;
  private connectionPromise: Promise<void> | null = null;

  private constructor() { }

  public static getInstance(): DatabaseConnection {
    if (!DatabaseConnection.instance) {
      DatabaseConnection.instance = new DatabaseConnection();
    }
    return DatabaseConnection.instance;
  }

  public async connect(): Promise<void> {
    if (env.isTest || this.isConnected) {
      return;
    }

    if (!env.databaseUrl) {
      throw new Error('DATABASE_URL não definida. Configure a conexão PostgreSQL no arquivo .env.');
    }

    if (!this.connectionPromise) {
      this.connectionPromise = this.initializePool();
    }

    try {
      await this.connectionPromise;
    } finally {
      this.connectionPromise = null;
    }
  }

  private async initializePool(): Promise<void> {
    const databaseUrl = env.databaseUrl;
    if (!databaseUrl) {
      throw new Error('DATABASE_URL não definida. Configure a conexão PostgreSQL no arquivo .env.');
    }

    const databaseHost = new URL(databaseUrl).hostname;
    const isSupabaseHost =
      databaseHost.endsWith('.supabase.co') || databaseHost.endsWith('.pooler.supabase.com');

    let sslConfig: boolean | { ca?: string; rejectUnauthorized: boolean } = false;
    if (isSupabaseHost) {
      sslConfig = this.getSupabaseSslOptions();
    } else if (env.isProduction) {
      sslConfig = { rejectUnauthorized: true };
    }

    const pool = new Pool({
      connectionString: databaseUrl,
      ssl: sslConfig,
      max: env.isProduction ? 15 : 8,
      min: 0,
      keepAlive: true,
      keepAliveInitialDelayMillis: 10000,
      idleTimeoutMillis: 20000,
      connectionTimeoutMillis: 10000,
    });

    pool.on('error', (err) => {
      console.warn('[Database] Cliente ocioso desconectado do pool PostgreSQL:', err.message);
    });

    pool.on('connect', (client) => {
      client.on('error', (err) => {
        console.warn('[Database] Conexão reiniciada no cliente PostgreSQL:', err.message);
      });
    });

    try {
      await pool.query('SELECT 1');

      this.pool = pool;
      this.isConnected = true;

      console.log('[Database] Conexão SSL autenticada e validada com o Supabase PostgreSQL.');
      await this.ensureUserTables(pool);
    } catch (error) {
      await pool.end();
      throw new Error('Falha ao autenticar ou conectar ao PostgreSQL. Verifique DATABASE_URL.', { cause: error });
    }
  }

  private getSupabaseSslOptions() {
    if (env.databaseSslCa) {
      return {
        ca: env.databaseSslCa,
        rejectUnauthorized: true,
      };
    }

    if (env.databaseSslCaPath && existsSync(env.databaseSslCaPath)) {
      return {
        ca: readFileSync(env.databaseSslCaPath, 'utf8'),
        rejectUnauthorized: true,
      };
    }

    if (env.isProduction && process.env.DATABASE_SSL_REJECT_UNAUTHORIZED !== 'false') {
      throw new Error(
        'Certificado CA do Supabase ausente em produção. Configure DATABASE_SSL_CA ou DATABASE_SSL_CA_PATH.',
      );
    }

    console.warn(
      '[Database] Certificado CA do Supabase não encontrado localmente. Usando TLS sem verificação estrita de CA (configure DATABASE_SSL_CA para validação estrita em produção).',
    );
    return {
      rejectUnauthorized: false,
    };
  }

  private async ensureUserTables(pool: Pool): Promise<void> {
    await pool.query(`
      DO $migration$
      BEGIN
        CREATE TYPE user_role_enum AS ENUM ('ADMIN', 'VET', 'RECEPTIONIST', 'CLIENT');
      EXCEPTION
        WHEN duplicate_object THEN NULL;
      END
      $migration$;

      CREATE TABLE IF NOT EXISTS users (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        name VARCHAR(150) NOT NULL,
        email VARCHAR(255) NOT NULL UNIQUE,
        password_hash VARCHAR(255) NOT NULL,
        role user_role_enum NOT NULL DEFAULT 'CLIENT',
        phone VARCHAR(30),
        is_active BOOLEAN NOT NULL DEFAULT TRUE,
        email_verified BOOLEAN NOT NULL DEFAULT TRUE,
        last_login_at TIMESTAMPTZ,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        CONSTRAINT chk_users_email_lowercase CHECK (email = LOWER(email))
      );

      ALTER TABLE users ADD COLUMN IF NOT EXISTS email_verified BOOLEAN NOT NULL DEFAULT TRUE;

      CREATE TABLE IF NOT EXISTS cliente (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        user_id UUID REFERENCES users(id) ON DELETE CASCADE,
        nome VARCHAR(150) NOT NULL,
        cpf VARCHAR(14) UNIQUE,
        telefone VARCHAR(20),
        whatsapp VARCHAR(20),
        email VARCHAR(150),
        endereco TEXT,
        criado_em TIMESTAMP WITH TIME ZONE DEFAULT NOW()
      );

      CREATE TABLE IF NOT EXISTS pet (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        user_id UUID REFERENCES users(id) ON DELETE CASCADE,
        cliente_id UUID NOT NULL,
        nome VARCHAR(100) NOT NULL,
        especie VARCHAR(50) NOT NULL,
        raca VARCHAR(80),
        sexo VARCHAR(20),
        data_nascimento DATE,
        peso DECIMAL(6, 2),
        foto_url VARCHAR(255),
        alergias_medicamentos TEXT,
        observacoes TEXT,
        criado_em TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
        CONSTRAINT fk_pet_cliente FOREIGN KEY (cliente_id) REFERENCES cliente(id) ON DELETE CASCADE
      );

      CREATE TABLE IF NOT EXISTS veterinario (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        user_id UUID REFERENCES users(id) ON DELETE CASCADE,
        nome VARCHAR(150) NOT NULL,
        crmv VARCHAR(30) UNIQUE NOT NULL,
        especialidade VARCHAR(100),
        telefone VARCHAR(20),
        email VARCHAR(150) UNIQUE NOT NULL,
        criado_em TIMESTAMP WITH TIME ZONE DEFAULT NOW()
      );

      CREATE TABLE IF NOT EXISTS atendente (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        user_id UUID REFERENCES users(id) ON DELETE CASCADE,
        nome VARCHAR(150) NOT NULL,
        email VARCHAR(150) UNIQUE NOT NULL,
        telefone VARCHAR(20),
        criado_em TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );

      CREATE TABLE IF NOT EXISTS atendimento (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        user_id UUID REFERENCES users(id) ON DELETE CASCADE,
        pet_id UUID NOT NULL,
        veterinario_id UUID NOT NULL,
        atendente_id UUID NOT NULL,
        tipo_servico VARCHAR(80) NOT NULL,
        data_hora TIMESTAMP WITH TIME ZONE NOT NULL,
        status VARCHAR(40) NOT NULL DEFAULT 'Agendado',
        observacoes TEXT,
        criado_em TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
        CONSTRAINT fk_atendimento_pet FOREIGN KEY (pet_id) REFERENCES pet(id) ON DELETE RESTRICT,
        CONSTRAINT fk_atendimento_veterinario FOREIGN KEY (veterinario_id) REFERENCES veterinario(id) ON DELETE RESTRICT,
        CONSTRAINT fk_atendimento_atendente FOREIGN KEY (atendente_id) REFERENCES atendente(id) ON DELETE RESTRICT
      );

      CREATE TABLE IF NOT EXISTS appointments (
        id VARCHAR(64) PRIMARY KEY,
        user_id UUID REFERENCES users(id) ON DELETE CASCADE,
        client_id VARCHAR(64) NOT NULL,
        pet_id VARCHAR(64) NOT NULL,
        service_id VARCHAR(64) NOT NULL,
        veterinarian_name VARCHAR(150) NOT NULL,
        start_time TIMESTAMPTZ NOT NULL,
        end_time TIMESTAMPTZ NOT NULL,
        status VARCHAR(40) NOT NULL DEFAULT 'AGENDADO',
        notes TEXT,
        triage_answers JSONB,
        google_sync_status VARCHAR(30) DEFAULT 'SYNCED',
        created_by_user VARCHAR(150),
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );

      CREATE TABLE IF NOT EXISTS clinic_services (
        id VARCHAR(64) PRIMARY KEY,
        user_id UUID REFERENCES users(id) ON DELETE CASCADE,
        name VARCHAR(150) NOT NULL,
        category VARCHAR(50) NOT NULL,
        duration_minutes INTEGER NOT NULL DEFAULT 30,
        price NUMERIC(10, 2) NOT NULL DEFAULT 0,
        description TEXT,
        color_hex VARCHAR(20) NOT NULL DEFAULT '#0284c7',
        is_active BOOLEAN NOT NULL DEFAULT TRUE,
        required_professional VARCHAR(100),
        required_resource VARCHAR(100),
        resource_buffer_minutes INTEGER NOT NULL DEFAULT 15 CHECK (resource_buffer_minutes >= 0 AND resource_buffer_minutes <= 240),
        instructions TEXT,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );

      CREATE TABLE IF NOT EXISTS clinic_resources (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        user_id UUID REFERENCES users(id) ON DELETE CASCADE,
        name VARCHAR(150) NOT NULL,
        type VARCHAR(30) NOT NULL DEFAULT 'SALA',
        office_name VARCHAR(150),
        description TEXT,
        capacity INTEGER,
        available_quantity INTEGER NOT NULL DEFAULT 1,
        status VARCHAR(30) NOT NULL DEFAULT 'DISPONIVEL',
        notes TEXT,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );

      CREATE TABLE IF NOT EXISTS feriado_nacional (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        ano INTEGER NOT NULL,
        data_feriado DATE NOT NULL,
        nome VARCHAR(150) NOT NULL,
        tipo VARCHAR(50) NOT NULL DEFAULT 'national',
        criado_em TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        CONSTRAINT uk_feriado_ano_data UNIQUE (ano, data_feriado)
      );

      CREATE TABLE IF NOT EXISTS audit_logs (
        id VARCHAR(64) PRIMARY KEY,
        user_id UUID REFERENCES users(id) ON DELETE SET NULL,
        timestamp TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        action VARCHAR(40) NOT NULL,
        target_id VARCHAR(64) NOT NULL,
        target_type VARCHAR(40) NOT NULL,
        actor_user VARCHAR(150) NOT NULL,
        details TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS email_notifications (
        id VARCHAR(64) PRIMARY KEY,
        appointment_id VARCHAR(64) NOT NULL,
        type VARCHAR(40) NOT NULL,
        recipient_email VARCHAR(255) NOT NULL,
        recipient_name VARCHAR(150) NOT NULL,
        subject VARCHAR(255) NOT NULL,
        body TEXT NOT NULL,
        status VARCHAR(20) NOT NULL DEFAULT 'SENT',
        sent_at TIMESTAMPTZ DEFAULT NOW(),
        idempotency_key VARCHAR(200)
      );

      CREATE TABLE IF NOT EXISTS clinics (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        name VARCHAR(160) NOT NULL,
        slug VARCHAR(100) NOT NULL UNIQUE,
        timezone VARCHAR(64) NOT NULL DEFAULT 'America/Sao_Paulo',
        phone VARCHAR(30) NOT NULL,
        email VARCHAR(255),
        address TEXT NOT NULL,
        city VARCHAR(120),
        city_slug VARCHAR(120),
        state_code CHAR(2),
        state_name VARCHAR(80),
        description TEXT,
        emergency_phone VARCHAR(30),
        is_public BOOLEAN NOT NULL DEFAULT FALSE,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        CONSTRAINT chk_clinics_slug CHECK (slug = LOWER(slug) AND slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$')
      );

      CREATE TABLE IF NOT EXISTS clinic_memberships (
        clinic_id UUID NOT NULL REFERENCES clinics(id) ON DELETE CASCADE,
        user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        role VARCHAR(24) NOT NULL CHECK (role IN ('OWNER', 'ADMIN', 'VETERINARIAN', 'RECEPTIONIST')),
        status VARCHAR(16) NOT NULL DEFAULT 'ACTIVE' CHECK (status IN ('ACTIVE', 'INVITED', 'SUSPENDED')),
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        PRIMARY KEY (clinic_id, user_id)
      );

      CREATE TABLE IF NOT EXISTS clinic_subscriptions (
        clinic_id UUID PRIMARY KEY REFERENCES clinics(id) ON DELETE CASCADE,
        plan VARCHAR(16) NOT NULL DEFAULT 'FREE' CHECK (plan IN ('FREE', 'BASIC', 'PLUS', 'PREMIUM')),
        status VARCHAR(16) NOT NULL DEFAULT 'ACTIVE' CHECK (status IN ('ACTIVE', 'PAST_DUE', 'CANCELED')),
        current_period_end TIMESTAMPTZ,
        reminder_settings JSONB NOT NULL DEFAULT '{"enabled":false,"leadHours":24,"notifyEmail":false,"notifyPanel":true}'::jsonb,
        early_access_flags JSONB NOT NULL DEFAULT '{}'::jsonb,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );

      ALTER TABLE clinic_subscriptions
        ADD COLUMN IF NOT EXISTS reminder_settings JSONB NOT NULL DEFAULT '{"enabled":false,"leadHours":24,"notifyEmail":false,"notifyPanel":true}'::jsonb;
      ALTER TABLE clinic_subscriptions
        ADD COLUMN IF NOT EXISTS early_access_flags JSONB NOT NULL DEFAULT '{}'::jsonb;

      DO $plan_migration$
      BEGIN
        ALTER TABLE clinic_subscriptions DROP CONSTRAINT IF EXISTS clinic_subscriptions_plan_check;
        UPDATE clinic_subscriptions SET plan = 'PLUS' WHERE plan = 'PRO';
        ALTER TABLE clinic_subscriptions
          ADD CONSTRAINT clinic_subscriptions_plan_check CHECK (plan IN ('FREE', 'BASIC', 'PLUS', 'PREMIUM'));
      EXCEPTION
        WHEN duplicate_object THEN NULL;
      END
      $plan_migration$;

      CREATE TABLE IF NOT EXISTS clinic_feedback (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        clinic_id UUID NOT NULL REFERENCES clinics(id) ON DELETE CASCADE,
        user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        category VARCHAR(24) NOT NULL DEFAULT 'SUGGESTION'
          CHECK (category IN ('SUGGESTION', 'IMPROVEMENT', 'BETA_TEST', 'SURVEY')),
        title VARCHAR(160) NOT NULL,
        message TEXT NOT NULL,
        rating INTEGER CHECK (rating IS NULL OR (rating >= 1 AND rating <= 5)),
        status VARCHAR(24) NOT NULL DEFAULT 'RECEIVED'
          CHECK (status IN ('RECEIVED', 'IN_REVIEW', 'PLANNED')),
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );

      CREATE TABLE IF NOT EXISTS billing_transactions (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        clinic_id UUID NOT NULL REFERENCES clinics(id) ON DELETE CASCADE,
        user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        provider VARCHAR(32) NOT NULL DEFAULT 'MERCADO_PAGO',
        provider_preference_id VARCHAR(120),
        provider_payment_id VARCHAR(120),
        plan VARCHAR(16) NOT NULL CHECK (plan IN ('BASIC', 'PLUS', 'PREMIUM')),
        amount_brl NUMERIC(10, 2) NOT NULL CHECK (amount_brl >= 0),
        status VARCHAR(24) NOT NULL DEFAULT 'PENDING'
          CHECK (status IN ('PENDING', 'APPROVED', 'REJECTED', 'REFUNDED', 'CANCELED')),
        raw_status VARCHAR(64),
        metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
        paid_at TIMESTAMPTZ,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );

      CREATE UNIQUE INDEX IF NOT EXISTS idx_billing_tx_provider_payment
        ON billing_transactions (provider_payment_id)
        WHERE provider_payment_id IS NOT NULL;
      CREATE INDEX IF NOT EXISTS idx_billing_tx_clinic_created
        ON billing_transactions (clinic_id, created_at DESC);

      CREATE TABLE IF NOT EXISTS clinic_public_services (
        clinic_id UUID NOT NULL REFERENCES clinics(id) ON DELETE CASCADE,
        service_id VARCHAR(64) NOT NULL REFERENCES clinic_services(id) ON DELETE CASCADE,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        PRIMARY KEY (clinic_id, service_id)
      );

      CREATE TABLE IF NOT EXISTS outbox_events (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        event_type VARCHAR(100) NOT NULL,
        aggregate_type VARCHAR(40) NOT NULL,
        aggregate_id VARCHAR(64) NOT NULL,
        user_id UUID REFERENCES users(id) ON DELETE SET NULL,
        idempotency_key VARCHAR(200) NOT NULL UNIQUE,
        payload JSONB NOT NULL,
        status VARCHAR(16) NOT NULL DEFAULT 'PENDING'
          CHECK (status IN ('PENDING', 'PROCESSING', 'DELIVERED', 'FAILED')),
        attempts INTEGER NOT NULL DEFAULT 0,
        available_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        locked_at TIMESTAMPTZ,
        processed_at TIMESTAMPTZ,
        last_error TEXT,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );

      CREATE TABLE IF NOT EXISTS webhook_subscriptions (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        url TEXT NOT NULL,
        secret_encrypted TEXT NOT NULL,
        event_types JSONB NOT NULL DEFAULT '[]'::jsonb,
        is_active BOOLEAN NOT NULL DEFAULT TRUE,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        UNIQUE (user_id, url)
      );

      CREATE TABLE IF NOT EXISTS api_rate_limits (
        rate_key CHAR(64) PRIMARY KEY,
        window_start TIMESTAMPTZ NOT NULL,
        hit_count INTEGER NOT NULL CHECK (hit_count > 0),
        expires_at TIMESTAMPTZ NOT NULL
      );

      CREATE TABLE IF NOT EXISTS revoked_tokens (
        jti VARCHAR(64) PRIMARY KEY,
        expires_at TIMESTAMPTZ NOT NULL
      );
      CREATE INDEX IF NOT EXISTS idx_revoked_tokens_expires_at ON revoked_tokens (expires_at);

      CREATE TABLE IF NOT EXISTS contact_verifications (
        user_id UUID PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
        code_hash CHAR(64) NOT NULL,
        generation INTEGER NOT NULL DEFAULT 1,
        attempts INTEGER NOT NULL DEFAULT 0,
        expires_at TIMESTAMPTZ NOT NULL,
        consumed_at TIMESTAMPTZ,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );

      -- Migração idempotente para adicionar user_id e colunas caso as tabelas já existam
      ALTER TABLE cliente ADD COLUMN IF NOT EXISTS user_id UUID REFERENCES users(id) ON DELETE CASCADE;
      ALTER TABLE cliente ADD COLUMN IF NOT EXISTS email VARCHAR(150);
      ALTER TABLE cliente ADD COLUMN IF NOT EXISTS whatsapp VARCHAR(20);
      ALTER TABLE cliente ADD COLUMN IF NOT EXISTS endereco TEXT;

      ALTER TABLE pet ADD COLUMN IF NOT EXISTS user_id UUID REFERENCES users(id) ON DELETE CASCADE;
      ALTER TABLE pet ADD COLUMN IF NOT EXISTS foto_url VARCHAR(255);
      ALTER TABLE pet ADD COLUMN IF NOT EXISTS alergias_medicamentos TEXT;
      ALTER TABLE pet ADD COLUMN IF NOT EXISTS observacoes TEXT;

      ALTER TABLE veterinario ADD COLUMN IF NOT EXISTS user_id UUID REFERENCES users(id) ON DELETE CASCADE;
      ALTER TABLE veterinario ADD COLUMN IF NOT EXISTS especialidade VARCHAR(100);
      ALTER TABLE atendente ADD COLUMN IF NOT EXISTS user_id UUID REFERENCES users(id) ON DELETE CASCADE;
      ALTER TABLE atendimento ADD COLUMN IF NOT EXISTS user_id UUID REFERENCES users(id) ON DELETE CASCADE;
      ALTER TABLE atendimento ADD COLUMN IF NOT EXISTS appointment_id VARCHAR(64);

      ALTER TABLE appointments ALTER COLUMN user_id DROP NOT NULL;
      ALTER TABLE appointments ADD COLUMN IF NOT EXISTS resource_id VARCHAR(64);
      ALTER TABLE appointments ADD COLUMN IF NOT EXISTS google_sync_status VARCHAR(30) DEFAULT 'SYNCED';
      ALTER TABLE appointments ADD COLUMN IF NOT EXISTS triage_answers JSONB;
      ALTER TABLE clinic_services ALTER COLUMN user_id DROP NOT NULL;
      ALTER TABLE clinic_services ADD COLUMN IF NOT EXISTS resource_buffer_minutes INTEGER NOT NULL DEFAULT 15;
      ALTER TABLE clinic_services DROP CONSTRAINT IF EXISTS chk_service_resource_buffer;
      ALTER TABLE clinic_services
        ADD CONSTRAINT chk_service_resource_buffer
        CHECK (resource_buffer_minutes >= 0 AND resource_buffer_minutes <= 240);

      ALTER TABLE clinics ADD COLUMN IF NOT EXISTS city VARCHAR(120);
      ALTER TABLE clinics ADD COLUMN IF NOT EXISTS city_slug VARCHAR(120);
      ALTER TABLE clinics ADD COLUMN IF NOT EXISTS state_code CHAR(2);
      ALTER TABLE clinics ADD COLUMN IF NOT EXISTS state_name VARCHAR(80);
      ALTER TABLE clinics ADD COLUMN IF NOT EXISTS description TEXT;
      ALTER TABLE clinics ADD COLUMN IF NOT EXISTS emergency_phone VARCHAR(30);
      ALTER TABLE clinics ADD COLUMN IF NOT EXISTS is_public BOOLEAN NOT NULL DEFAULT FALSE;
      ALTER TABLE clinics DROP CONSTRAINT IF EXISTS chk_clinics_public_location;
      ALTER TABLE clinics
        ADD CONSTRAINT chk_clinics_public_location
        CHECK (is_public = FALSE OR (city IS NOT NULL AND state_code IS NOT NULL AND length(state_code) = 2));

      ALTER TABLE email_notifications ADD COLUMN IF NOT EXISTS idempotency_key VARCHAR(200);
      ALTER TABLE email_notifications ALTER COLUMN sent_at DROP NOT NULL;

      -- Migração idempotente: coluna de foto de perfil em base64
      ALTER TABLE atendente ADD COLUMN IF NOT EXISTS foto_perfil TEXT;

      -- Preservação segura: vincula atendentes pré-existentes aos seus respectivos usuários
      UPDATE atendente a
      SET user_id = u.id
      FROM users u
      WHERE LOWER(a.email) = LOWER(u.email)
        AND a.user_id IS NULL;

      -- Migração segura de registros legados: vincula apenas quando existe um único OWNER
      -- inequívoco. Registros ambíguos permanecem sem proprietário e não são expostos pela API.
      WITH single_owner AS (
        SELECT user_id
        FROM clinic_memberships
        WHERE role = 'OWNER' AND status = 'ACTIVE'
        GROUP BY user_id
        HAVING COUNT(*) = 1
      )
      UPDATE cliente r SET user_id = s.user_id
      FROM single_owner s
      WHERE r.user_id IS NULL;

      WITH single_owner AS (
        SELECT user_id
        FROM clinic_memberships
        WHERE role = 'OWNER' AND status = 'ACTIVE'
        GROUP BY user_id
        HAVING COUNT(*) = 1
      )
      UPDATE pet r SET user_id = s.user_id
      FROM single_owner s
      WHERE r.user_id IS NULL;

      WITH single_owner AS (
        SELECT user_id
        FROM clinic_memberships
        WHERE role = 'OWNER' AND status = 'ACTIVE'
        GROUP BY user_id
        HAVING COUNT(*) = 1
      )
      UPDATE veterinario r SET user_id = s.user_id
      FROM single_owner s
      WHERE r.user_id IS NULL;

      WITH single_owner AS (
        SELECT user_id
        FROM clinic_memberships
        WHERE role = 'OWNER' AND status = 'ACTIVE'
        GROUP BY user_id
        HAVING COUNT(*) = 1
      )
      UPDATE atendimento r SET user_id = s.user_id
      FROM single_owner s
      WHERE r.user_id IS NULL;

      WITH single_owner AS (
        SELECT user_id
        FROM clinic_memberships
        WHERE role = 'OWNER' AND status = 'ACTIVE'
        GROUP BY user_id
        HAVING COUNT(*) = 1
      )
      UPDATE appointments r SET user_id = s.user_id
      FROM single_owner s
      WHERE r.user_id IS NULL;

      -- Índices de alta performance para isolamento por tenant/usuário
      CREATE INDEX IF NOT EXISTS idx_cliente_user_id ON cliente(user_id);
      CREATE INDEX IF NOT EXISTS idx_pet_user_id ON pet(user_id);
      CREATE INDEX IF NOT EXISTS idx_veterinario_user_id ON veterinario(user_id);
      CREATE INDEX IF NOT EXISTS idx_atendente_user_id ON atendente(user_id);
      CREATE INDEX IF NOT EXISTS idx_atendimento_user_id ON atendimento(user_id);
      CREATE INDEX IF NOT EXISTS idx_atendimento_appointment_id ON atendimento(appointment_id);
      CREATE INDEX IF NOT EXISTS idx_appointments_user_id ON appointments(user_id);
      CREATE INDEX IF NOT EXISTS idx_appointments_start_time ON appointments(start_time);
      CREATE INDEX IF NOT EXISTS idx_appointments_status ON appointments(status);
      CREATE INDEX IF NOT EXISTS idx_atendimento_data_hora ON atendimento(data_hora);
      CREATE INDEX IF NOT EXISTS idx_audit_logs_timestamp ON audit_logs(timestamp DESC);
      CREATE INDEX IF NOT EXISTS idx_email_notifications_sent_at ON email_notifications(sent_at DESC);
      CREATE INDEX IF NOT EXISTS idx_clinic_services_user_id ON clinic_services(user_id);
      CREATE INDEX IF NOT EXISTS idx_users_email ON users(LOWER(email));
      CREATE INDEX IF NOT EXISTS idx_feriado_ano ON feriado_nacional(ano);
      CREATE INDEX IF NOT EXISTS idx_feriado_data ON feriado_nacional(data_feriado);
      CREATE INDEX IF NOT EXISTS idx_clinic_memberships_user_active ON clinic_memberships (user_id, clinic_id) WHERE status = 'ACTIVE';
      CREATE INDEX IF NOT EXISTS idx_appointments_professional_time ON appointments (LOWER(veterinarian_name), start_time, end_time) WHERE UPPER(status) <> 'CANCELADO';
      CREATE INDEX IF NOT EXISTS idx_appointments_service_time ON appointments (service_id, start_time, end_time) WHERE UPPER(status) <> 'CANCELADO';
      CREATE INDEX IF NOT EXISTS idx_clinics_public_location ON clinics (LOWER(state_code), city_slug, slug) WHERE is_public = TRUE;
      CREATE INDEX IF NOT EXISTS idx_clinic_public_services_service ON clinic_public_services (service_id);
      CREATE INDEX IF NOT EXISTS idx_outbox_pending ON outbox_events (available_at, created_at) WHERE status = 'PENDING';
      CREATE INDEX IF NOT EXISTS idx_outbox_stale_locks ON outbox_events (locked_at) WHERE status = 'PROCESSING';
      CREATE INDEX IF NOT EXISTS idx_webhook_subscriptions_active ON webhook_subscriptions (user_id) WHERE is_active = TRUE;
      CREATE INDEX IF NOT EXISTS idx_api_rate_limits_expiry ON api_rate_limits (expires_at);
      CREATE UNIQUE INDEX IF NOT EXISTS idx_email_notifications_idempotency ON email_notifications (idempotency_key) WHERE idempotency_key IS NOT NULL;

      -- Habilitar Row Level Security (RLS) em todas as tabelas sensíveis e auxiliares
      ALTER TABLE users ENABLE ROW LEVEL SECURITY;
      ALTER TABLE cliente ENABLE ROW LEVEL SECURITY;
      ALTER TABLE pet ENABLE ROW LEVEL SECURITY;
      ALTER TABLE veterinario ENABLE ROW LEVEL SECURITY;
      ALTER TABLE atendente ENABLE ROW LEVEL SECURITY;
      ALTER TABLE atendimento ENABLE ROW LEVEL SECURITY;
      ALTER TABLE appointments ENABLE ROW LEVEL SECURITY;
      ALTER TABLE clinic_services ENABLE ROW LEVEL SECURITY;
      ALTER TABLE audit_logs ENABLE ROW LEVEL SECURITY;
      ALTER TABLE email_notifications ENABLE ROW LEVEL SECURITY;
      ALTER TABLE clinics ENABLE ROW LEVEL SECURITY;
      ALTER TABLE clinic_memberships ENABLE ROW LEVEL SECURITY;
      ALTER TABLE clinic_subscriptions ENABLE ROW LEVEL SECURITY;
      ALTER TABLE clinic_feedback ENABLE ROW LEVEL SECURITY;
      ALTER TABLE billing_transactions ENABLE ROW LEVEL SECURITY;
      ALTER TABLE clinic_public_services ENABLE ROW LEVEL SECURITY;
      ALTER TABLE outbox_events ENABLE ROW LEVEL SECURITY;
      ALTER TABLE webhook_subscriptions ENABLE ROW LEVEL SECURITY;
      ALTER TABLE api_rate_limits ENABLE ROW LEVEL SECURITY;
      ALTER TABLE contact_verifications ENABLE ROW LEVEL SECURITY;
      ALTER TABLE revoked_tokens ENABLE ROW LEVEL SECURITY;

      -- Sincronização bidirecional segura de deleção entre atendente e users (protegida contra recursão)
      CREATE OR REPLACE FUNCTION trg_sync_delete_atendente_to_user()
      RETURNS TRIGGER AS $$
      BEGIN
        IF pg_trigger_depth() > 1 THEN
          RETURN OLD;
        END IF;
        DELETE FROM users WHERE LOWER(email) = LOWER(OLD.email);
        RETURN OLD;
      END;
      $$ LANGUAGE plpgsql;

      DROP TRIGGER IF EXISTS trg_delete_atendente_sync ON atendente;
      CREATE TRIGGER trg_delete_atendente_sync
      AFTER DELETE ON atendente
      FOR EACH ROW
      EXECUTE FUNCTION trg_sync_delete_atendente_to_user();

      CREATE OR REPLACE FUNCTION trg_sync_delete_user_to_atendente()
      RETURNS TRIGGER AS $$
      BEGIN
        IF pg_trigger_depth() > 1 THEN
          RETURN OLD;
        END IF;
        DELETE FROM atendente WHERE user_id = OLD.id OR LOWER(email) = LOWER(OLD.email);
        RETURN OLD;
      END;
      $$ LANGUAGE plpgsql;

      DROP TRIGGER IF EXISTS trg_delete_user_sync ON users;
      CREATE TRIGGER trg_delete_user_sync
      AFTER DELETE ON users
      FOR EACH ROW
      EXECUTE FUNCTION trg_sync_delete_user_to_atendente();
    `);
  }

  public getPool(): IDbPool | null {
    return this.pool ? { query: <T = unknown>(sql: string, params?: any[]) => this.query<T>(sql, params) } : null;
  }

  public isAvailable(): boolean {
    return this.isConnected && this.pool !== null;
  }

  public async query<T = unknown>(sql: string, params?: any[]): Promise<IDbResult<T>> {
    if (this.pool && this.isConnected) {
      const result = await this.pool.query(sql, params);
      return {
        rows: result.rows.map((row) => row as unknown as T),
        rowCount: result.rowCount,
      };
    }
    throw new Error('PostgreSQL indisponível. A conexão deve ser estabelecida antes de executar consultas.');
  }

  public async transaction<T>(work: (transaction: IDbTransaction) => Promise<T>): Promise<T> {
    if (!this.pool || !this.isConnected) {
      throw new Error('PostgreSQL indisponível. A conexão deve ser estabelecida antes de executar transações.');
    }
    const client = await this.pool.connect();
    const transaction: IDbTransaction = {
      query: async <R = unknown>(sql: string, params?: any[]) => {
        const result = await client.query(sql, params);
        return { rows: result.rows.map((row) => row as R), rowCount: result.rowCount };
      },
      commit: async () => { await client.query('COMMIT'); },
      rollback: async () => { await client.query('ROLLBACK'); },
    };
    try {
      await client.query('BEGIN');
      const result = await work(transaction);
      await transaction.commit();
      return result;
    } catch (error) {
      await transaction.rollback();
      throw error;
    } finally {
      client.release();
    }
  }
}

export { DatabaseConnection };
export const db = DatabaseConnection.getInstance();
