jest.mock('puppeteer-extra', () => ({ __esModule: true, default: { use: jest.fn(), launch: jest.fn() } }));
jest.mock('puppeteer-extra-plugin-stealth', () => jest.fn());

import browser from '../src/infra/browser';

describe('BrowserSingleton.getInstance', () => {
  it('devolve a instância já criada nas chamadas seguintes', () => {
    const Singleton = (browser as any).constructor;
    expect(Singleton.getInstance()).toBe(browser);
  });
});
