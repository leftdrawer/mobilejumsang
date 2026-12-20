import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const source = readFileSync(new URL('../sw.js', import.meta.url), 'utf8');
const scope = 'https://example.test/mobilejumsang/';

function worker(fresh = 'new') {
  const events = {};
  const removed = [], notices = [], saved = [];
  const cache = {
    match: async () => new Response('old'),
    put: async (key, response) => saved.push([key, await response.text()]),
    keys: async () => [],
  };
  const tabs = [scope, scope + 'index.html?debug', scope + '../other/', scope.slice(0, -1) + '-preview/'];
  const clients = tabs.map((url, id) => ({
    id: String(id), url: new URL(url).href,
    postMessage: msg => notices.push([id, msg.type]),
  }));
  const self = {
    registration: { scope },
    clients: { matchAll: async () => clients, claim: async () => {} },
    addEventListener: (name, handler) => { events[name] = handler; },
  };
  const caches = {
    open: async () => cache,
    delete: async name => removed.push(name),
  };
  const sandbox = {
    self, caches, crypto, URL, Request, location: new URL(scope), setTimeout,
    fetch: async () => new Response(fresh),
  };
  vm.runInNewContext(source, sandbox, { filename: 'sw.js' });

  async function navigate(url) {
    const work = [];
    let response;
    events.fetch({
      request: { url, method: 'GET', mode: 'navigate' },
      resultingClientId: '0',
      respondWith: promise => { response = promise; },
      waitUntil: promise => work.push(promise),
    });
    await Promise.all(work);
    return response;
  }
  return { events, caches, removed, notices, saved, navigate };
}

test('활성화 시 구판만 정리하고 현재 버전과 다른 앱 캐시를 보존한다', async () => {
  const { events, caches, removed } = worker();
  const app = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
  const current = app.match(/const APP_VERSION='([^']+)'/)[1];
  caches.keys = async () => [
    'hyudae-jeomsang-' + current, 'hyudae-jeomsang-1.3.29',
    'other-app-v1', 'hyudae-jeomsang-preview-1.0.0', 'hyudae-jeomsang-1.3.29-user',
  ];
  let pending;
  events.activate({ waitUntil: work => { pending = work; } });
  await pending;
  assert.deepEqual(removed, ['hyudae-jeomsang-1.3.29']);
});

test('새 문서를 저장하고 휴대점상 탭에만 갱신을 알린다', async () => {
  const { navigate, saved, notices } = worker();
  const response = await navigate(scope + '?debug');
  assert.equal(await response.text(), 'old');
  assert.deepEqual(saved, [[scope, 'new']]);
  assert.deepEqual(notices, [[0, 'hj-new-version'], [1, 'hj-new-version']]);
});

test('내용이 같은 문서는 갱신 알림을 보내지 않는다', async () => {
  const { navigate, notices } = worker('old');
  await navigate(scope);
  assert.deepEqual(notices, []);
});

test('같은 출처의 다른 앱 요청을 가로채거나 저장하지 않는다', async () => {
  const { navigate, saved, notices } = worker();
  const response = await navigate(new URL('../other/', scope).href);
  assert.equal(response, undefined);
  assert.deepEqual(saved, []);
  assert.deepEqual(notices, []);
});
