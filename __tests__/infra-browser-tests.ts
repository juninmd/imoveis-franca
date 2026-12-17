jest.mock('puppeteer-extra', () => {
  return {
    __esModule: true,
    default: {
      use: jest.fn(),
      launch: jest.fn(),
    }
  };
});

jest.mock('puppeteer-extra-plugin-stealth', () => () => 'stealth-plugin');

/* eslint-disable @typescript-eslint/no-require-imports */
describe('BrowserSingleton', () => {
  let mockBrowser: any;
  let mockPage: any;
  let mockRequest: any;
  let BrowserSingleton: any;
  let puppeteerExtra: any;

  beforeEach(() => {
    jest.resetModules();
    jest.clearAllMocks();

    // Re-import mocks and module under test to ensure fresh state
    puppeteerExtra = require('puppeteer-extra').default;
    BrowserSingleton = require('../src/infra/browser').default;

    mockRequest = {
      method: jest.fn(),
      url: jest.fn(),
      abort: jest.fn(),
      continue: jest.fn(),
    };

    mockPage = {
      setRequestInterception: jest.fn(),
      on: jest.fn(),
    };

    mockBrowser = {
      newPage: jest.fn().mockResolvedValue(mockPage),
    };

    // Configure the specific mock instance used in this run
    (puppeteerExtra.launch as jest.Mock).mockResolvedValue(mockBrowser);
  });

  it('should be a singleton instance (module caching)', () => {
    // In Node, singleton via module export relies on require cache.
    // Since we are inside one test, subsequent requires (without reset) should match.
    const instance2 = require('../src/infra/browser').default;
    expect(BrowserSingleton).toBe(instance2);
  });

  it('should launch browser if not initialized', async () => {
    await BrowserSingleton.getBrowser();
    expect(puppeteerExtra.launch).toHaveBeenCalledTimes(1);
    expect(puppeteerExtra.launch).toHaveBeenCalledWith();

    // Call again, should not launch again (because instance persists state)
    await BrowserSingleton.getBrowser();
    expect(puppeteerExtra.launch).toHaveBeenCalledTimes(1);
  });

  it('should launch only one browser when getBrowser is called concurrently', async () => {
    // Warm-up runs many sites in parallel; each extra launch leaked a Chromium process.
    const [first, second] = await Promise.all([
      BrowserSingleton.getBrowser(),
      BrowserSingleton.getBrowser(),
    ]);
    expect(puppeteerExtra.launch).toHaveBeenCalledTimes(1);
    expect(first).toBe(second);
  });

  it('should retry the launch after a failed attempt', async () => {
    (puppeteerExtra.launch as jest.Mock).mockRejectedValueOnce(new Error('spawn failed'));
    await expect(BrowserSingleton.getBrowser()).rejects.toThrow('spawn failed');
    await expect(BrowserSingleton.getBrowser()).resolves.toBe(mockBrowser);
    expect(puppeteerExtra.launch).toHaveBeenCalledTimes(2);
  });

  it('should create a new page with request interception', async () => {
    const page = await BrowserSingleton.getNewPage();
    expect(mockBrowser.newPage).toHaveBeenCalled();
    expect(page.setRequestInterception).toHaveBeenCalledWith(true);
    expect(page.on).toHaveBeenCalledWith('request', expect.any(Function));
  });

  it('should intercept requests correctly', async () => {
    // Capture the request handler
    let requestHandler: ((req: any) => void) | undefined;
    mockPage.on.mockImplementation((event: any, handler: any) => {
      if (event === 'request') requestHandler = handler;
    });

    await BrowserSingleton.getNewPage();
    expect(requestHandler).toBeDefined();

    // Test case 1: Non-GET request -> Abort
    mockRequest.method.mockReturnValue('POST');
    requestHandler!(mockRequest);
    expect(mockRequest.abort).toHaveBeenCalled();

    // Test case 2: Image/Asset request -> Abort
    mockRequest.method.mockReturnValue('GET');
    mockRequest.url.mockReturnValue('http://example.com/image.png');
    requestHandler!(mockRequest);
    expect(mockRequest.abort).toHaveBeenCalledTimes(2);

    // Test case 3: Valid GET request -> Continue
    mockRequest.method.mockReturnValue('GET');
    mockRequest.url.mockReturnValue('http://example.com/page');
    requestHandler!(mockRequest);
    expect(mockRequest.continue).toHaveBeenCalled();
  });
});

describe('BrowserSingleton.close', () => {
  it('fecha o Chromium e permite relançar depois', async () => {
    jest.resetModules();
    const puppeteerExtra = require('puppeteer-extra').default;
    const BrowserSingleton = require('../src/infra/browser').default;

    const close = jest.fn().mockResolvedValue(undefined);
    (puppeteerExtra.launch as jest.Mock).mockResolvedValue({ newPage: jest.fn(), close });

    await BrowserSingleton.getBrowser();
    await BrowserSingleton.close();
    expect(close).toHaveBeenCalledTimes(1);

    // Um SIGTERM sem browser aberto não pode estourar.
    await BrowserSingleton.close();
    expect(close).toHaveBeenCalledTimes(1);

    // E o singleton volta a lançar um browser novo se ainda for usado.
    await BrowserSingleton.getBrowser();
    expect(puppeteerExtra.launch).toHaveBeenCalledTimes(2);
  });
});

describe('BrowserSingleton.recycle', () => {
  it('troca o browser para novos usos e fecha o antigo so depois do prazo', async () => {
    jest.useFakeTimers();
    jest.resetModules();
    const puppeteerExtra = require('puppeteer-extra').default;
    const BrowserSingleton = require('../src/infra/browser').default;

    const close = jest.fn().mockRejectedValue(new Error('ja fechado'));
    (puppeteerExtra.launch as jest.Mock).mockResolvedValue({ newPage: jest.fn(), close });

    BrowserSingleton.recycle(); // sem browser aberto nao faz nada
    await BrowserSingleton.getBrowser();
    BrowserSingleton.recycle(1000);
    expect(close).not.toHaveBeenCalled();

    await BrowserSingleton.getBrowser();
    expect(puppeteerExtra.launch).toHaveBeenCalledTimes(2);

    jest.advanceTimersByTime(1000);
    expect(close).toHaveBeenCalledTimes(1);
    jest.useRealTimers();
  });
});
