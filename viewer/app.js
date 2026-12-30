let viewerLogoObjectUrl = null;
let viewerLogoVersion = 0;
const CONFIG = window.TAGCHECK_VIEWER_CONFIG;
const app = document.getElementById('app');
const backButton = document.getElementById('backButton');
const installButton = document.getElementById('installButton');

const state = {
  screen: 'home',
  authToken: sessionStorage.getItem(CONFIG.STORAGE_KEYS.authToken) || '',
  identity: null,
  pendingPassword: sessionStorage.getItem(CONFIG.STORAGE_KEYS.authToken + '.password_change') || '',
  pendingSelection: null,
  sessionVersion: 0,
  currentItem: null,
  deferredPrompt: null,
  scanner: null,
  apiReachable: null,
  currentNotice: '',
};

function syncViewerIdentity() {
  document.querySelector('.topbar-actions').classList.toggle('hidden', !!state.pendingPassword);
  refreshViewerLogo();
  document.getElementById('authButton').textContent = state.authToken ? tcL('Sair') : tcL('Entrar');
  document.getElementById('activeCompany').textContent = state.identity
    ? tcF`Empresa: ${state.identity.company_name}`
    : state.authToken ? tcL('Verificando sessão…') : tcL('Consulta pública');
}

function clearViewerSession() {
  state.pendingPassword = '';
  sessionStorage.removeItem(CONFIG.STORAGE_KEYS.authToken + '.password_change');
  state.sessionVersion += 1;
  state.authToken = '';
  state.identity = null;
  state.pendingSelection = null;
  state.currentItem = null;
  sessionStorage.removeItem(CONFIG.STORAGE_KEYS.authToken);
  syncViewerIdentity();
}

function logoutViewer() {
  destroyScanner();
  clearViewerSession();
  renderHome();
}

async function viewerAuthRequest(path, data, token = '') {
  const version = state.sessionVersion;
  const response = await fetchWithTimeout(`${CONFIG.API_BASE_URL.replace(/\/$/, '')}${path}`, {
    method: data ? 'POST' : 'GET',
    headers: {Accept: 'application/json', 'Content-Type': 'application/json',
      ...(token ? {Authorization: `Bearer ${token}`} : {})},
    ...(data ? {body: JSON.stringify(data)} : {})
  });
  if (!response.ok) {
    const error = await response.json().catch(() => ({}));
    throw new Error(path === '/auth/change-password' && typeof error.detail === 'string'
      ? error.detail : tcL('Não foi possível concluir. Verifique as credenciais e os campos informados.'));
  }
  const result = await response.json();
  if (version !== state.sessionVersion) throw new Error(tcL('Sessão alterada. Consulte novamente.'));
  return result;
}

async function finishViewerLogin(result) {
  if (result.must_change_password) return requireViewerPasswordChange(result.token);
  if (result.requires_company_selection) {
    state.pendingSelection = result;
    return renderViewerLogin();
  }
  if (!result.token) throw new Error(tcL('Sessão inválida. Entre novamente.'));
  const identity = await viewerAuthRequest('/auth/me', null, result.token);
  if (identity.must_change_password) return requireViewerPasswordChange(result.token);
  state.sessionVersion += 1;
  state.authToken = result.token;
  state.identity = identity;
  state.pendingSelection = null;
  state.currentItem = null;
  sessionStorage.setItem(CONFIG.STORAGE_KEYS.authToken, result.token);
  syncViewerIdentity();
  await openInitialQuery();
}

function requireViewerPasswordChange(token) {
  destroyScanner();
  clearViewerSession();
  state.pendingPassword = token;
  sessionStorage.setItem(CONFIG.STORAGE_KEYS.authToken + '.password_change', token);
  renderViewerPasswordChange();
}

function renderViewerPasswordChange() {
  destroyScanner();
  state.screen = 'password_change';
  backButton.classList.add('hidden');
  syncViewerIdentity();
  app.innerHTML = tcH`<section class="screen"><form id="changePasswordForm" class="card panel">
    <h2 class="login-title">Defina sua nova senha</h2>
    <p class="login-subtitle">Use uma senha própria com pelo menos 12 caracteres.</p>
    <div class="login-stack">
      <label>Senha atual<input name="current_password" class="input" type="password" autocomplete="current-password" maxlength="1024" required></label>
      <label>Nova senha<input name="new_password" class="input" type="password" autocomplete="new-password" minlength="12" maxlength="1024" required></label>
      <label>Confirmar nova senha<input name="confirm_password" class="input" type="password" autocomplete="new-password" minlength="12" maxlength="1024" required></label>
    </div>
    <div class="inline-actions"><button class="primary-button">Alterar senha</button>
      <button id="cancelPasswordChange" class="outline-button" type="button">Sair</button></div>
    <div id="passwordFeedback" role="alert"></div>
  </form></section>`;
  document.getElementById('cancelPasswordChange').addEventListener('click', logoutViewer);
  document.getElementById('changePasswordForm').addEventListener('submit', async event => {
    event.preventDefault();
    const form = event.currentTarget;
    const token = state.pendingPassword;
    const controls = [...form.querySelectorAll('button')];
    controls.forEach(button => button.disabled = true);
    try {
      const result = await viewerAuthRequest('/auth/change-password', Object.fromEntries(new FormData(form)), token);
      if (token !== state.pendingPassword) return;
      state.pendingPassword = '';
      sessionStorage.removeItem(CONFIG.STORAGE_KEYS.authToken + '.password_change');
      syncViewerIdentity();
      await finishViewerLogin(result);
    } catch (error) {
      if (token === state.pendingPassword) document.getElementById('passwordFeedback').textContent = tcL(error.message);
      else renderViewerLogin();
    } finally {
      form.reset();
      controls.forEach(button => button.disabled = false);
    }
  });
}

function renderViewerLogin(message = '') {
  destroyScanner();
  state.screen = 'login';
  state.currentItem = null;
  backButton.classList.remove('hidden');
  const selection = state.pendingSelection;
  app.innerHTML = tcH`<section class="screen"><div class="card panel">
    <h2>${selection ? tcL('Selecione a empresa') : tcL('Entrar no Viewer')}</h2>
    <form id="viewerLoginForm">
      ${selection ? tcH`<label for="viewerCompany">Empresa</label>
        <select id="viewerCompany" class="input" required>${selection.companies.map(company =>
          tcH`<option value="${escapeHtml(company.id)}">${escapeHtml(company.name)}</option>`).join('')}</select>`
        : tcH`<label for="viewerEmail">E-mail</label><input id="viewerEmail" class="input" type="email" autocomplete="username" required />
          <label for="viewerPassword">Senha</label><input id="viewerPassword" class="input" type="password" autocomplete="current-password" required />`}
      <div class="inline-actions"><button id="viewerLoginSubmit" class="primary-button" type="submit">${selection ? tcL('Selecionar empresa') : tcL('Entrar')}</button>
        <button id="viewerLoginCancel" class="outline-button" type="button">Continuar sem login</button></div>
      <div id="viewerLoginFeedback" role="alert">${escapeHtml(message)}</div>
    </form>
  </div></section>`;
  document.getElementById('viewerLoginCancel').addEventListener('click', logoutViewer);
  document.getElementById('viewerLoginForm').addEventListener('submit', async event => {
    event.preventDefault();
    const version = state.sessionVersion;
    const button = document.getElementById('viewerLoginSubmit');
    button.disabled = true;
    try {
      const result = selection
        ? await viewerAuthRequest('/auth/select-company', {company_id: Number(document.getElementById('viewerCompany').value)}, selection.selection_token)
        : await viewerAuthRequest('/auth/login', {email: document.getElementById('viewerEmail').value.trim(), password: document.getElementById('viewerPassword').value});
      if (version !== state.sessionVersion) return;
      if (result.requires_company_selection) {
        state.pendingSelection = result;
        renderViewerLogin();
      } else {
        await finishViewerLogin(result);
      }
    } catch (error) {
      if (version === state.sessionVersion) renderViewerLogin(tcL(error.message));
    } finally {
      button.disabled = false;
    }
  });
}

function safeJsonParse(text) {
  try {
    return JSON.parse(text);
  } catch {
    return null;
  }
}

function escapeHtml(value) {
  return String(value ?? '-')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

function normalizeText(value) {
  return String(value ?? '').trim();
}

function getStorageValue(key, fallback) {
  return safeJsonParse(localStorage.getItem(key)) ?? fallback;
}

function setStorageValue(key, value) {
  localStorage.setItem(key, JSON.stringify(value));
}

function getSettings() {
  return getStorageValue(CONFIG.STORAGE_KEYS.settings, { autoOpenSheet: false });
}

function saveRecentItem(item) {
  if (!item || state.authToken) return;
  const key = CONFIG.STORAGE_KEYS.recentItems;
  const current = getStorageValue(key, []);
  const normalized = normalizeEquipment(item);
  const idKey = normalized.id || normalized.tag;
  const deduped = [normalized, ...current.filter((x) => (x.id || x.tag) !== idKey)].slice(0, 10);
  setStorageValue(key, deduped);
}

function getRecentItems() {
  if (state.authToken) return [];
  return getStorageValue(CONFIG.STORAGE_KEYS.recentItems, []);
}

function saveFallbackCache(item) {
  if (!item?.tag || state.authToken) return;
  const cache = getStorageValue(CONFIG.STORAGE_KEYS.fallbackCache, {});
  cache[item.tag] = normalizeEquipment(item);
  setStorageValue(CONFIG.STORAGE_KEYS.fallbackCache, cache);
}

function getFallbackByTag(tag) {
  if (state.authToken) return null;
  const cache = getStorageValue(CONFIG.STORAGE_KEYS.fallbackCache, {});
  return cache[tag] || null;
}

function statusClass(status) {
  const value = normalizeText(status).toLowerCase();
  if (['ativo', 'em uso', 'ok', 'calibrado', 'disponível', 'disponivel'].some((term) => value.includes(term))) return 'status-ok';
  if (['manutenção', 'manutencao', 'atenção', 'atencao', 'pendente', 'revisão', 'revisao'].some((term) => value.includes(term))) return 'status-warning';
  if (['inativo', 'bloqueado', 'vencido', 'erro', 'crítico', 'critico'].some((term) => value.includes(term))) return 'status-danger';
  return 'status-neutral';
}

function normalizeEquipment(raw) {
  if (!raw) return null;
  const source = typeof raw === 'object' ? raw : { raw };

  return {
    ...Object.fromEntries(["measurand", "measurement_unit", "range_min", "range_max", "accuracy_class", "resolution", "ema", "reading_contribution"].map(key => [key, source[key] ?? null])),
    id: source.id ?? source.instrument_id ?? source.equipment_id ?? source.asset_id ?? null,
    tag: source.tag ?? source.codigo ?? source.code ?? source.patrimonio ?? source.asset_code ?? source.instrument_tag ?? '-',
    name: source.name ?? source.nome ?? source.description ?? source.descricao ?? source.instrumento ?? source.equipment_name ?? 'Instrumento',
    type: source.equipment_type ?? source.type ?? source.tipo ?? source.category ?? source.categoria ?? '-',
    categoryPath: Array.isArray(source.category_path) ? source.category_path : (source.category_name ? [source.category_name] : []),
    serial: source.serial ?? source.serial_number ?? source.numero_serie ?? '-',
    sector: source.sector ?? source.setor ?? source.area ?? source.location_sector ?? '-',
    location: source.location ?? source.localizacao ?? source.local ?? source.room ?? '-',
    status: source.status ?? source.situacao ?? source.condition ?? '-',
    calibrationDate: source.calibration_date ?? source.data_calibracao ?? source.last_calibration ?? '-',
    validityDate: source.next_calibration_date ?? source.validity_date ?? source.data_validade ?? source.next_due_date ?? source.expiration_date ?? '-',
    manufacturer: source.manufacturer ?? source.fabricante ?? '-',
    model: source.model ?? source.modelo ?? '-',
    range: source.range ?? source.faixa ?? '-',
    resolution: source.resolution ?? source.resolucao ?? '-',
    certificate: source.certificate ?? source.certificado ?? '-',
    owner: source.owner ?? source.responsavel ?? '-',
    notes: source.notes ?? source.observacoes ?? source.obs ?? '-',
    photo: source.photo ?? source.image ?? source.image_url ?? source.photo_url ?? source.foto ?? null,
    sheetUrl: source.sheet_url ?? source.ficha_url ?? source.url ?? source.link ?? source.online_url ?? null,
    source: source.source ?? 'api',
    raw: source.raw ?? source,
  };
}

function buildEndpoint(urlBase, template, tokenName, tokenValue) {
  if (!urlBase) return null;
  return `${urlBase.replace(/\/$/, '')}${template.replace(`:${tokenName}`, encodeURIComponent(tokenValue))}`;
}

// ROVIX: uma única verificação pública por inicialização, sem reenviar operações.
let lastRenderHealth;
let renderReadyUntil = 0;
let renderPending = null;
let renderRetryAt = 0;
async function waitForRender() {
  if (performance.now() < renderReadyUntil) return;
  if (renderPending) return renderPending;
  if (performance.now() < renderRetryAt) throw new Error('API temporariamente indisponível.');
  const health = CONFIG.API_BASE_URL.replace(/\/$/, '') + '/health';
  renderPending = (async () => {
    const end = performance.now() + 120000;
    let delay = 2000;
    const hint = setTimeout(() => {
      const el = document.createElement('div');
      el.id = 'tc-wake-notice';
      el.setAttribute('role','status');
      el.style.cssText = 'position:fixed;bottom:14px;left:50%;transform:translateX(-50%);background:#103251;color:white;padding:10px 16px;border-radius:12px;z-index:100000;pointer-events:none;font:14px system-ui';
      el.textContent = 'Conectando ao TagCheck… Aguarde até 2 minutos.';
      document.body.appendChild(el);
    }, 1800);
    try {
      while (performance.now() < end) {
        if (navigator.onLine === false) throw new Error('Sem conexão.');
        const ctrl = new AbortController();
        const timer = setTimeout(() => ctrl.abort(), Math.min(20000,end-performance.now()));
        let stop = false;
        try {
          const r = await fetch(health,{signal:ctrl.signal,cache:'no-store',credentials:'omit',redirect:'error'});
          const copy = r.clone();
          if (r.status === 200 && (await r.json()).ok === true && performance.now() < end) {
            lastRenderHealth = copy;
            renderReadyUntil = performance.now()+300000;
            return;
          }
          stop = r.status >= 400 && r.status < 500 && r.status !== 408;
        } catch { /* falha de rede ou resposta de inicialização */ }
        finally { clearTimeout(timer); }
        if (stop) break;
        await new Promise(resolve => setTimeout(resolve, Math.min(delay,Math.max(0,end-performance.now()))));
        delay = Math.min(10000,delay*2);
      }
      renderRetryAt = performance.now()+5000;
      throw new Error('API indisponível. Tente novamente em instantes.');
    } finally {
      clearTimeout(hint);
      document.getElementById('tc-wake-notice')?.remove();
    }
  })().finally(() => {renderPending=null;});
  return renderPending;
}
async function fetchWithTimeout(url, options = {}, timeoutMs) {
  const token = state.authToken;
  const version = state.sessionVersion;
  await waitForRender();
  if (token !== state.authToken || version !== state.sessionVersion) throw new Error('Sessão alterada.');
  if (new URL(url,location.href).pathname === '/health') return lastRenderHealth.clone();
  try {
    const result = await requestOnce(url,options,timeoutMs);
    if (result.status >= 500) renderReadyUntil=0;
    return result;
  } catch (error) {
    renderReadyUntil=0;
    throw error;
  }
}

async function requestOnce(url, options = {}) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), CONFIG.REQUEST_TIMEOUT_MS);
  try {
    const version = state.sessionVersion;
    const headers = new Headers(options.headers || {});
    const target = new URL(url);
    const api = new URL(CONFIG.API_BASE_URL);
    const isApi = target.origin === api.origin && target.pathname.startsWith(api.pathname.replace(/\/$/, '') + '/');
    if (state.authToken && isApi && !headers.has('Authorization')) headers.set('Authorization', `Bearer ${state.authToken}`);
    const response = await fetch(url, { ...options, headers, signal: controller.signal, cache: 'no-store', redirect: 'error' });
    if (version !== state.sessionVersion) throw new Error(tcL('Sessão alterada. Consulte novamente.'));
    if (response.ok && isApi) state.apiReachable = true;
    if (state.authToken && isApi && [401, 403].includes(response.status)) {
      clearViewerSession();
      renderViewerLogin(tcL('Sessão expirada ou acesso revogado. Entre novamente.'));
      throw new Error(tcL('Sessão expirada ou acesso revogado.'));
    }
    return response;
  } finally {
    clearTimeout(timer);
  }
}

async function tryFetchJson(url) {
  if (!url) return null;
  const authenticated = Boolean(state.authToken);
  const version = state.sessionVersion;
  try {
    const response = await fetchWithTimeout(url, { headers: { Accept: 'application/json' } });
    if (!response.ok) {
      if (authenticated || [401, 403].includes(response.status)) throw new Error(tcL('Instrumento não encontrado ou acesso não autorizado.'));
      return null;
    }
    const payload = safeJsonParse(await response.text());
    if (version !== state.sessionVersion) throw new Error(tcL('Sessão alterada. Consulte novamente.'));
    return payload;
  } catch (error) {
    if (authenticated || version !== state.sessionVersion || error.message === tcL('Instrumento não encontrado ou acesso não autorizado.')) throw error;
    return null;
  }
}

function extractBestItem(payload) {
  if (!payload) return null;
  if (Array.isArray(payload)) return payload.length ? normalizeEquipment(payload[0]) : null;
  if (payload.data) return Array.isArray(payload.data) ? (payload.data[0] ? normalizeEquipment(payload.data[0]) : null) : normalizeEquipment(payload.data);
  if (payload.item) return normalizeEquipment(payload.item);
  if (payload.result) return normalizeEquipment(payload.result);
  if (payload.rows && Array.isArray(payload.rows)) return payload.rows[0] ? normalizeEquipment(payload.rows[0]) : null;
  return normalizeEquipment(payload);
}

async function pingApi() {
  const baseUrl = CONFIG.API_BASE_URL.replace(/\/$/, '');
  for (const path of CONFIG.ENDPOINTS.health) {
    try {
      const response = await fetchWithTimeout(`${baseUrl}${path}`, { method: 'GET' });
      if (response.ok || response.status === 401 || response.status === 403) {
        state.apiReachable = true;
        return true;
      }
    } catch {
      // continue
    }
  }
  state.apiReachable = false;
  return false;
}

async function searchByTag(tag) {
  const cleanTag = normalizeText(tag);
  if (!cleanTag) throw new Error(tcL('Informe uma TAG válida.'));

  if (!state.authToken) localStorage.setItem(CONFIG.STORAGE_KEYS.lastSearch, cleanTag);
  const baseUrl = CONFIG.API_BASE_URL;
  const attempts = CONFIG.ENDPOINTS.byTag.map((template) => buildEndpoint(baseUrl, template, 'tag', cleanTag));

  for (const url of attempts) {
    const payload = await tryFetchJson(url);
    const item = extractBestItem(payload);
    if (item && item.tag && item.name) {
      item.source = 'api';
      saveRecentItem(item);
      saveFallbackCache(item);
      return item;
    }
  }

  const fallback = getFallbackByTag(cleanTag);
  if (fallback) {
    fallback.source = 'offline-cache';
    saveRecentItem(fallback);
    return fallback;
  }

  throw new Error(tcL('Nenhum instrumento encontrado para esta TAG.'));
}

async function searchById(id) {
  const cleanId = normalizeText(id);
  if (!cleanId) throw new Error(tcL('ID inválido.'));

  const baseUrl = CONFIG.API_BASE_URL;
  const attempts = CONFIG.ENDPOINTS.byId.map((template) => buildEndpoint(baseUrl, template, 'id', cleanId));

  for (const url of attempts) {
    const payload = await tryFetchJson(url);
    const item = Array.isArray(payload)
      ? normalizeEquipment(payload.find(row => String(row.id) === cleanId))
      : extractBestItem(payload);
    if (item && String(item.id) === cleanId) {
      item.source = 'api';
      saveRecentItem(item);
      if (item.tag && item.tag !== '-') saveFallbackCache(item);
      return item;
    }
  }

  throw new Error(tcL('Instrumento não localizado pelo ID recebido no QR.'));
}

function parseHybridText(text) {
  const raw = normalizeText(text);
  if (!raw) return null;

  // V8 - leitura QR híbrido mais tolerante.
  // Aceita formatos como:
  // TAGCHECK | MODO HIBRIDO
  // TAG: 6 BOM RDX
  // NOME: Manom
  const cleanedRaw = raw
    .replace(/\r/g, '\n')
    .replace(/[“”]/g, '"')
    .replace(/[’]/g, "'")
    .replace(/\u00A0/g, ' ')
    .trim();

  const directTagMatch = cleanedRaw.match(/(?:^|\n|\|)\s*TAG\s*[:=]\s*([^\n|;]+)/i);
  if (directTagMatch) {
    const directTag = directTagMatch[1].trim();
    return {
      kind: 'pairs',
      data: { tag: directTag },
      tag: directTag,
      id: null,
    };
  }

  if (/^https?:\/\//i.test(raw)) {
    const url = new URL(raw);
    const params = url.searchParams;
    const result = {
      kind: 'url',
      url: raw,
      id: params.get('id') || null,
      tag: params.get('tag') || params.get('codigo') || params.get('code') || null,
      params: Object.fromEntries(params.entries()),
    };
    return result;
  }

  const json = safeJsonParse(raw);
  if (json && typeof json === 'object') {
    return {
      kind: 'json',
      data: json,
      tag: json.tag ?? json.codigo ?? json.code ?? null,
      id: json.id ?? json.instrument_id ?? null,
    };
  }

  const pairPattern = /([a-zA-Z_]+)\s*[:=]\s*([^\n|;]+)/g;
  const pairs = {};
  let match = null;
  while ((match = pairPattern.exec(raw)) !== null) {
    pairs[match[1].trim().toLowerCase()] = match[2].trim();
  }

  if (Object.keys(pairs).length) {
    return {
      kind: 'pairs',
      data: pairs,
      tag: CONFIG.QR_PARSE_KEYS.map((key) => pairs[key]).find(Boolean) || null,
      id: pairs.id || null,
    };
  }

  const probableTag = raw.match(/[A-Z0-9._\/-]{4,}/i)?.[0] || null;
  return { kind: 'text', raw, tag: probableTag };
}

async function resolveQrContent(content) {
  const authenticated = Boolean(state.authToken);
  const parsed = parseHybridText(content);
  if (!parsed) throw new Error(tcL('QR vazio ou inválido.'));

  if (parsed.kind === 'url' && parsed.tag) {
    const item = await searchByTag(parsed.tag);
    if (!item.sheetUrl) item.sheetUrl = parsed.url;
    return { item, notice: tcL('QR reconhecido como link com TAG.') };
  }

  if (parsed.kind === 'url' && parsed.id) {
    const item = await searchById(parsed.id);
    if (!item.sheetUrl) item.sheetUrl = parsed.url;
    return { item, notice: tcL('QR reconhecido como link com ID do instrumento.') };
  }

  if (parsed.kind === 'json') {
    if (parsed.tag) {
      const item = await searchByTag(parsed.tag).catch(error => { if (authenticated) throw error; return null; });
      if (item) return { item, notice: tcL('QR JSON reconhecido e consultado online.') };
    }
    if (authenticated) throw new Error(tcL('O QR precisa identificar um equipamento da empresa ativa.'));
    const fallbackItem = normalizeEquipment({ ...parsed.data, source: 'hybrid-offline' });
    saveRecentItem(fallbackItem);
    saveFallbackCache(fallbackItem);
    return { item: fallbackItem, notice: tcL('QR híbrido lido com dados locais mínimos.') };
  }

  if (parsed.kind === 'pairs') {
    if (parsed.tag) {
      const item = await searchByTag(parsed.tag).catch(error => { if (authenticated) throw error; return null; });
      if (item) return { item, notice: tcL('QR híbrido reconhecido por TAG.') };
    }

    if (authenticated) throw new Error(tcL('O QR precisa identificar um equipamento da empresa ativa.'));
    const fallbackItem = normalizeEquipment({
      tag: parsed.data.tag || parsed.data.codigo || '-',
      name: parsed.data.nome || parsed.data.name || 'Instrumento',
      serial: parsed.data.serial || '-',
      location: parsed.data.local || parsed.data.location || '-',
      sector: parsed.data.setor || parsed.data.sector || '-',
      status: parsed.data.status || '-',
      source: 'hybrid-offline',
      raw: parsed.data,
    });
    saveRecentItem(fallbackItem);
    if (fallbackItem.tag && fallbackItem.tag !== '-') saveFallbackCache(fallbackItem);
    return { item: fallbackItem, notice: tcL('QR híbrido aberto em modo fallback.') };
  }

  if (parsed.kind === 'text' && parsed.tag) {
    const item = await searchByTag(parsed.tag);
    return { item, notice: tcL('TAG identificada a partir do conteúdo do QR.') };
  }

  throw new Error(tcL('Não foi possível identificar TAG ou ID no QR lido.'));
}

function recentListHtml() {
  const items = getRecentItems();
  if (!items.length) return tcH('<div class="notice">Nenhuma consulta recente ainda.</div>');

  return items.map((item, index) => tcH`
    <div class="list-item">
      <button data-open-recent="${index}">
        <strong>${escapeHtml(item.name)}</strong>
        <div class="muted">TAG: ${escapeHtml(item.tag)} • Série: ${escapeHtml(item.serial)}</div>
        <div class="badge-row">
          <span class="badge">${escapeHtml(item.status || tcL('Sem status'))}</span>
          <span class="badge">${escapeHtml(item.location || '-')}</span>
        </div>
      </button>
    </div>
  `).join('');
}

function metaItem(label, value) {
  return tcH`
    <div class="meta-item">
      <div class="meta-label">${escapeHtml(label)}</div>
      <div class="meta-value">${escapeHtml(value ?? '-')}</div>
    </div>
  `;
}

function getUrlQuery() {
  const params = new URLSearchParams(window.location.search);
  return {
    tag: params.get('tag') || '',
    id: params.get('id') || '',
  };
}

function updateUrl(item) {
  const url = new URL(window.location.href);
  url.search = '';
  url.hash = '';
  if (item?.tag && item.tag !== '-') {
    url.searchParams.set('tag', item.tag);
    url.searchParams.delete('id');
  } else if (item?.id) {
    url.searchParams.set('id', item.id);
    url.searchParams.delete('tag');
  } else {
    url.searchParams.delete('tag');
    url.searchParams.delete('id');
  }
  window.history.replaceState({}, '', url.toString());
}

function renderHome() {
  if (state.pendingPassword) return renderViewerPasswordChange();
  state.screen = 'home';
  state.currentItem = null;
  state.currentNotice = '';
  backButton.classList.add('hidden');
  updateUrl(null);

  const apiStatus = state.apiReachable === null
    ? tcH('<span class="badge">API ainda não testada</span>')
    : state.apiReachable
      ? tcH('<span class="badge">API alcançável</span>')
      : tcH('<span class="badge">API indisponível ou rota não confirmada</span>');

  app.innerHTML = tcH`
    <section class="screen">
      <div class="card hero">
        <div>
          <h2>Consulta rápida por QR ou TAG</h2>
          <p class="subtle">Viewer separado, rápido e profissional. Somente leitura. Feito para celular, navegador e abertura direta por link.</p>
        </div>

        <div class="badge-row">
          <span class="badge">Versão ${escapeHtml(CONFIG.APP_VERSION)}</span>
          ${apiStatus}
          <span class="badge">PWA instalável</span>
        </div>

        <div class="grid-3">
          <button class="card action-card" id="goScan">
            <div class="action-icon">📷</div>
            <div>
              <h3>Escanear QR</h3>
              <p class="muted">Abrir câmera e interpretar QR inteligente.</p>
            </div>
          </button>

          <button class="card action-card" id="goSearch">
            <div class="action-icon">🏷️</div>
            <div>
              <h3>Buscar TAG</h3>
              <p class="muted">Pesquisar online pelo código da TAG.</p>
            </div>
          </button>

          <button class="card action-card" id="goPaste">
            <div class="action-icon">🧾</div>
            <div>
              <h3>Colar conteúdo do QR</h3>
              <p class="muted">Útil para testar QR híbrido sem câmera.</p>
            </div>
          </button>
        </div>
      </div>

      <div class="card panel">
        <h3>Consultas recentes</h3>
        <div class="list">${recentListHtml()}</div>
      </div>

      <div class="card panel">
        <h3>Conexão</h3>
        <div class="inline-actions">
          <button id="runApiTest" class="secondary-button">Testar API</button>
          <button id="clearRecent" class="outline-button">Limpar recentes</button>
        </div>
        <div class="notice">Se você abrir o Viewer com <strong>?tag=TAG-001</strong> ou <strong>?id=15</strong>, a consulta já pode abrir direta.</div>
      </div>

      <div class="footer-note">Viewer em modo somente leitura • ideal para celular e consulta rápida</div>
    </section>
  `;

  document.getElementById('goScan')?.addEventListener('click', renderScanner);
  document.getElementById('goSearch')?.addEventListener('click', renderSearch);
  document.getElementById('goPaste')?.addEventListener('click', renderManualQr);
  document.getElementById('runApiTest')?.addEventListener('click', async () => {
    const ok = await pingApi();
    alert(ok ? tcL('API respondeu.') : tcL('API não confirmada. Verifique API_BASE_URL e endpoints.'));
    renderHome();
  });
  document.getElementById('clearRecent')?.addEventListener('click', () => {
    localStorage.removeItem(CONFIG.STORAGE_KEYS.recentItems);
    renderHome();
  });

  document.querySelectorAll('[data-open-recent]').forEach((button) => {
    button.addEventListener('click', (event) => {
      const index = Number(event.currentTarget.dataset.openRecent);
      const item = getRecentItems()[index];
      if (item) renderDetail(item, tcL('Consulta recente'));
    });
  });
}

function renderSearch() {
  state.screen = 'search';
  backButton.classList.remove('hidden');
  const last = state.authToken ? '' : localStorage.getItem(CONFIG.STORAGE_KEYS.lastSearch) || '';

  app.innerHTML = tcH`
    <section class="screen">
      <div class="card panel">
        <h3>Buscar por TAG</h3>
        <p class="muted">Digite a TAG do instrumento para consultar os dados online.</p>
        <div class="search-row">
          <input id="tagInput" class="input" placeholder="Ex.: TAG-00123" value="${escapeHtml(last)}" />
          <button id="searchButton" class="primary-button">Consultar</button>
        </div>
        <div id="searchFeedback"></div>
      </div>

      <div class="card panel">
        <h3>Dica</h3>
        <div class="notice">${state.authToken ? tcL('A consulta da empresa ativa exige conexão com a API.') : tcL('Quando a API falhar, o Viewer tenta exibir cache local da última leitura conhecida para aquela TAG.')}</div>
      </div>
    </section>
  `;

  const input = document.getElementById('tagInput');
  const feedback = document.getElementById('searchFeedback');

  const runSearch = async () => {
    feedback.innerHTML = tcH('<div class="notice center-row"><div class="loader"></div><span>Consultando TAG...</span></div>');
    try {
      const item = await searchByTag(input.value);
      renderDetail(item, item.source === 'offline-cache' ? tcL('Exibindo cache offline') : tcL('Consulta online concluída'));
    } catch (error) {
      feedback.innerHTML = tcH`<div class="notice error">${escapeHtml(tcL(error.message) || tcL('Falha ao consultar a TAG.'))}</div>`;
    }
  };

  document.getElementById('searchButton')?.addEventListener('click', runSearch);
  input?.addEventListener('keydown', (event) => {
    if (event.key === 'Enter') runSearch();
  });
}

function destroyScanner() {
  if (state.scanner) {
    state.scanner.stop().catch(() => null).finally(() => {
      state.scanner.clear().catch(() => null);
      state.scanner = null;
    });
  }
}

function renderScanner() {
  state.screen = 'scanner';
  backButton.classList.remove('hidden');

  app.innerHTML = tcH`
    <section class="screen">
      <div class="card panel">
        <h3>Escanear QR</h3>
        <p class="muted">Aponte a câmera para o QR da etiqueta. O Viewer tenta ler link, JSON híbrido, pares texto e TAG direta.</p>
        <div id="reader" class="reader"></div>
        <div class="detail-actions">
          <button id="startScanner" class="primary-button">Iniciar câmera</button>
          <button id="stopScanner" class="secondary-button">Parar</button>
          <button id="manualEntry" class="outline-button">Digitar TAG</button>
          <button id="pasteEntry" class="outline-button">Colar conteúdo</button>
        </div>
        <div id="scannerFeedback"></div>
      </div>
    </section>
  `;

  const feedback = document.getElementById('scannerFeedback');

  const startScanner = async () => {
    feedback.innerHTML = tcH('<div class="notice">Abrindo câmera...</div>');
    try {
      destroyScanner();
      state.scanner = new Html5Qrcode('reader');
      await state.scanner.start(
        { facingMode: 'environment' },
        { fps: 10, qrbox: { width: 240, height: 240 } },
        async (decodedText) => {
          feedback.innerHTML = tcH`<div class="notice">QR lido: ${escapeHtml(decodedText.slice(0, 120))}</div>`;
          destroyScanner();
          try {
            const result = await resolveQrContent(decodedText);
            renderDetail(result.item, result.notice);
          } catch (error) {
            feedback.innerHTML = tcH`<div class="notice error">${escapeHtml(tcL(error.message) || tcL('Falha ao processar o QR.'))}</div>`;
          }
        },
        () => null
      );
      feedback.innerHTML = tcH('<div class="notice">Câmera ativa. Posicione o QR dentro da área de leitura.</div>');
    } catch {
      feedback.innerHTML = tcH('<div class="notice error">Não foi possível iniciar a câmera. Verifique a permissão do navegador/celular.</div>');
    }
  };

  document.getElementById('startScanner')?.addEventListener('click', startScanner);
  document.getElementById('stopScanner')?.addEventListener('click', () => {
    destroyScanner();
    feedback.innerHTML = tcH('<div class="notice warning">Leitura interrompida.</div>');
  });
  document.getElementById('manualEntry')?.addEventListener('click', () => {
    destroyScanner();
    renderSearch();
  });
  document.getElementById('pasteEntry')?.addEventListener('click', () => {
    destroyScanner();
    renderManualQr();
  });
}

function renderManualQr() {
  state.screen = 'manual-qr';
  backButton.classList.remove('hidden');

  app.innerHTML = tcH`
    <section class="screen">
      <div class="card panel">
        <h3>Colar conteúdo do QR</h3>
        <p class="muted">Cole aqui o texto bruto do QR para testar sem usar câmera.</p>
        <textarea id="qrPayload" class="textarea" placeholder="Ex.: TAG: TAG-001 | NOME: Paquímetro | SERIAL: ABC123"></textarea>
        <div class="inline-actions">
          <button id="processQr" class="primary-button">Processar</button>
          <button id="goToScanner" class="secondary-button">Abrir câmera</button>
        </div>
        <div id="manualQrFeedback"></div>
      </div>
    </section>
  `;

  const feedback = document.getElementById('manualQrFeedback');
  document.getElementById('processQr')?.addEventListener('click', async () => {
    const content = document.getElementById('qrPayload')?.value || '';
    feedback.innerHTML = tcH('<div class="notice center-row"><div class="loader"></div><span>Processando conteúdo...</span></div>');
    try {
      const result = await resolveQrContent(content);
      renderDetail(result.item, result.notice);
    } catch (error) {
      feedback.innerHTML = tcH`<div class="notice error">${escapeHtml(tcL(error.message) || tcL('Falha ao processar o conteúdo.'))}</div>`;
    }
  });
  document.getElementById('goToScanner')?.addEventListener('click', renderScanner);
}

function technicalDetails(item) {
  const raw = item.raw || {};
  const fields = [
    [tcL('Unidade organizacional'), raw.unit_name],
    [tcL('Faixa de indicação'), raw.range ?? raw.faixa],
    [tcL('Tipo de saída'), raw.output_type],
    [tcL('Sinal de saída'), raw.output_signal],
  ].filter(([, value]) => (typeof value === 'string' || typeof value === 'number')
    && String(value).trim() !== '' && value !== '-');
  if (!fields.length) return '';
  return tcH`<div class="card panel"><h3>Dados técnicos</h3><div class="meta-grid">${fields.map(([label, value]) => metaItem(label, value)).join('')}</div></div>`;
}

function renderDetail(item, noticeText = '') {
  destroyScanner();
  state.screen = 'detail';
  state.currentItem = normalizeEquipment(item);
  state.currentNotice = noticeText;
  saveRecentItem(state.currentItem);
  if (state.currentItem?.tag && state.currentItem.tag !== '-') saveFallbackCache(state.currentItem);
  backButton.classList.remove('hidden');
  updateUrl(state.currentItem);

  const itemSafe = state.currentItem;
  const notesBlock = itemSafe.notes && itemSafe.notes !== '-'
    ? tcH`<div class="card panel"><h3>Observações</h3><div>${escapeHtml(itemSafe.notes)}</div></div>`
    : '';

  const rawFallbackBlock = itemSafe.source === 'hybrid-offline'
    ? tcH`<div class="card panel"><h3>Modo fallback</h3><div class="notice warning">A API não foi usada para completar esta leitura. Os dados exibidos vieram do conteúdo mínimo do próprio QR.</div></div>`
    : '';

  const photoBlock = itemSafe.photo
    ? tcH`
      <div class="detail-photo-wrap">
        <div class="photo-bg" style="background-image: url('${itemSafe.photo}')"></div>
        <img
          src="${escapeHtml(itemSafe.photo)}"
          alt="${escapeHtml(itemSafe.name)}"
          class="detail-photo"
          loading="lazy"
          referrerpolicy="no-referrer"
          onclick="openImageModal('${itemSafe.photo}')"
          onerror="this.style.display='none'; this.parentElement.style.display='none';"
        />
      </div>
    `
    : '';

  app.innerHTML = tcH`
    <section class="screen">
      <div class="card detail-header">
        ${noticeText ? tcH`<div class="notice">${escapeHtml(noticeText)}</div>` : ''}
        ${photoBlock}
        <div class="status-pill ${statusClass(itemSafe.status)}">${escapeHtml(itemSafe.status || tcL('Sem status'))}</div>
        <h2 class="detail-title">${escapeHtml(itemSafe.name)}</h2>
        <div class="detail-subtitle">TAG: <strong>${escapeHtml(itemSafe.tag)}</strong> • Série: <strong>${escapeHtml(itemSafe.serial)}</strong></div>
        <div class="detail-actions">
          ${itemSafe.sheetUrl ? tcH`<a class="primary-button" href="${escapeHtml(itemSafe.sheetUrl)}" target="_blank" rel="noopener noreferrer">Abrir ficha online</a>` : ''}
          ${itemSafe.id ? tcH('<button id="assetPdf" class="outline-button">PDF do ativo</button>') : ''}
          <button id="copyTag" class="secondary-button">Copiar TAG</button>
          <button id="refreshItem" class="outline-button">Atualizar dados</button>
          <button id="shareItem" class="outline-button">Copiar link</button>
          <button id="newQuery" class="outline-button">Nova consulta</button>
        </div>
      </div>

      <div class="card panel">
        <h3>Dados do instrumento</h3>
        <div class="meta-grid">
          ${metaItem(tcL('Tipo'), itemSafe.type)}
          ${metaItem(tcL('Categoria'), itemSafe.categoryPath.join(' > '))}
          ${metaItem(tcL('Setor'), itemSafe.sector)}
          ${metaItem(tcL('Localização'), itemSafe.location)}
          ${metaItem(tcL('Fabricante'), itemSafe.manufacturer)}
          ${metaItem(tcL('Modelo'), itemSafe.model)}
          ${metaItem(tcL('Responsável'), itemSafe.owner)}
          ${metaItem(tcL('Data de calibração'), itemSafe.calibrationDate)}
          ${metaItem(tcL('Validade'), itemSafe.validityDate)}
          ${metaItem(tcL('Certificado'), itemSafe.certificate)}
          ${metaItem(tcL('Origem'), itemSafe.source)}
        </div>
      </div>

      <div class="card panel"><h3>Dados Metrológicos</h3><div class="meta-grid">
          ${metaItem(tcL('Grandeza'), itemSafe.measurand)}
          ${metaItem(tcL('Unidade de medição'), itemSafe.measurement_unit)}
          ${metaItem(tcL('Faixa mínima'), itemSafe.range_min)}
          ${metaItem(tcL('Faixa máxima'), itemSafe.range_max)}
          ${metaItem(tcL('Classe'), itemSafe.accuracy_class)}
          ${metaItem(tcL('Resolução'), itemSafe.resolution)}
          ${metaItem(tcL('EMA'), itemSafe.ema)}
          ${metaItem(tcL('Contribuição estimada da leitura'), itemSafe.reading_contribution)}
      </div></div>

      ${technicalDetails(itemSafe)}

      ${notesBlock}
      ${rawFallbackBlock}
    </section>
  `;

  document.getElementById('assetPdf')?.addEventListener('click', async () => {
    try {
      const response = await fetch(`${CONFIG.API_BASE_URL}/equipment/${encodeURIComponent(itemSafe.id)}/report-pdf`, {headers: state.authToken ? {Authorization: `Bearer ${state.authToken}`} : {}});
      if (!response.ok) throw new Error(tcL('Não foi possível gerar o PDF do ativo.'));
      const url = URL.createObjectURL(await response.blob());
      const link = document.createElement('a'); link.href = url; link.download = 'ativo.pdf'; link.click();
      setTimeout(() => URL.revokeObjectURL(url), 60000);
    } catch (error) { alert(tcL(error.message)); }
  });

  document.getElementById('copyTag')?.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(itemSafe.tag || '');
      alert(tcL('TAG copiada.'));
    } catch {
      alert(tcL('Não foi possível copiar a TAG.'));
    }
  });

  document.getElementById('shareItem')?.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      alert(tcL('Link copiado.'));
    } catch {
      alert(tcL('Não foi possível copiar o link.'));
    }
  });

  document.getElementById('refreshItem')?.addEventListener('click', async () => {
    try {
      const refreshed = itemSafe.tag && itemSafe.tag !== '-'
        ? await searchByTag(itemSafe.tag)
        : (itemSafe.id ? await searchById(itemSafe.id) : null);
      if (!refreshed) throw new Error(tcL('Sem referência para atualizar.'));
      renderDetail(refreshed, tcL('Dados atualizados a partir da API.'));
    } catch (error) {
      alert(tcL(error.message) || tcL('Falha ao atualizar.'));
    }
  });

  document.getElementById('newQuery')?.addEventListener('click', renderHome);
}

function openImageModal(src) {
  const modal = document.createElement('div');
  modal.className = 'image-modal';
  modal.innerHTML = tcH`
    <div class="image-modal-content">
      <img src="${src}" alt="Imagem ampliada" />
    </div>
  `;

  modal.onclick = () => modal.remove();
  document.body.appendChild(modal);
}

backButton.addEventListener('click', () => {
  destroyScanner();
  if (state.screen === 'login') { logoutViewer(); return; }
  if (state.screen && state.screen !== 'home') {
    renderHome();
    return;
  }
  if (window.history.length > 1) {
    window.history.back();
    return;
  }
  renderHome();
});

window.addEventListener('beforeinstallprompt', (event) => {
  event.preventDefault();
  state.deferredPrompt = event;
  installButton.classList.remove('hidden');
});

installButton.addEventListener('click', async () => {
  if (!state.deferredPrompt) return;
  state.deferredPrompt.prompt();
  await state.deferredPrompt.userChoice;
  state.deferredPrompt = null;
  installButton.classList.add('hidden');
});

window.addEventListener('appinstalled', () => {
  installButton.classList.add('hidden');
});

if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js', { updateViaCache: 'none' }).catch(() => null);
  });
}

async function openInitialQuery() {
  const version = state.sessionVersion;
  const query = getUrlQuery();

  if (query.tag) {
    try {
      const item = await searchByTag(query.tag);
      renderDetail(item, tcL('Consulta aberta diretamente pelo link.'));
      return;
    } catch {
      if (version !== state.sessionVersion) return;
      // continue to home
    }
  }

  if (query.id) {
    try {
      const item = await searchById(query.id);
      renderDetail(item, tcL('Consulta aberta diretamente pelo link.'));
      return;
    } catch {
      if (version !== state.sessionVersion) return;
      // continue to home
    }
  }

  renderHome();
}

document.getElementById('authButton').addEventListener('click', () => {
  if (state.authToken) logoutViewer();
  else renderViewerLogin();
});

async function boot() {
  syncViewerIdentity();
  if (state.pendingPassword) {
    try {
      const identity = await viewerAuthRequest('/auth/me', null, state.pendingPassword);
      if (identity.must_change_password) return renderViewerPasswordChange();
    } catch {}
    clearViewerSession();
    return renderViewerLogin(tcL('Sessão expirada. Entre novamente.'));
  }
  if (state.authToken) {
    try {
      state.identity = await viewerAuthRequest('/auth/me', null, state.authToken);
      if (state.identity.must_change_password) return requireViewerPasswordChange(state.authToken);
      syncViewerIdentity();
    } catch {
      renderViewerLogin(tcL('Não foi possível validar sua sessão. Entre novamente ou continue sem login.'));
      return;
    }
  }
  await pingApi().catch(() => null);
  await openInitialQuery();
}

boot();


async function refreshViewerLogo() {
  const version = ++viewerLogoVersion;
  const img = document.querySelector('.brand-logo');
  if (viewerLogoObjectUrl) URL.revokeObjectURL(viewerLogoObjectUrl);
  viewerLogoObjectUrl = null;
  img.src = './public/logo.png';
  if (!state.authToken || !state.identity?.logo_url) return;
  try {
    const response = await fetch(`${CONFIG.API_BASE_URL.replace(/\/$/, '')}${state.identity.logo_url}`, {
      headers: {Authorization: `Bearer ${state.authToken}`}, cache: 'no-store'
    });
    if (!response.ok) return;
    const blob = await response.blob();
    if (version !== viewerLogoVersion) return;
    viewerLogoObjectUrl = URL.createObjectURL(blob);
    img.src = viewerLogoObjectUrl;
  } catch (_) { /* Standard identity remains available. */ }
}
