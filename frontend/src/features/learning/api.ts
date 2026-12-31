export class ApiError extends Error {
  readonly status: number;
  readonly code: string | undefined;

  constructor(message: string, status: number, code: string | undefined) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

export function apiAccessMessage(error: unknown) {
  if (!(error instanceof ApiError)) return undefined;
  if (error.status === 401) return 'Acesso requerido. Use o acesso pessoal se o navegador solicitar autenticação e tente novamente.';
  if (error.status === 403) return 'Acesso recusado. Verifique se o acesso pessoal tem permissão para abrir este conteúdo.';
}

export async function request<T>(
  path: string, validate: (value: unknown) => value is T,
  signal: AbortSignal, body?: unknown,
): Promise<T> {
  const response = await fetch(`/api/v1${path}`, {
    signal,
    method: body === undefined ? 'GET' : 'POST',
    headers: body === undefined ? { Accept: 'application/json' }
      : { Accept: 'application/json', 'Content-Type': 'application/json' },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  });
  const data: unknown = await response.json().catch(() => null);
  if (!response.ok) {
    const message = typeof data === 'object' && data !== null && 'message' in data
      && typeof data.message === 'string' ? data.message : `A API respondeu com HTTP ${response.status}.`;
    const code = typeof data === 'object' && data !== null && 'code' in data && typeof data.code === 'string'
      ? data.code : undefined;
    throw new ApiError(message, response.status, code);
  }
  if (!validate(data)) throw new Error('O conteúdo recebido tem um formato inesperado.');
  return data;
}
