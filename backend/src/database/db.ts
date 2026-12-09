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
      sslConfig = { rejectUnauthorized: false };
    }

    const pool = new Pool({
      connectionString: databaseUrl,
      ssl: sslConfig,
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
        last_login_at TIMESTAMPTZ,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        CONSTRAINT chk_users_email_lowercase CHECK (email = LOWER(email))
      );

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
        instructions TEXT,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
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
        sent_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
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
      ALTER TABLE atendente ADD COLUMN IF NOT EXISTS user_id UUID REFERENCES users(id) ON DELETE CASCADE;
      ALTER TABLE atendimento ADD COLUMN IF NOT EXISTS user_id UUID REFERENCES users(id) ON DELETE CASCADE;
      ALTER TABLE atendimento ADD COLUMN IF NOT EXISTS appointment_id VARCHAR(64);

      ALTER TABLE appointments ALTER COLUMN user_id DROP NOT NULL;
      ALTER TABLE appointments ADD COLUMN IF NOT EXISTS google_sync_status VARCHAR(30) DEFAULT 'SYNCED';
      ALTER TABLE clinic_services ALTER COLUMN user_id DROP NOT NULL;

      -- Migração idempotente: coluna de foto de perfil em base64
      ALTER TABLE atendente ADD COLUMN IF NOT EXISTS foto_perfil TEXT;

      -- Preservação segura: vincula atendentes pré-existentes aos seus respectivos usuários
      UPDATE atendente a
      SET user_id = u.id
      FROM users u
      WHERE LOWER(a.email) = LOWER(u.email)
        AND a.user_id IS NULL;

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

      -- Habilitar Row Level Security (RLS) em todas as tabelas com escopo por usuário
      ALTER TABLE users ENABLE ROW LEVEL SECURITY;
      ALTER TABLE cliente ENABLE ROW LEVEL SECURITY;
      ALTER TABLE pet ENABLE ROW LEVEL SECURITY;
      ALTER TABLE veterinario ENABLE ROW LEVEL SECURITY;
      ALTER TABLE atendente ENABLE ROW LEVEL SECURITY;
      ALTER TABLE atendimento ENABLE ROW LEVEL SECURITY;
      ALTER TABLE appointments ENABLE ROW LEVEL SECURITY;
      ALTER TABLE clinic_services ENABLE ROW LEVEL SECURITY;

      -- Sincronização bidirecional de deleção entre atendente e users
      CREATE OR REPLACE FUNCTION trg_sync_delete_atendente_to_user()
      RETURNS TRIGGER AS $$
      BEGIN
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
}

export { DatabaseConnection };
export const db = DatabaseConnection.getInstance();
