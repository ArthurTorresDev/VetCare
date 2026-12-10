import { AuthResponse, LoginDTO, PublicUser, RegisterUserDTO, RegistrationResponse } from '@vetcare/shared';
import { API_URL } from '../config/constants';

const TOKEN_KEY = 'vetcare_auth_token';
const USER_KEY = 'vetcare_auth_user';

/**
 * Wrapper global de fetch com injeção automática do token de autorização.
 *
 * Quando o backend retorna 401, extrai o código do motivo da invalidação,
 * limpa as credenciais locais e notifica a aplicação via evento `auth:session-invalidated`
 * para exibição de alerta explicativo de encerramento de sessão.
 */
export async function apiFetch(url: string, options: RequestInit = {}): Promise<Response> {
  const token = getStoredToken();
  let res: Response;
  try {
    res = await fetch(url, {
      ...options,
      headers: {
        ...(options.headers ?? {}),
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
    });
  } catch (error) {
    if (error instanceof TypeError) {
      throw new Error(
        'Não foi possível conectar à API do VetCare. Verifique se o servidor está iniciado e tente novamente.',
      );
    }
    throw error;
  }

  if (res.status === 401) {
    let errorCode = 'GENERIC';
    let errorMessage = '';

    try {
      const cloned = res.clone();
      const body = await cloned.json();
      if (body?.code) errorCode = body.code;
      if (body?.error) errorMessage = body.error;
    } catch {
      // Ignora erro de parsing em respostas não-JSON
    }

    clearStoredAuth();

    if (typeof window !== 'undefined') {
      window.dispatchEvent(
        new CustomEvent('auth:session-invalidated', {
          detail: { code: errorCode, message: errorMessage },
        }),
      );
      window.dispatchEvent(new Event('auth:logout'));
    }
  }

  return res;
}

export function getStoredToken(): string | null {
  if (typeof window === 'undefined') return null;
  return localStorage.getItem(TOKEN_KEY);
}

export function getStoredUser(): PublicUser | null {
  if (typeof window === 'undefined') return null;
  const userJson = localStorage.getItem(USER_KEY);
  if (!userJson) return null;
  try {
    return JSON.parse(userJson);
  } catch {
    return null;
  }
}

export function setStoredAuth(token: string, user: PublicUser): void {
  if (typeof window === 'undefined') return;
  localStorage.setItem(TOKEN_KEY, token);
  localStorage.setItem(USER_KEY, JSON.stringify(user));
}

export function clearStoredAuth(): void {
  if (typeof window === 'undefined') return;
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(USER_KEY);
}

export async function loginUser(dto: LoginDTO): Promise<AuthResponse> {
  const res = await apiFetch(`${API_URL}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(dto),
  });

  const data = await res.json();
  if (!res.ok) {
    const error: Error & { code?: string } = new Error(data.error || 'Credenciais inválidas.');
    if (data.code) error.code = data.code;
    throw error;
  }

  setStoredAuth(data.token, data.user);
  return data;
}

export async function registerUser(dto: RegisterUserDTO): Promise<RegistrationResponse> {
  const res = await apiFetch(`${API_URL}/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(dto),
  });

  const data = await res.json();
  if (!res.ok) {
    const errorMsg = data.details?.length ? data.details.join(', ') : data.error || 'Erro no cadastro.';
    throw new Error(errorMsg);
  }

  if (!data.verificationRequired) setStoredAuth(data.token, data.user);
  return data;
}

export async function verifyEmail(email: string, code: string): Promise<AuthResponse> {
  const res = await apiFetch(`${API_URL}/auth/verify-email`, {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, code }),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Código inválido ou expirado.');
  setStoredAuth(data.token, data.user);
  return data;
}

export async function resendEmailVerification(email: string): Promise<void> {
  const res = await apiFetch(`${API_URL}/auth/verify-email/resend`, {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email }),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Não foi possível solicitar outro código.');
}

export async function logoutUser(): Promise<void> {
  const token = getStoredToken();
  clearStoredAuth();
  if (token) {
    try {
      await apiFetch(`${API_URL}/auth/logout`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
      });
    } catch (err) {
      console.warn('[Logout API Warning]', err);
    }
  }
}

export async function fetchCurrentUser(): Promise<PublicUser> {
  const token = getStoredToken();
  if (!token) throw new Error('Não autenticado');

  // Usa apiFetch: 401 dispara auth:logout automaticamente
  const res = await apiFetch(`${API_URL}/users/me`);

  if (!res.ok) {
    // clearStoredAuth já foi chamado pelo apiFetch em caso de 401
    throw new Error('Sessão expirada ou usuário não encontrado');
  }

  const user = await res.json();
  if (typeof window !== 'undefined') {
    localStorage.setItem(USER_KEY, JSON.stringify(user));
  }
  return user;
}

export async function updateCurrentUser(data: { name?: string; email?: string; phone?: string }): Promise<PublicUser> {
  const token = getStoredToken();
  if (!token) throw new Error('Não autenticado');

  // Usa apiFetch: 401 dispara auth:logout automaticamente
  const res = await apiFetch(`${API_URL}/users/me`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });

  const updated = await res.json();
  if (!res.ok) {
    throw new Error(updated.error || 'Erro ao atualizar dados do perfil');
  }

  if (typeof window !== 'undefined') {
    localStorage.setItem(USER_KEY, JSON.stringify(updated));
  }
  return updated;
}

export async function changeUserPassword(data: { currentPassword: string; newPassword: string }): Promise<void> {
  const res = await apiFetch(`${API_URL}/users/me/password`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });

  if (!res.ok) {
    const errorData = await res.json().catch(() => ({}));
    throw new Error(errorData.error || 'Erro ao alterar senha');
  }

  // Notificar imediatamente que a senha foi alterada e a sessão deve ser renovada
  clearStoredAuth();
  if (typeof window !== 'undefined') {
    window.dispatchEvent(
      new CustomEvent('auth:session-invalidated', {
        detail: {
          code: 'CREDENTIALS_CHANGED',
          message: 'Sua senha foi alterada com sucesso. Faça login novamente com a nova senha.',
        },
      }),
    );
  }
}

/**
 * Busca a foto de perfil (base64) do usuário autenticado.
 */
export async function fetchFotoPerfil(): Promise<string | null> {
  const res = await apiFetch(`${API_URL}/users/me/foto`);
  if (!res.ok) return null;
  const data = await res.json();
  return data.fotoPerfil ?? null;
}

/**
 * Salva a foto de perfil (base64 data URI) do usuário autenticado.
 * Passa null para remover a foto.
 */
export async function saveFotoPerfil(fotoPerfil: string | null): Promise<string | null> {
  const res = await apiFetch(`${API_URL}/users/me/foto`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ fotoPerfil }),
  });

  if (!res.ok) {
    const errorData = await res.json().catch(() => ({}));
    throw new Error(errorData.error || 'Erro ao salvar foto de perfil');
  }

  const data = await res.json();
  return data.fotoPerfil ?? null;
}
