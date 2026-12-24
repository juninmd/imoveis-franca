import axios from 'axios';
import { getImoveis } from '../src/imoveis';
import { isTransient, retryDelayMs } from '../src/infra/retry';
import { BaseQueryParams, Site } from '../src/types';

const http = (status: number, headers: Record<string, unknown> = {}) =>
  Object.assign(new Error(`Request failed with status code ${status}`), { response: { status, headers } });
const network = (code: string) => Object.assign(new Error(code), { code });

describe('isTransient', () => {
  it.each([400, 401, 403, 404, 410])('desiste do HTTP %i', status => expect(isTransient(http(status))).toBe(false));
  it.each([408, 425, 429, 500, 502, 503])('tenta de novo no HTTP %i', status => expect(isTransient(http(status))).toBe(true));
  it.each(['ENOTFOUND', 'CERT_HAS_EXPIRED', 'ERR_TLS_CERT_ALTNAME_INVALID'])('desiste de %s', code => expect(isTransient(network(code))).toBe(false));
  it.each(['ECONNRESET', 'ECONNABORTED', 'ETIMEDOUT', 'EAI_AGAIN'])('tenta de novo em %s', code => expect(isTransient(network(code))).toBe(true));
  it('trata erro sem resposta HTTP como passageiro', () => {
    expect(isTransient(new Error('Html content not found or driver not supported'))).toBe(true);
    expect(isTransient(undefined)).toBe(true);
  });
});

describe('retryDelayMs', () => {
  const now = Date.parse('2026-12-24T12:00:00Z');
  const delay = (attempt: number, retryAfter?: unknown) =>
    retryDelayMs(attempt, http(429, retryAfter === undefined ? {} : { 'retry-after': retryAfter }), () => 0, now);

  it('dobra a cada tentativa, com teto', () => {
    expect([0, 1, 2, 9].map(attempt => delay(attempt))).toEqual([500, 1000, 2000, 8000]);
  });

  it('espalha as tentativas com jitter', () => {
    expect(retryDelayMs(0, undefined, () => 1)).toBe(750);
    expect(retryDelayMs(0)).toBeGreaterThanOrEqual(500);
  });

  it('respeita Retry-After em segundos ou data, com teto de 10 s', () => {
    expect(delay(0, '2')).toBe(2000);
    expect(delay(0, 'Thu, 24 Dec 2026 12:00:03 GMT')).toBe(3000);
    expect(delay(0, '3600')).toBe(10_000);
  });

  it.each(['', 'logo', '-5', 'Thu, 24 Dec 2026 11:00:00 GMT', 7])('ignora Retry-After sem sentido (%s)', value => {
    expect(delay(0, value)).toBe(500);
  });
});

describe('getImoveis', () => {
  const site = {
    name: 'exemplo', driver: 'axios', enabled: true, url: 'https://exemplo.test', itemsPerPage: 10,
    getPaginateParams: () => ({}), adapter: async () => ({ imoveis: [{ titulo: 'Casa' }], qtd: 1 }),
  } as unknown as Site;
  let get: jest.SpyInstance;
  let waits: number[];

  beforeEach(() => {
    waits = [];
    get = jest.spyOn(axios, 'get');
    jest.spyOn(console, 'error').mockImplementation(() => undefined);
    jest.spyOn(Math, 'random').mockReturnValue(0);
    jest.spyOn(global, 'setTimeout').mockImplementation(((done: () => void, ms: number) => {
      waits.push(ms);
      done();
      return 0;
    }) as unknown as typeof setTimeout);
  });
  afterEach(() => jest.restoreAllMocks());

  const run = () => getImoveis(site, undefined, {} as BaseQueryParams, 1);

  it('faz uma requisição só quando o site responde 404', async () => {
    get.mockRejectedValue(http(404));
    expect(await run()).toEqual({ imoveis: [], qtd: 0, page: 1 });
    expect(get).toHaveBeenCalledTimes(1);
    expect(waits).toEqual([]);
  });

  it('insiste no 503 com pausas crescentes e depois desiste', async () => {
    get.mockRejectedValue(http(503));
    expect((await run()).imoveis).toEqual([]);
    expect(get).toHaveBeenCalledTimes(4);
    expect(waits).toEqual([500, 1000, 2000]);
  });

  it('espera o que o 429 pediu e recupera a página', async () => {
    get.mockRejectedValueOnce(http(429, { 'retry-after': '2' })).mockResolvedValue({ data: '<html></html>' });
    expect((await run()).imoveis).toHaveLength(1);
    expect(waits).toEqual([2000]);
  });
});
