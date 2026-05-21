import { ProxyAgent } from 'undici';

let _dispatcher = undefined;

async function detectProxy() {
  const envProxy = process.env.HTTPS_PROXY || process.env.https_proxy
    || process.env.HTTP_PROXY || process.env.http_proxy;
  if (envProxy) return envProxy;

  const commonProxies = [
    'http://127.0.0.1:7890',
    'http://127.0.0.1:7891',
    'http://127.0.0.1:1080',
    'http://127.0.0.1:1087',
    'http://127.0.0.1:8080',
  ];

  for (const proxy of commonProxies) {
    try {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 2000);
      const resp = await fetch('https://www.google.com/generate_204', {
        signal: controller.signal,
        dispatcher: new ProxyAgent(proxy),
      });
      clearTimeout(timeout);
      if (resp.ok || resp.status === 204) {
        console.log(`  🔌 Auto-detected proxy: ${proxy}`);
        return proxy;
      }
    } catch {
      continue;
    }
  }

  return null;
}

export async function getDispatcher() {
  if (_dispatcher !== undefined) return _dispatcher;

  const proxyUrl = await detectProxy();
  if (proxyUrl) {
    _dispatcher = new ProxyAgent(proxyUrl);
  } else {
    _dispatcher = null;
  }
  return _dispatcher;
}

export async function httpFetch(url, options = {}) {
  const dispatcher = await getDispatcher();
  const fetchOptions = { ...options };
  if (dispatcher) {
    fetchOptions.dispatcher = dispatcher;
  }
  return fetch(url, fetchOptions);
}
