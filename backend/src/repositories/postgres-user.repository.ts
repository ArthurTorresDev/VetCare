import type { User } from '@vetcare/shared';
import type {
  IUserRepository,
  CreateUserData,
  UpdateUserData,
} from './user.repository.interface.js';
import { db, type IDbPool } from '../database/db.js';

/**
 * Implementação do repositório de usuários para PostgreSQL.
 * Utiliza SQL estritamente parametrizado com placeholders ($1, $2, ...)
 * garantindo imunidade a ataques de SQL Injection.
 *
 * Esta estrutura está pronta para integração com o banco PostgreSQL
 * assim que o driver for inicializado.
 */
export class PostgresUserRepository implements IUserRepository {
  private pool: IDbPool | null;

  constructor(pool: IDbPool | null = null) {
    this.pool = pool;
  }

  private ensureConnected(): IDbPool {
    const pool = this.pool || db.getPool();
    if (!pool) {
      throw new Error(
        'Pool PostgreSQL não configurado. Defina a conexão com o banco em DATABASE_URL.',
      );
    }
    return pool;
  }

  public async findById(id: string): Promise<User | null> {
    const db = this.ensureConnected();
    const query = `
      SELECT u.id, u.name, u.email, u.password_hash AS "passwordHash",
             u.role, u.phone, u.is_active AS "isActive",
             u.created_at AS "createdAt", u.updated_at AS "updatedAt",
             u.last_login_at AS "lastLoginAt",
             a.foto_perfil AS "fotoPerfil"
      FROM users u
      LEFT JOIN atendente a ON a.user_id = u.id
      WHERE u.id = $1
        AND u.is_active = TRUE
        AND (
          (u.role = 'RECEPTIONIST' AND EXISTS (SELECT 1 FROM atendente a WHERE LOWER(a.email) = LOWER(u.email)))
          OR (u.role = 'VET' AND EXISTS (SELECT 1 FROM veterinario v WHERE LOWER(v.email) = LOWER(u.email)))
          OR (u.role IN ('ADMIN', 'CLIENT'))
        )
      LIMIT 1;
    `;
    const result = await db.query<User>(query, [id]);
    return result.rows[0] || null;
  }

  public async findByEmail(email: string): Promise<User | null> {
    const db = this.ensureConnected();
    const query = `
      SELECT u.id, u.name, u.email, u.password_hash AS "passwordHash",
             u.role, u.phone, u.is_active AS "isActive",
             u.created_at AS "createdAt", u.updated_at AS "updatedAt",
             u.last_login_at AS "lastLoginAt",
             a.foto_perfil AS "fotoPerfil"
      FROM users u
      LEFT JOIN atendente a ON a.user_id = u.id
      WHERE LOWER(u.email) = LOWER($1)
        AND u.is_active = TRUE
        AND (
          (u.role = 'RECEPTIONIST' AND EXISTS (SELECT 1 FROM atendente a WHERE LOWER(a.email) = LOWER(u.email)))
          OR (u.role = 'VET' AND EXISTS (SELECT 1 FROM veterinario v WHERE LOWER(v.email) = LOWER(u.email)))
          OR (u.role IN ('ADMIN', 'CLIENT'))
        )
      LIMIT 1;
    `;
    const result = await db.query<User>(query, [email.trim()]);
    return result.rows[0] || null;
  }

  public async create(data: CreateUserData): Promise<User> {
    const db = this.ensureConnected();
    const query = `
      WITH inserted_user AS (
        INSERT INTO users (name, email, password_hash, role, phone, is_active)
        VALUES ($1, LOWER($2), $3, $4, $5, $6)
        RETURNING id, name, email, password_hash AS "passwordHash",
                  role, phone, is_active AS "isActive",
                  created_at AS "createdAt", updated_at AS "updatedAt",
                  last_login_at AS "lastLoginAt"
      ),
      inserted_attendant AS (
        INSERT INTO atendente (user_id, nome, email, telefone)
        SELECT id, name, email, phone FROM inserted_user
        ON CONFLICT (email) DO UPDATE
        SET user_id = EXCLUDED.user_id, nome = EXCLUDED.nome, telefone = EXCLUDED.telefone
        RETURNING id
      )
      SELECT inserted_user.*
      FROM inserted_user CROSS JOIN inserted_attendant;
    `;
    const result = await db.query<User>(query, [
      data.name.trim(),
      data.email.trim(),
      data.passwordHash,
      data.role || 'CLIENT',
      data.phone || null,
      data.isActive !== undefined ? data.isActive : true,
    ]);
    return result.rows[0];
  }

  public async update(id: string, data: UpdateUserData): Promise<User | null> {
    const db = this.ensureConnected();
    const current = await this.findById(id);
    const oldEmail = current?.email;

    const updates: string[] = [];
    const params: unknown[] = [id];
    let paramIndex = 2;

    if (data.name !== undefined) {
      updates.push(`name = $${paramIndex++}`);
      params.push(data.name.trim());
    }
    if (data.email !== undefined) {
      updates.push(`email = LOWER($${paramIndex++})`);
      params.push(data.email.trim());
    }
    if (data.phone !== undefined) {
      updates.push(`phone = $${paramIndex++}`);
      params.push(data.phone);
    }
    if (data.passwordHash !== undefined) {
      updates.push(`password_hash = $${paramIndex++}`);
      params.push(data.passwordHash);
    }
    if (data.isActive !== undefined) {
      updates.push(`is_active = $${paramIndex++}`);
      params.push(data.isActive);
    }
    if (data.lastLoginAt !== undefined) {
      updates.push(`last_login_at = $${paramIndex++}`);
      params.push(data.lastLoginAt);
    }

    if (updates.length === 0) {
      return this.findById(id);
    }

    updates.push(`updated_at = NOW()`);

    const query = `
      UPDATE users
      SET ${updates.join(', ')}
      WHERE id = $1
      RETURNING id, name, email, password_hash AS "passwordHash",
                role, phone, is_active AS "isActive",
                created_at AS "createdAt", updated_at AS "updatedAt",
                last_login_at AS "lastLoginAt";
    `;

    const result = await db.query<User>(query, params);
    const updatedUser = result.rows[0] || null;

    // Propaga nome, e-mail e telefone para as tabelas de domínio correspondentes
    if (updatedUser) {
      // 1. Sincroniza tabela atendente por user_id OU por e-mail anterior/atual
      const updateAtendenteResult = await db.query(
        `UPDATE atendente
         SET nome = $2,
             email = LOWER($3),
             telefone = COALESCE($4, telefone),
             user_id = $1
         WHERE user_id = $1
            OR LOWER(email) = LOWER($3)
            OR LOWER(email) = LOWER($5);`,
        [
          id,
          updatedUser.name,
          updatedUser.email,
          data.phone !== undefined ? data.phone : null,
          oldEmail || updatedUser.email,
        ],
      );

      // Se for atendente/admin e ainda não existia registro em atendente, insere para garantir integridade
      if (
        (updateAtendenteResult.rowCount ?? 0) === 0 &&
        (updatedUser.role === 'RECEPTIONIST' || updatedUser.role === 'ADMIN')
      ) {
        await db.query(
          `INSERT INTO atendente (user_id, nome, email, telefone)
           VALUES ($1, $2, LOWER($3), $4)
           ON CONFLICT (email) DO UPDATE
           SET user_id = EXCLUDED.user_id, nome = EXCLUDED.nome, telefone = EXCLUDED.telefone;`,
          [id, updatedUser.name, updatedUser.email, data.phone || null],
        );
      }

      // 2. Se for veterinário, sincroniza também na tabela veterinario
      if (updatedUser.role === 'VET') {
        await db.query(
          `UPDATE veterinario
           SET nome = $2,
               email = LOWER($3),
               telefone = COALESCE($4, telefone),
               user_id = $1
           WHERE user_id = $1
              OR LOWER(email) = LOWER($3)
              OR LOWER(email) = LOWER($5);`,
          [
            id,
            updatedUser.name,
            updatedUser.email,
            data.phone !== undefined ? data.phone : null,
            oldEmail || updatedUser.email,
          ],
        );
      }
    }

    return updatedUser;
  }

  public async delete(id: string): Promise<boolean> {
    const db = this.ensureConnected();
    const userRes = await db.query<{ email: string }>(`SELECT email FROM users WHERE id = $1`, [id]);
    if (userRes.rows.length === 0) return false;
    const email = userRes.rows[0].email;
    await db.query(`DELETE FROM atendente WHERE user_id = $1 OR LOWER(email) = LOWER($2);`, [id, email]);
    await db.query(`DELETE FROM cliente WHERE user_id = $1;`, [id]);
    await db.query(`DELETE FROM pet WHERE user_id = $1;`, [id]);
    await db.query(`DELETE FROM veterinario WHERE user_id = $1;`, [id]);
    await db.query(`DELETE FROM atendimento WHERE user_id = $1;`, [id]);
    await db.query(`DELETE FROM appointments WHERE user_id = $1;`, [id]);
    await db.query(`DELETE FROM clinic_services WHERE user_id = $1;`, [id]);
    const result = await db.query<{ id: string }>(`DELETE FROM users WHERE id = $1 RETURNING id;`, [id]);
    return result.rows.length > 0;
  }

  public async findAll(): Promise<User[]> {
    const db = this.ensureConnected();
    const query = `
      SELECT id, name, email, password_hash AS "passwordHash",
             role, phone, is_active AS "isActive",
             created_at AS "createdAt", updated_at AS "updatedAt",
             last_login_at AS "lastLoginAt"
      FROM users
      ORDER BY created_at DESC;
    `;
    const result = await db.query<User>(query);
    return result.rows;
  }

  public async count(): Promise<number> {
    const db = this.ensureConnected();
    const query = `SELECT COUNT(*)::int AS count FROM users;`;
    const result = await db.query<{ count: number }>(query);
    return result.rows[0]?.count || 0;
  }

  /**
   * Atualiza a foto de perfil (base64) do atendente vinculado ao usuário.
   * Armazenada na tabela `atendente.foto_perfil` (TEXT).
   */
  public async updateFotoPerfil(userId: string, fotoPerfil: string | null): Promise<void> {
    const db = this.ensureConnected();
    await db.query(
      `UPDATE atendente SET foto_perfil = $1 WHERE user_id = $2;`,
      [fotoPerfil, userId],
    );
  }

  /**
   * Busca somente a foto de perfil do atendente vinculado ao usuário.
   */
  public async getFotoPerfil(userId: string): Promise<string | null> {
    const db = this.ensureConnected();
    const result = await db.query<{ foto_perfil: string | null }>(
      `SELECT foto_perfil FROM atendente WHERE user_id = $1 LIMIT 1;`,
      [userId],
    );
    return result.rows[0]?.foto_perfil ?? null;
  }
}
