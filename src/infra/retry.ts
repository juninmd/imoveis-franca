const BASE_DELAY_MS = 500;
const MAX_DELAY_MS = 8000;
const MAX_RETRY_AFTER_MS = 10_000;
const JITTER_MS = 250;

// Os unicos 4xx que pedem para tentar de novo: timeout, "cedo demais" e limite de taxa.
const TRANSIENT_CLIENT_ERRORS = new Set([408, 425, 429]);

// Dominio que nao existe mais ou certificado que nao confere: outra tentativa em segundos da no mesmo.
const PERMANENT_NETWORK_ERRORS = new Set(['ENOTFOUND', 'CERT_HAS_EXPIRED', 'ERR_TLS_CERT_ALTNAME_INVALID']);

const responseOf = (error: any): { status?: number; headers?: Record<string, unknown> } => error?.response ?? {};

/** Sem resposta HTTP (timeout, conexao cortada, aba do Chromium, HTML incompleto) conta como passageiro. */
export const isTransient = (error: any): boolean => {
  if (PERMANENT_NETWORK_ERRORS.has(error?.code)) {
    return false;
  }
  const { status } = responseOf(error);
  return !status || status >= 500 || TRANSIENT_CLIENT_ERRORS.has(status);
};

/** `Retry-After` vem em segundos ou como data HTTP. */
const retryAfterMs = (error: unknown, now: number): number | undefined => {
  const raw = responseOf(error).headers?.['retry-after'];
  if (typeof raw !== 'string' || raw.trim() === '') {
    return undefined;
  }
  const seconds = Number(raw);
  const ms = Number.isFinite(seconds) ? seconds * 1000 : Date.parse(raw) - now;
  return ms >= 0 ? Math.min(ms, MAX_RETRY_AFTER_MS) : undefined;
};

/** Pausa antes da tentativa `attempt + 1`: o que o site pediu, com teto, ou 0,5 s, 1 s, 2 s. O jitter evita
 *  que as 5 paginas em paralelo voltem todas no mesmo instante. */
export const retryDelayMs = (attempt: number, error?: unknown, random = Math.random, now = Date.now()): number =>
  (retryAfterMs(error, now) ?? Math.min(BASE_DELAY_MS * 2 ** attempt, MAX_DELAY_MS)) + Math.round(random() * JITTER_MS);

export const sleep = (ms: number): Promise<void> => new Promise(resolve => setTimeout(resolve, ms));
