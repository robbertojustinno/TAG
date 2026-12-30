const METROLOGY_FIELDS = [["measurand", tcL("Grandeza")], ["measurement_unit", tcL("Unidade de medição")], ["range_min", tcL("Faixa mínima")], ["range_max", tcL("Faixa máxima")], ["accuracy_class", tcL("Classe")], ["resolution", tcL("Resolução")], ["ema", tcL("EMA")], ["reading_contribution", tcL("Contribuição estimada da leitura")]];
const METROLOGY_HINTS = {
  measurand: tcL('Ex.: Pressão'), measurement_unit: 'Ex.: mmWS',
  range_min: tcL('Ex.: 0'), range_max: tcL('Ex.: 630'),
  accuracy_class: tcL('Ex.: 2,0 (%)'), resolution: tcL('Ex.: 10'),
  ema: tcL('Ex.: 12,6'), reading_contribution: tcL('Ex.: 5')
};
const METROLOGY_HELP = {
 measurand:tcL('Propriedade medida pelo instrumento, como pressão ou temperatura.'),measurement_unit:tcL('Unidade usada para expressar a medição. Selecione uma unidade disponível na lista.'),range_min:tcL('Menor valor da faixa de medição do instrumento.'),range_max:tcL('Maior valor da faixa de medição. Deve ser maior ou igual ao mínimo.'),accuracy_class:tcL('Classe informada pelo fabricante. No cálculo percentual, a classe é aplicada à amplitude da faixa.'),resolution:tcL('Menor variação que o instrumento consegue indicar, na unidade de medição.'),ema:tcL('Erro máximo admissível. Pode ser informado manualmente ou calculado pela amplitude e classe percentual.'),reading_contribution:tcL('Contribuição estimada da leitura, na unidade de medição, conforme o método adotado. Não é calculada automaticamente.')
};
function fieldHelp(label, explanation) {
 return tcH`<span class="field-caption"><span>${escapeHtml(label)}</span><details class="field-help"><summary aria-label="${escapeHtml(tcL('Ajuda sobre ') + label)}" title="${escapeHtml(explanation)}">?</summary><span class="field-help-text">${escapeHtml(explanation)}</span></details></span>`;
}
const METROLOGY_OPTIONS = {"measurand": ["Pressão", "Pressão diferencial", "Temperatura", "Umidade relativa", "Vazão", "Volume", "Nível", "Massa", "Força", "Torque", "Comprimento", "Deslocamento", "Velocidade", "Rotação", "Tempo", "Frequência", "Tensão elétrica", "Corrente elétrica", "Resistência elétrica", "Potência", "Energia", "Condutividade elétrica", "pH"], "measurement_unit": ["mmWS", "mmH₂O", "cmH₂O", "mH₂O", "mmHg", "inH₂O", "Pa", "kPa", "MPa", "bar", "mbar", "psi", "kgf/cm²", "°C", "°F", "K", "%UR", "%", "L/min", "L/h", "m³/h", "m³/s", "kg/h", "L", "mL", "m³", "mm", "cm", "m", "µm", "g", "kg", "mg", "t", "N", "kN", "N·m", "kgf", "m/s", "km/h", "rpm", "s", "min", "h", "Hz", "kHz", "V", "mV", "A", "mA", "µA", "Ω", "kΩ", "MΩ", "W", "kW", "Wh", "kWh", "µS/cm", "mS/cm", "pH"]};
function metrologyValues(source) {
  return Object.fromEntries(METROLOGY_FIELDS.map(([key]) => [key, source[key] ?? '']));
}
function readMetrology(prefix) {
  return Object.fromEntries(METROLOGY_FIELDS.map(([key]) => [key, document.getElementById(`${prefix}Metro_${key}`)?.value.trim() ?? '']));
}
function metrologyHtml(prefix, values) {
  return tcH`<fieldset class="metrology-block"><legend>Dados Metrológicos</legend><div class="metrology-grid">
    ${METROLOGY_FIELDS.map(([key, label]) => {
      const value = String(values[key] ?? '');
      const options = METROLOGY_OPTIONS[key];
      const control = options ? tcH`<select id="${prefix}Metro_${key}" class="input"><option value="">Selecione…</option>${[...new Set([...options, ...(value ? [value] : [])])].map(option => tcH`<option value="${escapeHtml(option)}" ${option === value ? 'selected' : ''}>${escapeHtml(tcL(option))}</option>`).join('')}</select>` : `<input id="${prefix}Metro_${key}" class="input" placeholder="${escapeHtml(METROLOGY_HINTS[key])}" ${key === 'accuracy_class' ? '' : 'inputmode="decimal"'} value="${escapeHtml(value)}" />`;
      return tcH`<label>${fieldHelp(label, METROLOGY_HELP[key])}${control}</label>`;
    }).join('')}

  </div>
  ${Object.entries(METROLOGY_OPTIONS).map(([key, options]) => tcH`<datalist id="${prefix}MetroOptions_${key}">${options.map(value => tcH`<option value="${escapeHtml(value)}"></option>`).join('')}</datalist>`).join('')}
  <small>Grandeza e unidade: selecione uma opção da lista.</small>
  <button type="button" id="${prefix}CalculateEma" class="outline-button">Calcular EMA pela classe (%)</button>
  <small>EMA = (faixa máxima − faixa mínima) × classe / 100. O valor pode ser informado manualmente.</small>
  <div id="${prefix}MetroFeedback" role="status"></div></fieldset>`;
}
function bindMetrology(prefix) {
  const save = () => Object.assign(prefix === 'create' ? state.createForm : state.editDraft, readMetrology(prefix));
  METROLOGY_FIELDS.forEach(([key]) => document.getElementById(`${prefix}Metro_${key}`)?.addEventListener('input', save));
  document.getElementById(`${prefix}CalculateEma`)?.addEventListener('click', () => {
    const values = readMetrology(prefix);
    const number = value => value.trim() === '' ? NaN : Number(value.replace(',', '.').replace(/%$/, '').trim());
    const low = number(values.range_min), high = number(values.range_max), accuracy = number(values.accuracy_class);
    const feedback = document.getElementById(`${prefix}MetroFeedback`);
    if (![low, high, accuracy].every(Number.isFinite) || high < low || accuracy < 0) {
      feedback.textContent = tcL('Informe uma faixa válida e a classe percentual.');
      return;
    }
    document.getElementById(`${prefix}Metro_ema`).value = String(Number(((high-low)*accuracy/100).toFixed(10))).replace('.', ',');
    save();
    feedback.textContent = tcL('EMA calculado. Você pode editar o valor manualmente.');
  });
}

const CONFIG = window.TAGCHECK_ADMIN_CONFIG;
const app = document.getElementById('app');
const openViewerButton = document.getElementById('openViewerButton');
const openCampoButton = document.getElementById('openCampoButton');
const logoutButton = document.getElementById('logoutButton');

const I18N = {
  pt: {
    brandTitle: 'TagCheck • Smart Asset Tracking',
    brandSubtitle: 'Powered by Rovix Automation™ ⚡',
    heroTitle: 'Painel',
    heroText: 'Cadastro, consulta e gestão completa de equipamentos e instrumentos.',
    apiOk: 'API online',
    apiFail: 'API indisponível',
    version: 'Versão',
    total: 'Total',
    withPhoto: 'Com foto',
    noPhoto: 'Sem foto',
    formTitle: 'Cadastrar equipamento',
    searchTitle: 'Buscar por TAG',
    searchPlaceholder: 'Ex.: TESTE-001',
    searchButton: 'Buscar',
    listTitle: 'Lista de equipamentos',
    refresh: 'Atualizar lista',
    create: 'Cadastrar',
    creating: 'Cadastrando...',
    tag: 'TAG',
    name: 'Nome',
    photo: 'Foto',
    noImage: 'Sem foto',
    qr: 'QR',
    actions: 'Ações',
    openViewer: 'Abrir Viewer',
    openSheet: 'Abrir ficha',
    status: 'Status',
    active: 'Ativo',
    loading: 'Carregando Admin...',
    listLoading: 'Carregando equipamentos...',
    noItems: 'Nenhum equipamento cadastrado ainda.',
    typeTag: 'Digite TAG, nome e selecione uma foto.',
    createSuccess: 'Equipamento cadastrado com sucesso.',
    createError: 'Falha ao cadastrar equipamento.',
    listError: 'Falha ao carregar a lista.',
    searchError: 'Nenhum equipamento encontrado para esta TAG.',
    apiCheck: 'Verificando API...',
    viewer: 'Viewer',
    logout: 'Sair',
    loginTitle: 'Login do Admin',
    loginSubtitle: 'Acesso protegido ao painel de gestão.',
    username: 'E-mail',
    company: 'Empresa',
    selectCompany: 'Selecionar empresa',
    companySubtitle: 'Escolha a empresa para acessar o painel.',
    companyDenied: 'Acesso à empresa não autorizado.',
    backToLogin: 'Voltar ao login',
    password: 'Senha',
    loginButton: 'Entrar',
    loginLoading: 'Entrando...',
    loginError: 'Falha ao entrar.',
    loginSuccess: 'Login realizado com sucesso.',
    edit: 'Editar',
    delete: 'Excluir',
    save: 'Salvar',
    cancel: 'Cancelar',
    editMode: 'Modo de edição',
    updateSuccess: 'Equipamento atualizado com sucesso.',
    updateError: 'Falha ao atualizar equipamento.',
    deleteConfirmTitle: 'Confirmar exclusão',
    deleteConfirmText: 'Deseja excluir este equipamento?',
    deleteSuccess: 'Equipamento excluído com sucesso.',
    archiveSuccess: 'Equipamento arquivado. O histórico foi preservado.',
    deleteArchiveNotice: 'Se houver registros vinculados, o equipamento será arquivado e sairá da lista.',
    deleteError: 'Falha ao excluir equipamento.',
    preview: 'Pré-visualização',
    selectedPhoto: 'Foto selecionada',
    clearPhoto: 'Limpar foto',
    searchResult: 'Resultado da busca',
    equipmentType: 'Tipo',
    sector: 'Setor',
    location: 'Localização',
    manufacturer: 'Fabricante',
    model: 'Modelo',
    serialNumber: 'Nº de série',
    calibrationDate: 'Data da calibração',
    nextCalibrationDate: 'Próxima calibração',
    notes: 'Observações',
    chooseStatus: 'Status',
  },
  en: {
    brandTitle: 'TagCheck • Smart Asset Tracking',
    brandSubtitle: 'Powered by Rovix Automation™ ⚡',
    heroTitle: 'Painel',
    heroText: 'Complete registration, lookup and management for equipment and instruments.',
    apiOk: 'API online',
    apiFail: 'API unavailable',
    version: 'Version',
    total: 'Total',
    withPhoto: 'With photo',
    noPhoto: 'Without photo',
    formTitle: 'Register equipment',
    searchTitle: 'Search by TAG',
    searchPlaceholder: 'Ex.: TESTE-001',
    searchButton: 'Search',
    listTitle: 'Equipment list',
    refresh: 'Refresh list',
    create: 'Create',
    creating: 'Creating...',
    tag: 'TAG',
    name: 'Name',
    photo: 'Photo',
    noImage: 'No image',
    qr: 'QR',
    actions: 'Actions',
    openViewer: 'Open Viewer',
    openSheet: 'Open sheet',
    status: 'Status',
    active: 'Active',
    loading: 'Loading Admin...',
    listLoading: 'Loading equipment...',
    noItems: 'No equipment registered yet.',
    typeTag: 'Enter TAG, name and select a photo.',
    createSuccess: 'Equipment created successfully.',
    createError: 'Failed to create equipment.',
    listError: 'Failed to load list.',
    searchError: 'No equipment found for this TAG.',
    apiCheck: 'Checking API...',
    viewer: 'Viewer',
    logout: 'Logout',
    loginTitle: 'Admin Login',
    loginSubtitle: 'Protected access to the management panel.',
    username: 'Email or legacy username',
    company: 'Company',
    selectCompany: 'Select company',
    companySubtitle: 'Choose a company to access the panel.',
    companyDenied: 'Company access is not authorized.',
    backToLogin: 'Back to login',
    password: 'Password',
    loginButton: 'Sign in',
    loginLoading: 'Signing in...',
    loginError: 'Failed to sign in.',
    loginSuccess: 'Signed in successfully.',
    edit: 'Edit',
    delete: 'Delete',
    save: 'Save',
    cancel: 'Cancel',
    editMode: 'Edit mode',
    updateSuccess: 'Equipment updated successfully.',
    updateError: 'Failed to update equipment.',
    deleteConfirmTitle: 'Confirm deletion',
    deleteConfirmText: 'Do you want to delete this equipment?',
    deleteSuccess: 'Equipment deleted successfully.',
    deleteError: 'Failed to delete equipment.',
    preview: 'Preview',
    selectedPhoto: 'Selected photo',
    clearPhoto: 'Clear photo',
    searchResult: 'Search result',
    equipmentType: 'Type',
    sector: 'Sector',
    location: 'Location',
    manufacturer: 'Manufacturer',
    model: 'Model',
    serialNumber: 'Serial number',
    calibrationDate: 'Calibration date',
    nextCalibrationDate: 'Next calibration',
    notes: 'Notes',
    chooseStatus: 'Status',
  }
};

// Discard the previous persistent login; require a fresh server-issued session.
localStorage.removeItem("tagcheck_admin_auth_token");
localStorage.removeItem('tagcheck_admin_auth_user');

const state = {
  language: window.TAGCHECK_I18N.language,
  authToken: sessionStorage.getItem(CONFIG.STORAGE_KEYS.authToken) || '',
  authUser: sessionStorage.getItem(CONFIG.STORAGE_KEYS.authUser) || '',
  companyName: '',
  companyId: null,
  userId: null,
  pendingOfflineCount: 0,
  isSuperadmin: false,
  role: '',
  apiSuccessVersion: 0,
  showSuperadmin: false,
  pendingPassword: sessionStorage.getItem(CONFIG.STORAGE_KEYS.authToken + '.password_change') || '',
  pendingSelection: null,
  items: [],
  units: [],
  selectedUnitId: '',
  categories: [],
  categoryTree: [],
  expandedCategories: new Set(),
  selectedCategoryId: '',
  apiReachable: null,
  createPreviewUrl: '',
  createPhotoFile: null,
  createForm: {
    tag: '',
    name: '',
    equipment_type: '',
    sector: '',
    location: '',
    manufacturer: '',
    model: '',
    serial_number: '',
    calibration_date: '',
    next_calibration_date: '',
    status: 'Ativo',
    notes: '',
    category_id: ''
  },
  editingId: null,
  editDraft: null,
  deleteTargetId: null
};

window.TAGCHECK_ADMIN_STATE = state;

function t(key) {
  return tcL(I18N.pt[key] || key);
}

function setLanguage(lang) {
  window.TAGCHECK_I18N.setLanguage(lang);
}

function syncHeaderLanguage() {
  document.querySelector('.topbar-actions').classList.toggle('hidden', !!state.pendingPassword);
  document.getElementById('brandTitle').textContent = 'TAGCHECK';
  document.getElementById('brandSubtitle').textContent = state.authToken ? '' : t('brandSubtitle');
  document.getElementById('companyAdminButton').classList.toggle('hidden', !state.authToken || state.role !== 'company_admin' || state.isSuperadmin);
  document.querySelector('.footer-note')?.classList.toggle('hidden', !!state.authToken);
  for (const [lang, id] of [['pt','langPt'], ['en','langEn'], ['es','langEs']]) {
    const button = document.getElementById(id), active = state.language === lang;
    button.className = active ? 'secondary-button lang-button active' : 'outline-button lang-button';
    button.setAttribute('aria-pressed', String(active));
  }
  openViewerButton.textContent = tcL('Viewer');
  if (openCampoButton) {
    openCampoButton.textContent = tcL('Cadastro Offline');
    openCampoButton.classList.toggle('hidden', !state.authToken);
  }
  const taggingButton = document.getElementById('openTaggingButton');
  if (taggingButton) {
    taggingButton.textContent = tcL('Tagueamento');
    taggingButton.classList.toggle('hidden', !state.authToken);
  }
  const modulesButton = document.getElementById('moduleHomeButton');
  if (modulesButton) {
    modulesButton.textContent = moduleMenuLabels().title;
    modulesButton.classList.toggle('hidden', !state.authToken);
  }
  logoutButton.textContent = t('logout');
  logoutButton.classList.toggle('hidden', !state.authToken);
  document.getElementById('maintenanceButton').classList.toggle('hidden', !state.authToken || !state.companyId || !!state.pendingPassword);
  const company = document.getElementById('activeCompany');
  company.textContent = state.companyName ? `${t('company')}: ${state.companyName}` : '';
  company.classList.toggle('hidden', !state.authToken || !state.companyName);
  const profile = document.getElementById('activeUserProfile');
  if (profile) {
    const labels = {company_admin:'Administrador', supervisor:'Supervisor', operator:'Operador', viewer:'Somente leitura'};
    const role = state.isSuperadmin ? tcL('Superadministrador') : tcL(labels[state.role] || '');
    profile.textContent = state.authToken ? `${tcL('Usuário')}: ${state.authUser || '—'} · ${tcL('Perfil')}: ${role || '—'}` : '';
    profile.classList.toggle('hidden', !state.authToken || !!state.pendingPassword);
  }
  document.getElementById('superadminButton').classList.toggle('hidden', !state.authToken || !state.isSuperadmin);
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

function buildUrl(base, path) {
  return `${base.replace(/\/$/, '')}${path}`;
}

function getAuthHeaders(extra = {}) {
  if (!state.authToken) return extra;
  return {
    ...extra,
    Authorization: `Bearer ${state.authToken}`
  };
}

function resetCreateForm() {
  state.createPreviewUrl = '';
  state.createPhotoFile = null;
  state.createForm = {
    tag: '',
    name: '',
    equipment_type: '',
    sector: '',
    location: '',
    manufacturer: '',
    model: '',
    serial_number: '',
    calibration_date: '',
    next_calibration_date: '',
    status: 'Ativo',
    notes: ''
    ,category_id: ''
  };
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

async function requestOnce(url, options = {}, timeoutMs = CONFIG.REQUEST_TIMEOUT_MS) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const response = await fetch(url, { ...options, signal: controller.signal, cache: 'no-store' });
    if (response.ok) {
      state.apiReachable = true;
      state.apiSuccessVersion += 1;
      const badge = document.getElementById('apiStatusBadge');
      if (badge) badge.textContent = t('apiOk');
    }
    if (response.status === 401 && options.headers?.Authorization && !url.endsWith('/auth/change-password')) {
      logoutAdmin();
    }
    return response;
  } catch (error) {
    state.apiReachable = false;
    const badge = document.getElementById('apiStatusBadge');
    if (badge) badge.textContent = t('apiFail');
    throw error;
  } finally {
    clearTimeout(timer);
  }
}

async function pingApi() {
  try { await waitForRender(); state.apiReachable = true; }
  catch { state.apiReachable = false; }
  return state.apiReachable;
}

function canWriteEquipment() {
  return state.isSuperadmin || ['company_admin', 'supervisor', 'operator'].includes(state.role);
}

function canDeleteEquipment() {
  return state.isSuperadmin || ['company_admin', 'supervisor'].includes(state.role);
}

function canManageUnits() {
  return state.isSuperadmin || state.role === 'company_admin';
}

function normalizeItem(raw) {
  return {
    ...metrologyValues(raw),
    calibration_record: typeof raw.calibration_record === 'string' ? JSON.parse(raw.calibration_record || '{}') : (raw.calibration_record || {}),
    id: raw.id ?? null,
    tag: raw.tag ?? '-',
    name: raw.name ?? 'Instrumento',
    photo: raw.photo ?? null,
    equipment_type: raw.equipment_type ?? '',
    sector: raw.sector ?? '',
    location: raw.location ?? '',
    manufacturer: raw.manufacturer ?? '',
    model: raw.model ?? '',
    serial_number: raw.serial_number ?? '',
    calibration_date: raw.calibration_date ?? '',
    next_calibration_date: raw.next_calibration_date ?? '',
    status: raw.status ?? t('active'),
    notes: raw.notes ?? '',
    category_id: raw.category_id ?? '',
    category_path: Array.isArray(raw.category_path) ? raw.category_path : [],
    qr_payload: raw.qr_payload ?? ''
  };
}

async function loginAdmin(username, password) {
  const response = await fetchWithTimeout(buildUrl(CONFIG.API_BASE_URL, CONFIG.ENDPOINTS.login), {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Accept: 'application/json'
    },
    body: JSON.stringify(username.includes('@') ? { email: username, password } : { username, password })
  }, 120000);

  if (!response.ok) {
    throw new Error(t('loginError'));
  }

  return await response.json();
}

async function readIdentity(token = state.authToken) {
  const response = await fetchWithTimeout(buildUrl(CONFIG.API_BASE_URL, '/auth/me'), {
    headers: { Accept: 'application/json', Authorization: `Bearer ${token}` }
  });
  if (!response.ok) {
    logoutAdmin();
    throw new Error(t('loginError'));
  }
  const identity = await response.json();
  state.logoUrl = identity.logo_url;
  state.role = identity.role || '';
  state.companyId = identity.company_id == null ? null : Number(identity.company_id);
  state.userId = identity.user_id == null ? null : Number(identity.user_id);
  if (state.companyId && window.TAGCHECK_OFFLINE) {
    const expiresAt = window.TAGCHECK_OFFLINE.tokenExpiryMs(token) || (Date.now() + 8 * 60 * 60 * 1000);
    window.TAGCHECK_OFFLINE.saveContext({ company_id: state.companyId, company_name: identity.company_name, user_id: state.userId, email: identity.email || state.authUser, role: identity.role, is_superadmin: identity.is_superadmin === true, expires_at: expiresAt });
  }
  return identity;
}

async function finishLogin(result) {
  if (result.must_change_password) return requirePasswordChange(result.token);
  if (result.requires_company_selection) {
    state.pendingSelection = result;
    return renderCompanySelection();
  }
  if (!result.token) throw new Error(t('loginError'));
  const identity = await readIdentity(result.token);
  if (identity.must_change_password) return requirePasswordChange(result.token);
  state.authToken = result.token;
  state.authUser = result.username || identity.email;
  state.companyName = identity.company_name;
  state.isSuperadmin = identity.is_superadmin === true;
  state.pendingSelection = null;
  sessionStorage.setItem(CONFIG.STORAGE_KEYS.authToken, state.authToken);
  sessionStorage.setItem(CONFIG.STORAGE_KEYS.authUser, state.authUser);
  syncHeaderLanguage();
  await refreshCompanyLogo();
  await loadUnits();
  await loadCategories();
  await loadItems();
  if (state.authToken) renderApp();
}

function requirePasswordChange(token) {
  logoutAdmin();
  state.pendingPassword = token;
  sessionStorage.setItem(CONFIG.STORAGE_KEYS.authToken + '.password_change', token);
  renderPasswordChange();
}

function renderPasswordChange() {
  syncHeaderLanguage();
  app.innerHTML = tcH`<section class="login-shell"><form id="changePasswordForm" class="card login-card">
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
  document.getElementById('cancelPasswordChange').addEventListener('click', logoutAdmin);
  document.getElementById('changePasswordForm').addEventListener('submit', async event => {
    event.preventDefault();
    const form = event.currentTarget;
    const token = state.pendingPassword;
    const controls = [...form.querySelectorAll('button')];
    controls.forEach(button => button.disabled = true);
    try {
      const response = await fetchWithTimeout(buildUrl(CONFIG.API_BASE_URL, '/auth/change-password'), {
        method: 'POST', headers: {'Content-Type': 'application/json', Authorization: `Bearer ${token}`},
        body: JSON.stringify(Object.fromEntries(new FormData(form)))
      });
      const result = await response.json();
      if (token !== state.pendingPassword) return;
      if (!response.ok) throw new Error(typeof result.detail === 'string' ? result.detail : tcL('Verifique as senhas. A nova senha deve ter pelo menos 12 caracteres.'));
      state.pendingPassword = '';
      sessionStorage.removeItem(CONFIG.STORAGE_KEYS.authToken + '.password_change');
      syncHeaderLanguage();
      await finishLogin(result);
    } catch (error) {
      if (token === state.pendingPassword) document.getElementById('passwordFeedback').textContent = tcL(error.message);
      else renderCurrentView();
    } finally {
      form.reset();
      controls.forEach(button => button.disabled = false);
    }
  });
}

function renderCompanySelection(notice = '') {
  app.innerHTML = tcH`
    <section class="login-shell">
      <form id="companyForm" class="card login-card">
        <div><h2 class="login-title">${t('selectCompany')}</h2>
          <p class="login-subtitle">${t('companySubtitle')}</p></div>
        <label for="companySelect">${t('company')}</label>
        <select id="companySelect" class="input" required>
          ${state.pendingSelection.companies.map(company =>
            tcH`<option value="${escapeHtml(company.id)}">${escapeHtml(company.name)}</option>`).join('')}
        </select>
        <div class="inline-actions">
          <button id="selectCompanyButton" class="primary-button" type="submit">${t('loginButton')}</button>
          <button id="cancelCompanyButton" class="outline-button" type="button">${t('backToLogin')}</button>
        </div>
        <div role="alert">${notice}</div>
      </form>
    </section>`;
  document.getElementById('cancelCompanyButton').addEventListener('click', logoutAdmin);
  document.getElementById('companyForm').addEventListener('submit', async event => {
    event.preventDefault();
    const button = document.getElementById('selectCompanyButton');
    const cancel = document.getElementById('cancelCompanyButton');
    button.disabled = cancel.disabled = true;
    try {
      const response = await fetchWithTimeout(buildUrl(CONFIG.API_BASE_URL, '/auth/select-company'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${state.pendingSelection.selection_token}` },
        body: JSON.stringify({ company_id: Number(document.getElementById('companySelect').value) })
      });
      if (!response.ok) throw new Error(t(response.status === 403 ? 'companyDenied' : 'loginError'));
      await finishLogin(await response.json());
    } catch (error) {
      renderCurrentView(tcH`<div class="notice error">${escapeHtml(tcL(error.message))}</div>`);
    }
  });
}

async function loadItems() {
  const params = [];
  if (state.selectedUnitId) params.push(`unit_id=${encodeURIComponent(state.selectedUnitId)}`);
  if (state.selectedCategoryId) params.push(`category_id=${encodeURIComponent(state.selectedCategoryId)}`, 'include_children=true');
  const path = params.length ? `${CONFIG.ENDPOINTS.list}?${params.join('&')}` : CONFIG.ENDPOINTS.list;
  const snapshotKey = `items:${state.selectedUnitId || 'all'}:${state.selectedCategoryId || 'all'}`;
  let serverItems = [];
  try {
    const response = await fetchWithTimeout(buildUrl(CONFIG.API_BASE_URL, path), {
      headers: getAuthHeaders({ Accept: 'application/json' })
    });
    if (!response.ok) throw new Error(t('listError'));
    const data = await response.json();
    serverItems = Array.isArray(data) ? data.map(normalizeItem) : [];
    if (state.companyId && window.TAGCHECK_OFFLINE) { try { await window.TAGCHECK_OFFLINE.putSnapshot(state.companyId, snapshotKey, serverItems); } catch (_) {} }
  } catch (error) {
    if (!state.companyId || !window.TAGCHECK_OFFLINE || state.apiReachable !== false) throw error;
    const cached = await window.TAGCHECK_OFFLINE.getSnapshot(state.companyId, snapshotKey, []);
    serverItems = Array.isArray(cached) ? cached.map(normalizeItem) : [];
  }
  let queued = [];
  if (state.companyId && window.TAGCHECK_OFFLINE) {
    queued = await window.TAGCHECK_OFFLINE.listQueue(state.companyId);
    state.pendingOfflineCount = queued.length;
  }
  const localItems = queued.map(row => normalizeItem({
    ...(row.payload || {}),
    id: row.local_id,
    photo: row.photo ? URL.createObjectURL(row.photo) : null,
    offline_pending: true,
    offline_status: row.status,
    status: row.status === 'sync_error' ? tcL('Erro de sincronização') : tcL('Pendente de sincronização')
  }));
  state.items = [...localItems, ...serverItems];
  return state.items;
}

async function loadCategories() {
  let data = [];
  try {
    const response = await fetchWithTimeout(buildUrl(CONFIG.API_BASE_URL, '/asset-categories/tree'), {
      headers: getAuthHeaders({ Accept: 'application/json' })
    });
    if (!response.ok) throw new Error(t('listError'));
    data = await response.json();
    if (state.companyId && window.TAGCHECK_OFFLINE) { try { await window.TAGCHECK_OFFLINE.putSnapshot(state.companyId, 'categories', data); } catch (_) {} }
  } catch (error) {
    if (!state.companyId || !window.TAGCHECK_OFFLINE || state.apiReachable !== false) throw error;
    data = await window.TAGCHECK_OFFLINE.getSnapshot(state.companyId, 'categories', []);
  }
  state.categoryTree = Array.isArray(data) ? data : [];
  state.categories = [];
  const flatten = (nodes, parent = null) => (nodes || []).forEach(node => {
    state.categories.push({...node, parent_id: parent});
    flatten(node.children, node.id);
  });
  flatten(state.categoryTree);
  return state.categories;
}

function categoryOptions(selected = '') {
  const rows = [...state.categories].sort((a, b) => (a.parent_id || 0) - (b.parent_id || 0) || a.sort_order - b.sort_order || a.name.localeCompare(b.name));
  const byParent = new Map();
  rows.forEach(row => byParent.set(row.parent_id || 0, [...(byParent.get(row.parent_id || 0) || []), row]));
  const result = [];
  const walk = (parent, depth) => (byParent.get(parent) || []).forEach(row => {
    result.push(tcH`<option value="${escapeHtml(row.id)}" ${String(row.id) === String(selected) ? 'selected' : ''}>${'&nbsp;'.repeat(depth * 4)}${escapeHtml(row.name)}${row.asset_count ? ` (${row.asset_count})` : ''}</option>`);
    walk(row.id, depth + 1);
  });
  walk(0, 0);
  return result.join('');
}

function categoryManagerHtml() {
  if (!state.categories.length && !canManageUnits()) return '';
  const node = (c, depth = 0) => {
    const open = state.expandedCategories.has(c.id);
    const children = (c.children || []).map(child => node(child, depth + 1)).join('');
    return tcH`<div class="category-node" style="--depth:${depth}"><button type="button" class="tree-toggle" data-category-expand="${c.id}" aria-expanded="${open}">${children ? (open ? '▾' : '▸') : '·'}</button><button type="button" class="category-name ${String(state.selectedCategoryId) === String(c.id) ? 'selected' : ''}" data-category-id="${c.id}">${escapeHtml(c.name)} <span>(${c.asset_count || 0})</span></button>${canManageUnits() ? tcH`<details class="category-actions"><summary aria-label="Ações">⋮</summary><div class="category-menu"><button type="button" data-category-sub="${c.id}">Nova subcategoria</button><button type="button" data-category-edit="${c.id}">Editar</button><button type="button" data-category-active="${c.id}" data-active="${!c.active}">${c.active ? tcL('Desativar') : tcL('Ativar')}</button><button type="button" data-category-delete="${c.id}">Excluir</button></div></details>` : ''}${open && children ? tcH`<div class="category-children">${children}</div>` : ''}</div>`;
  };
  const form = canManageUnits() ? tcH`<div id="categoryModal" class="category-modal" hidden><form id="categoryForm" class="compact-form"><label>Nome<input id="categoryNameInput" class="input" required maxlength="200"/></label><label>Categoria pai<select id="categoryParentInput" class="input"><option value="">Nenhuma — categoria raiz</option>${categoryOptions('')}</select></label><div class="inline-actions"><button class="primary-button compact-button" type="submit">Salvar</button><button id="cancelCategoryForm" class="outline-button compact-button" type="button">Cancelar</button></div></form></div>` : '';
  return tcH`<div class="card panel asset-manager"><div class="inline-actions compact-heading" style="justify-content:space-between"><h3>Gerenciador de ativos</h3>${canManageUnits() ? tcH('<button id="newCategoryButton" class="primary-button compact-button" type="button">+ Categoria</button>') : ''}</div>${form}
    <div class="asset-manager-grid"><div class="category-column"><div class="category-tree"><button type="button" class="category-name all-assets ${!state.selectedCategoryId ? 'selected' : ''}" data-all-categories="true">TODOS OS ATIVOS</button>${state.categoryTree.map(c => node(c)).join('')}</div></div><div class="asset-content-column"><div class="compact-category-filter"><label for="categoryFilter">Categoria</label><select id="categoryFilter" class="input"><option value="">Todos os ativos</option>${categoryOptions(state.selectedCategoryId)}</select></div><div><p class="subtle">Selecione uma categoria para mostrar ativos do ramo.</p><div id="categoryFeedback"></div></div></div></div></div>`;
}
async function loadUnits() {
  let data = [];
  try {
    const response = await fetchWithTimeout(buildUrl(CONFIG.API_BASE_URL, '/units'), {
      headers: getAuthHeaders({ Accept: 'application/json' })
    });
    if (!response.ok) throw new Error(t('listError'));
    data = await response.json();
    if (state.companyId && window.TAGCHECK_OFFLINE) { try { await window.TAGCHECK_OFFLINE.putSnapshot(state.companyId, 'units', data); } catch (_) {} }
  } catch (error) {
    if (!state.companyId || !window.TAGCHECK_OFFLINE || state.apiReachable !== false) throw error;
    data = await window.TAGCHECK_OFFLINE.getSnapshot(state.companyId, 'units', []);
  }
  state.units = Array.isArray(data) ? data : [];
  if (!state.units.some(unit => String(unit.id) === String(state.selectedUnitId))) state.selectedUnitId = '';
  return state.units;
}

async function searchByTag(tag) {
  const cleanTag = normalizeText(tag);
  if (!cleanTag) throw new Error(t('typeTag'));

  localStorage.setItem(CONFIG.STORAGE_KEYS.lastSearch, cleanTag);

  const searchPath = buildUrl(CONFIG.API_BASE_URL,
    CONFIG.ENDPOINTS.byTag.replace(':tag', encodeURIComponent(cleanTag)));
  const searchParams = [];
  if (state.selectedCategoryId) searchParams.push(`category_id=${encodeURIComponent(state.selectedCategoryId)}`, 'include_children=true');
  const url = `${searchPath}${searchParams.length ? `?${searchParams.join('&')}` : ''}`;

  const response = await fetchWithTimeout(url, {
    headers: getAuthHeaders({ Accept: 'application/json' })
  });

  if (!response.ok) throw new Error(t('searchError'));

  const data = await response.json();
  return normalizeItem(data);
}

async function createEquipment(formData) {
  const response = await fetchWithTimeout(buildUrl(CONFIG.API_BASE_URL, CONFIG.ENDPOINTS.create), {
    method: 'POST',
    headers: getAuthHeaders(),
    body: formData
  });

  if (!response.ok) {
    const text = await response.text();
    throw new Error(text || t('createError'));
  }

  const data = await response.json();
  return normalizeItem(data);
}

async function updateEquipment(id, formData) {
  const response = await fetchWithTimeout(`${CONFIG.API_BASE_URL}/equipment/${id}`, {
    method: 'PUT',
    headers: getAuthHeaders(),
    body: formData
  });

  if (!response.ok) {
    const text = await response.text();
    throw new Error(text || t('updateError'));
  }

  return await response.json().catch(() => ({ ok: true }));
}

async function deleteEquipment(id) {
  const response = await fetchWithTimeout(buildUrl(CONFIG.API_BASE_URL, `/equipment/${id}`), {
    method: 'DELETE',
    headers: getAuthHeaders({ Accept: 'application/json' })
  });

  if (response.ok) return response.json().catch(() => ({}));

  const error = await response.json().catch(() => null);
  if (response.status === 409) {
    if (error?.detail?.code === 'equipment_has_maintenance_plan') {
      throw new Error(tcL('Este equipamento está vinculado a um plano de manutenção. Para retirá-lo de uso, edite o equipamento e selecione Inativo no campo Status.'));
    }
    throw new Error(tcL('A exclusão foi bloqueada por um conflito com outro registro.'));
  }
  if (response.status === 401) throw new Error(tcL('Sua sessão expirou. Entre novamente para excluir o equipamento.'));
  if (response.status === 403) throw new Error(tcL('Seu perfil não tem permissão para excluir este equipamento.'));
  if (response.status === 404) throw new Error(tcL('Equipamento não encontrado. Atualize a lista antes de tentar novamente.'));
  throw new Error(t('deleteError'));
}

function viewerUrlForTag(tag) {
  const url = new URL(CONFIG.VIEWER_BASE_URL);
  url.searchParams.set('tag', tag);
  url.searchParams.set('lang', state.language);
  return url.toString();
}

function buildQrPayload(item) {
  if (item.qr_payload && String(item.qr_payload).trim()) {
    return String(item.qr_payload).trim();
  }

  return `TAGCHECK | MODO HIBRIDO
TAG: ${item.tag}
NOME: ${item.name}
TIPO: ${item.equipment_type || '-'}
CALIBRACAO: ${item.next_calibration_date || item.calibration_date || '-'}
DADOS MINIMOS PORQUE TA OFFLINE`;
}

function qrHtml(tag) {
  const qrId = `qr-${String(tag).replace(/[^a-zA-Z0-9_-]/g, '')}`;
  return tcH`
    <div>
      <div class="qr-box"><canvas id="${qrId}"></canvas></div>
      <a class="qr-link" href="${viewerUrlForTag(tag)}" target="_blank" rel="noopener noreferrer">${t('openSheet')}</a>
    </div>
  `;
}

function statusPill(status) {
  const value = status || 'Ativo';
  const appearance = value === 'Ativo' ? 'status-ok' : 'status-neutral';
  return tcH`<span class="status-pill ${appearance}">${escapeHtml(tcL(value))}</span>`;
}

function photoHtml(item) {
  if (!item.photo) {
    return tcH`<div class="thumb-fallback">${t('noImage')}</div>`;
  }
  return `<img class="thumb" src="${escapeHtml(item.photo)}" alt="${escapeHtml(item.name)}" />`;
}

function getItemById(id) {
  return state.items.find((item) => item.id === id) || null;
}

function createPreviewBlock() {
  if (!state.createPreviewUrl) {
    return tcH`
      <div class="image-upload-box empty">
        <div class="image-upload-placeholder">${t('preview')}</div>
      </div>
    `;
  }

  return tcH`
    <div class="image-upload-box">
      <img class="image-preview" src="${escapeHtml(state.createPreviewUrl)}" alt="${t('selectedPhoto')}" />
    </div>
    <div class="inline-actions">
      <button type="button" id="clearCreatePhoto" class="outline-button">${t('clearPhoto')}</button>
    </div>
  `;
}

function searchResultHtml() {
  return tcH`<div id="searchFeedback"></div>`;
}

function createAdditionalFields(prefix, values) {
  const calibrationType = 'date';
  const nextCalibrationType = 'date';

  return tcH`
    <div class="grid-2">
      <input id="${prefix}TypeInput" class="input" placeholder="${t('equipmentType')}" value="${escapeHtml(values.equipment_type || '')}" />
      <input id="${prefix}SectorInput" class="input" placeholder="${t('sector')}" value="${escapeHtml(values.sector || '')}" />
      <input id="${prefix}LocationInput" class="input" placeholder="${t('location')}" value="${escapeHtml(values.location || '')}" />
      <input id="${prefix}ManufacturerInput" class="input" placeholder="${t('manufacturer')}" value="${escapeHtml(values.manufacturer || '')}" />
      <input id="${prefix}ModelInput" class="input" placeholder="${t('model')}" value="${escapeHtml(values.model || '')}" />
      <input id="${prefix}SerialInput" class="input" placeholder="${t('serialNumber')}" value="${escapeHtml(values.serial_number || '')}" />
      <input id="${prefix}CalibrationDateInput" class="input" type="${calibrationType}" placeholder="${t('calibrationDate')}" value="${escapeHtml(values.calibration_date || '')}" />
      <input id="${prefix}NextCalibrationDateInput" class="input" type="${nextCalibrationType}" placeholder="${t('nextCalibrationDate')}" value="${escapeHtml(values.next_calibration_date || '')}" />
      ${prefix === 'create' ? `<input id="createStatusInput" class="input" placeholder="${t('chooseStatus')}" value="${escapeHtml(values.status || 'Ativo')}" />` : ''}
      <label>Categoria<select id="${prefix}CategoryInput" class="input"><option value="">Sem categoria</option>${categoryOptions(values.category_id || '')}</select></label>
      <input id="${prefix}NotesInput" class="input" placeholder="${t('notes')}" value="${escapeHtml(values.notes || '')}" />
    </div>
    ${prefix === 'edit' ? metrologyHtml(prefix, values) : ''}<button type="button" class="outline-button" onclick="openCalibration('${prefix}')">Certificado e leituras — abrir janela</button>
  `;
}

function renderEditableRow(item) {
  const draft = state.editDraft || {
    ...metrologyValues(item),
    calibration_record: item.calibration_record || {},
    tag: item.tag,
    name: item.name,
    equipment_type: item.equipment_type || '',
    sector: item.sector || '',
    location: item.location || '',
    manufacturer: item.manufacturer || '',
    model: item.model || '',
    serial_number: item.serial_number || '',
    calibration_date: item.calibration_date || '',
    next_calibration_date: item.next_calibration_date || '',
    status: item.status || 'Ativo',
    notes: item.notes || '',
    category_id: item.category_id || '',
    photoFile: null,
    previewUrl: item.photo || ''
  };

  const currentStatus = draft.status || 'Ativo';
  const statusOptions = [...new Set(['Ativo', 'Inativo', currentStatus])];

  return tcH`
    <tr class="edit-row">
      <td class="code-soft">${escapeHtml(item.id)}</td>
      <td colspan="6">
        <div class="panel edit-panel">
          <div class="grid-2">
            <input id="editTagInput" class="input table-input" value="${escapeHtml(draft.tag)}" placeholder="${t('tag')}" />
            <input id="editNameInput" class="input table-input" value="${escapeHtml(draft.name)}" placeholder="${t('name')}" />
          </div>

          <label for="editStatusInput">${t('chooseStatus')}
            <select id="editStatusInput" class="input">
              ${statusOptions.map(status => `<option value="${escapeHtml(status)}" ${status === currentStatus ? 'selected' : ''}>${escapeHtml(tcL(status))}</option>`).join('')}
            </select>
          </label>

          ${createAdditionalFields('edit', draft)}

          <div class="edit-photo-stack">
            ${draft.previewUrl
              ? `<img class="thumb thumb-large" src="${escapeHtml(draft.previewUrl)}" alt="${escapeHtml(draft.name)}" />`
              : tcH`<div class="thumb-fallback thumb-large">${t('noImage')}</div>`}
            <input id="editPhotoInput" class="file-input compact-file" type="file" accept="image/*" />
          </div>

          <div class="inline-actions">
            <button class="primary-button" id="saveEditButton">${t('save')}</button>
            <button class="outline-button" id="cancelEditButton">${t('cancel')}</button>
          </div>
          <div id="editFeedback" role="alert" tabindex="-1" hidden></div>
        </div>
      </td>
    </tr>
  `;
}

function renderRows(items) {
  if (!items.length) {
    return tcH`
      <tr>
        <td colspan="7">
          <div class="empty-state">${t('noItems')}</div>
        </td>
      </tr>
    `;
  }

  return items.map((item) => {
    if (canWriteEquipment() && state.editingId === item.id && !item.offline_pending) {
      return renderEditableRow(item);
    }

    const actions = item.offline_pending
      ? tcH`<span class="muted">${escapeHtml(item.offline_status === 'sync_error' ? tcL('Erro — tentar sincronizar') : tcL('Aguardando internet'))}</span>`
      : tcH`<button class="secondary-button" onclick="downloadMasterReport(${item.id})">Relatório mestre</button>${canWriteEquipment() ? tcH`<button class="secondary-button" onclick="startEditItem(${item.id})">${t('edit')}</button>` : ''}${canDeleteEquipment() ? tcH`<button class="danger-button" onclick="askDeleteItem(${item.id})">${t('delete')}</button>` : ''}`;

    return tcH`
      <tr>
        <td class="code-soft">${escapeHtml(item.id)}</td>
        <td><strong>${escapeHtml(item.tag)}</strong></td>
        <td>
          <strong>${escapeHtml(item.name)}</strong>
          <div class="muted">${escapeHtml(item.equipment_type || '')}</div>
          <div class="muted">${escapeHtml(item.model || '')}</div>
          <div class="muted">${escapeHtml(item.serial_number || '')}</div>
          <div class="muted">${escapeHtml((item.category_path || []).join(' > ') || tcL('Sem categoria'))}</div>
        </td>
        <td>${photoHtml(item)}</td>
        <td>${statusPill(item.status)}</td>
        <td>${item.offline_pending ? tcH('<span class="muted">Após sincronizar</span>') : qrHtml(item.tag)}</td>
        <td><div class="inline-actions">${actions}</div></td>
      </tr>
    `;
  }).join('');
}
function renderDeleteConfirm() {
  if (!canDeleteEquipment() || !state.deleteTargetId) return '';

  const item = getItemById(state.deleteTargetId);
  if (!item) return '';

  return tcH`
    <div class="card panel danger-panel">
      <h3>${t('deleteConfirmTitle')}</h3>
      <div class="notice error">
        ${t('deleteConfirmText')}<br>
        <strong>${escapeHtml(item.tag)} • ${escapeHtml(item.name)}</strong>
      </div>
      <p class="subtle">${t('deleteArchiveNotice')}</p>
      <div class="inline-actions">
        <button type="button" class="danger-button" id="confirmDeleteButton">${t('delete')}</button>
        <button type="button" class="outline-button" id="cancelDeleteButton">${t('cancel')}</button>
      </div>
      <div id="deleteFeedback" role="alert" tabindex="-1" hidden></div>
    </div>
  `;
}

function renderLogin(notice = '') {
  app.innerHTML = tcH`
    <section class="login-shell">
      <form id="loginForm" class="card login-card">
        <div>
          <h2 class="login-title">${t('loginTitle')}</h2>
          <p class="login-subtitle">${t('loginSubtitle')}</p>
        </div>

        <div class="login-stack">
          <input id="loginUserInput" class="input" aria-label="${t('username')}" placeholder="${t('username')}" autocomplete="username" autocapitalize="none" required />
          <input id="loginPassInput" class="input" aria-label="${t('password')}" placeholder="${t('password')}" type="password" autocomplete="current-password" required />
        </div>

        <div class="inline-actions">
          <button id="loginButton" class="primary-button">${t('loginButton')}</button>
        </div>

        <button type="button" class="outline-button" onclick="TAGCHECK_ACCESS.forgot()">Esqueci minha senha</button><div id="loginFeedback" role="alert">${notice}</div>
      </form>
    </section>
  `;

  bindLoginEvents();
}

function renderApp(notice = '', equipmentNotice = '') {
  if (state.pendingPassword) return renderPasswordChange();
  if (document.body.dataset.page === 'maintenance' && state.authToken && state.companyId && window.openMaintenance) return window.openMaintenance();
  const total = state.items.length;
  const withPhoto = state.items.filter((x) => !!x.photo).length;
  const noPhoto = total - withPhoto;
  const apiBadge = state.apiReachable
    ? tcH`<span id="apiStatusBadge" class="badge">${t('apiOk')}</span>`
    : tcH`<span id="apiStatusBadge" class="badge">${t('apiFail')}</span>`;

  app.innerHTML = tcH`
    <section class="screen">
      <div class="card hero">
        <div>
          <h2>${t('heroTitle')}</h2>
          <p class="subtle">${t('heroText')}</p><button type="button" class="outline-button" onclick="requirePasswordChange(state.authToken)">Trocar minha senha</button>
        </div>

        <div class="badge-row">
          <span class="badge">${t('version')} ${escapeHtml(CONFIG.APP_VERSION)}</span>
          ${apiBadge}
          ${state.editingId ? tcH`<span class="badge">${t('editMode')}</span>` : ''}
        </div>

        <div class="grid-3">
          <div class="kpi">
            <div class="kpi-label">${t('total')}</div>
            <strong>${total}</strong>
          </div>
          <div class="kpi">
            <div class="kpi-label">${t('withPhoto')}</div>
            <strong>${withPhoto}</strong>
          </div>
          <div class="kpi">
            <div class="kpi-label">${t('noPhoto')}</div>
            <strong>${noPhoto}</strong>
          </div>
        </div>
      </div>

      <div class="grid-2">
        ${canWriteEquipment() ? tcH`<div class="card panel">
          <h3>${t('formTitle')}</h3>
          <input id="tagInput" class="input" placeholder="${t('tag')}" value="${escapeHtml(state.createForm.tag)}" />
          <input id="nameInput" class="input" placeholder="${t('name')}" value="${escapeHtml(state.createForm.name)}" />

          ${createAdditionalFields('create', state.createForm)}

          <input id="photoInput" class="file-input" type="file" accept="image/*" />
          ${createPreviewBlock()}
          <div class="inline-actions">
            <button id="createButton" class="primary-button">${t('create')}</button>
          </div>
          <div id="createFeedback" role="status">${notice}</div>
        </div>` : ''}

        <div class="search-category-stack"><div class="card panel">
          ${!canWriteEquipment() ? notice : ''}
          <h3>${t('searchTitle')}</h3>
          <input id="searchTagInput" class="input" placeholder="${t('searchPlaceholder')}" value="${escapeHtml(localStorage.getItem(CONFIG.STORAGE_KEYS.lastSearch) || '')}" />
          <div class="inline-actions">
            <button id="searchButton" class="secondary-button">${t('searchButton')}</button>
            <button id="refreshButton" class="outline-button">${t('refresh')}</button>
          </div>
          ${searchResultHtml()}
        </div>
        ${canWriteEquipment() ? tcH`<div class="card panel create-metrology-card">${metrologyHtml('create', state.createForm)}</div>` : ''}
        ${categoryManagerHtml()}</div>
      </div>

      <div class="card panel">
        <label for="unitFilter">Unidade</label>
        <select id="unitFilter" class="input">
          <option value="">Todas as unidades</option>
          ${state.units.map(unit => tcH`<option value="${escapeHtml(unit.id)}" ${String(unit.id) === String(state.selectedUnitId) ? 'selected' : ''}>${escapeHtml(unit.name)}</option>`).join('')}
        </select>
        <small class="subtle">Equipamentos sem unidade aparecem em “Todas as unidades”.</small>
      </div>

      ${canManageUnits() ? tcH`<div class="card panel" id="unitManagement">
        <h3>Unidades</h3>
        <form id="unitCreateForm" class="inline-actions">
          <input id="unitName" class="input" aria-label="Nome da unidade" placeholder="Nome da unidade" required maxlength="200" />
          <input id="unitSlug" class="input" aria-label="Código da unidade" placeholder="Código da unidade" required maxlength="100" />
          <button class="primary-button" type="submit">Cadastrar unidade</button>
        </form>
        ${state.units.map(unit => tcH`<div class="inline-actions"><span>${escapeHtml(unit.name)}</span>
          <button class="outline-button" data-unit-toggle="${escapeHtml(unit.id)}" data-active="${unit.active ? 'false' : 'true'}">${unit.active ? tcL('Desativar') : tcL('Ativar')}</button></div>`).join('')}
        <div id="unitFeedback" role="alert"></div>
      </div>` : ''}
      ${renderDeleteConfirm()}

      <div class="card panel">
        <div class="inline-actions" style="justify-content: space-between; align-items: center;">
  <h3>${t('listTitle')}</h3>
  <div class="inline-actions"><button id="reportPdfButton" class="primary-button" type="button">GERAR PDF</button><button id="pdfButton" class="outline-button" type="button">Gerar PDF QR</button></div>
</div>
        <div id="equipmentActionFeedback" role="status" tabindex="-1" ${equipmentNotice ? '' : 'hidden'}>${equipmentNotice}</div>
        <div class="table-wrap">
          <table>
            <thead>
              <tr>
                <th>ID</th>
                <th>${t('tag')}</th>
                <th>${t('name')}</th>
                <th>${t('photo')}</th>
                <th>${t('status')}</th>
                <th>${t('qr')}</th>
                <th>${t('actions')}</th>
              </tr>
            </thead>
            <tbody>
              ${renderRows(state.items)}
            </tbody>
          </table>
        </div>
      </div>

      <div class="footer-note">Admin V7 • TagCheck • Smart Asset Tracking</div>
    </section>
  `;

  bindEvents();
  renderQRCodes();
}

async function showEquipmentResult(message, tag, token) {
  let refreshWarning = '';
  try {
    await loadItems();
  } catch (_) {
    refreshWarning = tcH`<div class="notice error">${t('listError')}</div>`;
  }
  if (state.authToken !== token) return;

  renderApp('', tcH`<div class="notice success">${t(message)} <strong>${escapeHtml(tag)}</strong></div>${refreshWarning}`);
  document.getElementById('equipmentActionFeedback')?.focus();
}

function updateCreateFormState() {
  state.createForm.tag = normalizeText(document.getElementById('tagInput')?.value);
  state.createForm.name = normalizeText(document.getElementById('nameInput')?.value);
  state.createForm.equipment_type = normalizeText(document.getElementById('createTypeInput')?.value);
  state.createForm.sector = normalizeText(document.getElementById('createSectorInput')?.value);
  state.createForm.location = normalizeText(document.getElementById('createLocationInput')?.value);
  state.createForm.manufacturer = normalizeText(document.getElementById('createManufacturerInput')?.value);
  state.createForm.model = normalizeText(document.getElementById('createModelInput')?.value);
  state.createForm.serial_number = normalizeText(document.getElementById('createSerialInput')?.value);
  state.createForm.calibration_date = normalizeText(document.getElementById('createCalibrationDateInput')?.value);
  state.createForm.next_calibration_date = normalizeText(document.getElementById('createNextCalibrationDateInput')?.value);
  state.createForm.status = normalizeText(document.getElementById('createStatusInput')?.value) || 'Ativo';
  state.createForm.notes = normalizeText(document.getElementById('createNotesInput')?.value);
  state.createForm.category_id = document.getElementById('createCategoryInput')?.value || '';
}

function bindCreateFormLiveState() {
  [
    'tagInput',
    'nameInput',
    'createTypeInput',
    'createSectorInput',
    'createLocationInput',
    'createManufacturerInput',
    'createModelInput',
    'createSerialInput',
    'createCalibrationDateInput',
    'createNextCalibrationDateInput',
    'createStatusInput',
    'createNotesInput',
    'createCategoryInput'
  ].forEach((id) => {
    document.getElementById(id)?.addEventListener('input', updateCreateFormState);
    document.getElementById(id)?.addEventListener('change', updateCreateFormState);
  });
}

function bindLoginEvents() {
  document.getElementById('loginForm')?.addEventListener('submit', async event => {
    event.preventDefault();
    const button = document.getElementById('loginButton');
    if (button.disabled) return;
    const username = normalizeText(document.getElementById('loginUserInput')?.value);
    const password = document.getElementById('loginPassInput')?.value || '';
    const feedback = document.getElementById('loginFeedback');

    if (!username || !password) {
      feedback.innerHTML = tcH`<div class="notice error">${t('loginError')}</div>`;
      return;
    }

    feedback.innerHTML = tcH`<div class="notice">${tcL('Conectando ao servidor.')}</div>`;
    button.disabled = true;

    try {
      const result = await loginAdmin(username, password);
      if (result.requires_company_selection) {
        state.pendingSelection = result;
        renderCompanySelection();
      } else {
        await finishLogin(result);
      }
    } catch (error) {
      const message = error.name === 'AbortError' || error instanceof TypeError
        ? tcL('O servidor não respondeu a tempo. Confira a conexão e tente entrar novamente.')
        : tcL(error.message) || t('loginError');
      renderCurrentView(tcH`<div class="notice error">${escapeHtml(message)}</div>`);
    }
  });
}

function bindEvents() {
  bindMetrology('create');
  bindMetrology('edit');
  const changeUnit = async (path, method, data) => {
    if (!canManageUnits()) return;
    try {
      const response = await fetchWithTimeout(buildUrl(CONFIG.API_BASE_URL, path), {
        method, headers: getAuthHeaders({'Content-Type': 'application/json'}), body: JSON.stringify(data)
      });
      if (!response.ok) throw new Error(tcL('Não foi possível salvar a unidade. Verifique os dados e permissões.'));
      await loadUnits();
      if (state.authToken) renderApp();
    } catch (error) {
      const feedback = document.getElementById('unitFeedback');
      if (feedback) feedback.textContent = tcL(error.message);
    }
  };
  document.getElementById('unitCreateForm')?.addEventListener('submit', event => {
    event.preventDefault();
    changeUnit('/units', 'POST', {name: document.getElementById('unitName').value, slug: document.getElementById('unitSlug').value});
  });
  document.querySelectorAll('[data-unit-toggle]').forEach(button => button.addEventListener('click', () => {
    changeUnit(`/units/${button.dataset.unitToggle}`, 'PATCH', {active: button.dataset.active === 'true'});
  }));
  bindCreateFormLiveState();

  document.getElementById('unitFilter')?.addEventListener('change', async event => {
    state.selectedUnitId = event.target.value;
    try {
      await loadItems();
      renderApp();
    } catch (error) {
      renderApp(tcH`<div class="notice error">${escapeHtml(tcL(error.message) || t('listError'))}</div>`);
    }
  });

  document.getElementById('categoryFilter')?.addEventListener('change', async event => {
    state.selectedCategoryId = event.target.value;
    try { await loadItems(); renderApp(); }
    catch (error) { renderApp(tcH`<div class="notice error">${escapeHtml(tcL(error.message) || t('listError'))}</div>`); }
  });
  document.querySelectorAll('[data-category-id]').forEach(button => button.addEventListener('click', async () => {
    state.selectedCategoryId = button.dataset.categoryId;
    await loadItems();
    renderApp();
  }));
  document.querySelectorAll('[data-category-expand]').forEach(button => button.addEventListener('click', () => {
    const id = Number(button.dataset.categoryExpand);
    if (state.expandedCategories.has(id)) state.expandedCategories.delete(id); else state.expandedCategories.add(id);
    renderApp();
  }));
  document.querySelector('[data-all-categories]')?.addEventListener('click', async () => { state.selectedCategoryId = ''; await loadItems(); renderApp(); });
  const showCategoryModal = parentId => { const modal = document.getElementById('categoryModal'); if (!modal) return; modal.hidden = false; const parent = document.getElementById('categoryParentInput'); if (parent) parent.value = String(parentId || ''); document.getElementById('categoryNameInput')?.focus(); };
  document.getElementById('newCategoryButton')?.addEventListener('click', () => showCategoryModal(''));
  document.querySelectorAll('[data-category-edit]').forEach(button => button.addEventListener('click', async () => {
    const category = state.categories.find(item => String(item.id) === button.dataset.categoryEdit);
    const name = window.prompt(tcL('Nome da categoria'), category?.name || '');
    if (!name || !name.trim()) return;
    const parentValue = window.prompt(tcL('ID da categoria pai (vazio para raiz)'), category?.parent_id || '');
    const response = await fetchWithTimeout(buildUrl(CONFIG.API_BASE_URL, `/asset-categories/${button.dataset.categoryEdit}`), {
      method: 'PATCH', headers: getAuthHeaders({'Content-Type': 'application/json'}), body: JSON.stringify({name: name.trim(), parent_id: Number(parentValue) || null})
    });
    if (response.ok) { await loadCategories(); renderApp(); }
  }));
  document.getElementById('newSubcategoryButton')?.addEventListener('click', async () => {
    const parentId = state.selectedCategoryId || null;
    const name = window.prompt(tcL('Nome da subcategoria'));
    if (!name || !name.trim() || !parentId) return;
    const response = await fetchWithTimeout(buildUrl(CONFIG.API_BASE_URL, '/asset-categories'), { method: 'POST', headers: getAuthHeaders({'Content-Type': 'application/json'}), body: JSON.stringify({name: name.trim(), parent_id: Number(parentId)}) });
    if (response.ok) { await loadCategories(); renderApp(); }
  });
  document.getElementById('categoryForm')?.addEventListener('submit', async event => {
    event.preventDefault();
    const name = document.getElementById('categoryNameInput')?.value.trim();
    if (!name) return;
    const parent_id = Number(document.getElementById('categoryParentInput')?.value) || null;
    const response = await fetchWithTimeout(buildUrl(CONFIG.API_BASE_URL, '/asset-categories'), { method: 'POST', headers: getAuthHeaders({'Content-Type': 'application/json'}), body: JSON.stringify({name, parent_id}) });
    if (response.ok) { await loadCategories(); renderApp(); }
  });
  document.getElementById('cancelCategoryForm')?.addEventListener('click', () => renderApp());
  document.querySelectorAll('[data-category-active]').forEach(button => button.addEventListener('click', async () => {
    const response = await fetchWithTimeout(buildUrl(CONFIG.API_BASE_URL, `/asset-categories/${button.dataset.categoryActive}`), {
      method: 'PATCH', headers: getAuthHeaders({'Content-Type': 'application/json'}), body: JSON.stringify({active: button.dataset.active === 'true'})
    });
    if (response.ok) { await loadCategories(); renderApp(); }
  }));  document.querySelectorAll('[data-category-sub]').forEach(button => button.addEventListener('click', () => showCategoryModal(button.dataset.categorySub)));
  document.querySelectorAll('[data-category-delete]').forEach(button => button.addEventListener('click', async () => {
    const category = state.categories.find(item => String(item.id) === button.dataset.categoryDelete);
    if (!category || !window.confirm(tcL("Excluir a categoria '") + category.name + "'?")) return;
    const response = await fetchWithTimeout(buildUrl(CONFIG.API_BASE_URL, '/asset-categories/' + button.dataset.categoryDelete), { method: 'DELETE', headers: getAuthHeaders() });
    if (!response.ok) { const body = await response.json().catch(() => ({})); const feedback = document.getElementById('categoryFeedback'); if (feedback) feedback.textContent = body.detail || tcL('Não foi possível excluir a categoria.'); return; }
    if (String(state.selectedCategoryId) === button.dataset.categoryDelete) state.selectedCategoryId = '';
    await loadCategories(); await loadItems(); renderApp();
  }));


  document.getElementById('photoInput')?.addEventListener('change', (event) => {
    updateCreateFormState();
    const file = event.target.files?.[0];

    state.createPhotoFile = file || null;
    state.createPreviewUrl = file ? URL.createObjectURL(file) : '';

    renderApp();
  });

  document.getElementById('clearCreatePhoto')?.addEventListener('click', () => {
    state.createPreviewUrl = '';
    state.createPhotoFile = null;
    const input = document.getElementById('photoInput');
    if (input) input.value = '';
    renderApp();
  });

  document.getElementById('createButton')?.addEventListener('click', async event => {
    const button = event.currentTarget;
    if (button.disabled) return;
    updateCreateFormState();

    const tag = state.createForm.tag;
    const name = state.createForm.name;
    const photoFile = state.createPhotoFile;
    const feedback = document.getElementById('createFeedback');

    if (!tag || !name || !photoFile) {
      feedback.innerHTML = tcH`<div class="notice error">${t('typeTag')}</div>`;
      return;
    }

    const formData = new FormData();
    formData.append('tag', tag);
    formData.append('name', name);
    formData.append('photo', photoFile);
    formData.append('equipment_type', state.createForm.equipment_type);
    formData.append('sector', state.createForm.sector);
    formData.append('location', state.createForm.location);
    METROLOGY_FIELDS.forEach(([key]) => formData.append(key, state.createForm[key] ?? ''));
    formData.append('calibration_record', JSON.stringify(state.createForm.calibration_record || {}));
    formData.append('manufacturer', state.createForm.manufacturer);
    formData.append('model', state.createForm.model);
    formData.append('serial_number', state.createForm.serial_number);
    formData.append('calibration_date', state.createForm.calibration_date);
    formData.append('next_calibration_date', state.createForm.next_calibration_date);
    formData.append('status', state.createForm.status);
    formData.append('notes', state.createForm.notes);
    formData.append('category_id', state.createForm.category_id || '');

    const token = state.authToken;
    button.disabled = true;
    feedback.innerHTML = tcH`<div class="notice">${t('creating')}</div>`;

    try {
      await createEquipment(formData);
    } catch (error) {
      feedback.innerHTML = tcH`<div class="notice error">${escapeHtml(tcL(error.message) || t('createError'))}</div>`;
      button.disabled = false;
      return;
    }
    if (state.authToken !== token) return;
    resetCreateForm();
    await showEquipmentResult('createSuccess', tag, token);
  });

  document.getElementById('searchButton')?.addEventListener('click', async () => {
    const tag = document.getElementById('searchTagInput').value.trim();
    const feedback = document.getElementById('searchFeedback');

    feedback.innerHTML = tcH`<div class="notice">${t('apiCheck')}</div>`;

    try {
      const item = await searchByTag(tag);
      feedback.innerHTML = tcH`
        <div class="search-result-card">
          <div class="search-result-media">
            ${item.photo
              ? `<img class="search-result-thumb" src="${escapeHtml(item.photo)}" alt="${escapeHtml(item.name)}" />`
              : tcH`<div class="thumb-fallback thumb-large">${t('noImage')}</div>`}
          </div>
          <div class="search-result-body">
            <div class="search-result-label">${t('searchResult')}</div>
            <strong>${escapeHtml(item.name)}</strong>
            <div class="muted">TAG: ${escapeHtml(item.tag)}</div>
            <div class="muted">${escapeHtml(item.equipment_type || '')}</div>
            <div class="muted">${escapeHtml(item.calibration_date || '')} → ${escapeHtml(item.next_calibration_date || '')}</div>
            <div class="inline-actions">
              <a class="secondary-button" href="${viewerUrlForTag(item.tag)}" target="_blank" rel="noopener noreferrer">${t('openViewer')}</a>
              ${item.photo ? tcH`<a class="outline-button" href="${escapeHtml(item.photo)}" target="_blank" rel="noopener noreferrer">${t('photo')}</a>` : ''}
            </div>
          </div>
        </div>
      `;
    } catch (error) {
      feedback.innerHTML = tcH`<div class="notice error">${escapeHtml(tcL(error.message) || t('searchError'))}</div>`;
    }
  });

  document.getElementById('refreshButton')?.addEventListener('click', async () => {
    const feedback = document.getElementById('searchFeedback');
    feedback.innerHTML = tcH`<div class="notice">${t('listLoading')}</div>`;

    try {
      await loadItems();
      renderApp();
    } catch (error) {
      feedback.innerHTML = tcH`<div class="notice error">${escapeHtml(tcL(error.message) || t('listError'))}</div>`;
    }
  });

  document.getElementById('reportPdfButton')?.addEventListener('click', openConsolidatedReportPdf);
  document.getElementById('pdfButton')?.addEventListener('click', openEquipmentPdf);


  document.getElementById('editPhotoInput')?.addEventListener('change', (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    state.editDraft = {
      ...state.editDraft,
      photoFile: file,
      previewUrl: URL.createObjectURL(file)
    };
    renderApp();
  });

  [
    'editTagInput',
    'editNameInput',
    'editTypeInput',
    'editSectorInput',
    'editLocationInput',
    'editManufacturerInput',
    'editModelInput',
    'editSerialInput',
    'editCalibrationDateInput',
    'editNextCalibrationDateInput',
    'editStatusInput',
    'editNotesInput'
    ,'editCategoryInput'
  ].forEach((id) => {
    document.getElementById(id)?.addEventListener('input', () => {
      state.editDraft = {
        ...state.editDraft,
        tag: normalizeText(document.getElementById('editTagInput')?.value),
        name: normalizeText(document.getElementById('editNameInput')?.value),
        equipment_type: normalizeText(document.getElementById('editTypeInput')?.value),
        sector: normalizeText(document.getElementById('editSectorInput')?.value),
        location: normalizeText(document.getElementById('editLocationInput')?.value),
        manufacturer: normalizeText(document.getElementById('editManufacturerInput')?.value),
        model: normalizeText(document.getElementById('editModelInput')?.value),
        serial_number: normalizeText(document.getElementById('editSerialInput')?.value),
        calibration_date: normalizeText(document.getElementById('editCalibrationDateInput')?.value),
        next_calibration_date: normalizeText(document.getElementById('editNextCalibrationDateInput')?.value),
        status: normalizeText(document.getElementById('editStatusInput')?.value),
        notes: normalizeText(document.getElementById('editNotesInput')?.value),
        category_id: document.getElementById('editCategoryInput')?.value || '',
      };
    });
    document.getElementById(id)?.addEventListener('change', () => {
      state.editDraft = {
        ...state.editDraft,
        tag: normalizeText(document.getElementById('editTagInput')?.value),
        name: normalizeText(document.getElementById('editNameInput')?.value),
        equipment_type: normalizeText(document.getElementById('editTypeInput')?.value),
        sector: normalizeText(document.getElementById('editSectorInput')?.value),
        location: normalizeText(document.getElementById('editLocationInput')?.value),
        manufacturer: normalizeText(document.getElementById('editManufacturerInput')?.value),
        model: normalizeText(document.getElementById('editModelInput')?.value),
        serial_number: normalizeText(document.getElementById('editSerialInput')?.value),
        calibration_date: normalizeText(document.getElementById('editCalibrationDateInput')?.value),
        next_calibration_date: normalizeText(document.getElementById('editNextCalibrationDateInput')?.value),
        status: normalizeText(document.getElementById('editStatusInput')?.value),
        notes: normalizeText(document.getElementById('editNotesInput')?.value),
        category_id: document.getElementById('editCategoryInput')?.value || '',
      };
    });
  });

  document.getElementById('saveEditButton')?.addEventListener('click', async event => {
    const button = event.currentTarget;
    if (button.disabled || !state.editingId || !state.editDraft) return;

    const id = state.editingId;
    const token = state.authToken;
    const cancel = document.getElementById('cancelEditButton');
    const feedback = document.getElementById('editFeedback');

    const form = new FormData();
    form.append('tag', state.editDraft.tag || '');
    form.append('name', state.editDraft.name || '');
    form.append('equipment_type', state.editDraft.equipment_type || '');
    form.append('sector', state.editDraft.sector || '');
    form.append('location', state.editDraft.location || '');
    METROLOGY_FIELDS.forEach(([key]) => form.append(key, readMetrology('edit')[key]));
    form.append('calibration_record', JSON.stringify(state.editDraft.calibration_record || {}));
    form.append('manufacturer', state.editDraft.manufacturer || '');
    form.append('model', state.editDraft.model || '');
    form.append('serial_number', state.editDraft.serial_number || '');
    form.append('calibration_date', state.editDraft.calibration_date || '');
    form.append('next_calibration_date', state.editDraft.next_calibration_date || '');
    form.append('status', state.editDraft.status || 'Ativo');
    form.append('notes', state.editDraft.notes || '');
    form.append('category_id', state.editDraft.category_id || '');

    if (state.editDraft.photoFile) {
      form.append('photo', state.editDraft.photoFile);
    }

    button.disabled = true;
    cancel.disabled = true;
    feedback.hidden = true;
    try {
      await updateEquipment(id, form);
    } catch (error) {
      if (state.authToken === token && feedback.isConnected) {
        feedback.className = 'notice error';
        feedback.textContent = tcL(error.message) || t('updateError');
        feedback.hidden = false;
        feedback.focus();
        button.disabled = false;
        cancel.disabled = false;
      }
      return;
    }
    if (state.authToken !== token) return;
    state.editingId = null;
    state.editDraft = null;
    await showEquipmentResult('updateSuccess', form.get('tag'), token);
  });

  document.getElementById('cancelEditButton')?.addEventListener('click', () => {
    state.editingId = null;
    state.editDraft = null;
    renderApp();
  });

  document.getElementById('confirmDeleteButton')?.addEventListener('click', async event => {
    const targetId = state.deleteTargetId;
    const confirmButton = event.currentTarget;
    if (!targetId || confirmButton.disabled) return;

    const cancelButton = document.getElementById('cancelDeleteButton');
    const feedback = document.getElementById('deleteFeedback');
    const tag = getItemById(targetId)?.tag || '';
    const token = state.authToken;
    confirmButton.disabled = true;
    cancelButton.disabled = true;
    feedback.hidden = true;
    let result;
    try {
      result = await deleteEquipment(targetId);
    } catch (error) {
      if (state.authToken === token && feedback.isConnected) {
        feedback.className = 'notice error';
        feedback.textContent = tcL(error.message) || t('deleteError');
        feedback.hidden = false;
        feedback.focus();
        confirmButton.disabled = false;
        cancelButton.disabled = false;
      }
      return;
    }

    if (state.authToken !== token) return;
    state.items = state.items.filter(item => item.id !== targetId);
    state.deleteTargetId = null;
    await showEquipmentResult(result.archived ? 'archiveSuccess' : 'deleteSuccess', tag, token);
  });

  document.getElementById('cancelDeleteButton')?.addEventListener('click', () => {
    state.deleteTargetId = null;
    renderApp();
  });
}

function renderQRCodes() {
  state.items.forEach((item) => {
    const qrId = `qr-${String(item.tag).replace(/[^a-zA-Z0-9_-]/g, '')}`;
    const canvas = document.getElementById(qrId);
    if (!canvas || typeof QRCode === 'undefined') return;

    const payload = buildQrPayload(item);

    QRCode.toCanvas(canvas, payload, {
      width: 140,
      margin: 2,
      color: {
        dark: "#000000",
        light: "#ffffff"
      }
    }, () => {});
  });
}

window.startEditItem = function(id) {
  if (!canWriteEquipment()) return;
  const item = getItemById(id);
  if (!item) return;

  state.editingId = id;
  state.deleteTargetId = null;
  state.editDraft = {
    ...metrologyValues(item),
    calibration_record: item.calibration_record || {},
    tag: item.tag,
    name: item.name,
    equipment_type: item.equipment_type || '',
    sector: item.sector || '',
    location: item.location || '',
    manufacturer: item.manufacturer || '',
    model: item.model || '',
    serial_number: item.serial_number || '',
    calibration_date: item.calibration_date || '',
    next_calibration_date: item.next_calibration_date || '',
    status: item.status || 'Ativo',
    notes: item.notes || '',
    category_id: item.category_id || '',
    photoFile: null,
    previewUrl: item.photo || ''
  };
  renderApp();
};

window.askDeleteItem = function(id) {
  if (!canDeleteEquipment()) return;
  state.deleteTargetId = id;
  state.editingId = null;
  state.editDraft = null;
  renderApp();
};

function logoutAdmin() {
  state.pendingPassword = '';
  sessionStorage.removeItem(CONFIG.STORAGE_KEYS.authToken + '.password_change');
  state.showCompanyAdmin = false;
  state.logoUrl = null;
  clearCompanyLogo();
  state.authToken = '';
  state.authUser = '';
  state.role = '';
  state.companyName = '';
  state.companyId = null;
  state.userId = null;
  state.pendingOfflineCount = 0;
  window.TAGCHECK_OFFLINE?.clearContext();
  state.isSuperadmin = false;
  state.showSuperadmin = false;
  state.pendingSelection = null;
  state.items = [];
  state.units = [];
  state.selectedUnitId = '';
  state.editingId = null;
  state.editDraft = null;
  state.deleteTargetId = null;
  sessionStorage.removeItem(CONFIG.STORAGE_KEYS.authToken);
  sessionStorage.removeItem(CONFIG.STORAGE_KEYS.authUser);
  syncHeaderLanguage();
  renderLogin();
}

function renderCurrentView(notice = '') {
  if (state.pendingPassword) return renderPasswordChange();
  syncHeaderLanguage();

  if (!state.authToken) {
    if (state.pendingSelection) renderCompanySelection(notice);
    else renderLogin(notice);
    return;
  }

  if (state.showCompanyAdmin && state.role === 'company_admin' && !state.isSuperadmin) {
    window.TAGCHECK_COMPANY.mount(app, companyRequest, escapeHtml, () => {
      state.showCompanyAdmin = false; renderCurrentView();
    }, refreshCompanyIdentity);
  } else if (state.showSuperadmin && state.isSuperadmin) {
    window.TAGCHECK_SUPERADMIN.mount(app, superadminRequest, escapeHtml, () => {
      state.showSuperadmin = false;
      renderCurrentView();
    }, refreshCompanyIdentity);
  } else renderApp(notice);
}

async function superadminRequest(path, method = 'GET', data, blob = false) {
  if (!state.authToken || !state.isSuperadmin || !state.showSuperadmin) throw new Error(tcL('Acesso não autorizado.'));
  return companyRequest(path, method, data, blob);
}

async function companyRequest(path, method = 'GET', data, blob = false) {
  if (!state.authToken) throw new Error(tcL('Entre novamente.'));
  const multipart = data instanceof FormData;
  const response = await fetchWithTimeout(buildUrl(CONFIG.API_BASE_URL, path), {
    method, headers: getAuthHeaders(multipart ? {} : { 'Content-Type': 'application/json' }),
    ...(data === undefined ? {} : { body: multipart ? data : JSON.stringify(data) })
  });
  if (response.status === 403) {
    state.isSuperadmin = false;
    state.showSuperadmin = false;
    state.showCompanyAdmin = false;
    state.role = '';
    renderCurrentView();
  }
  if (!response.ok) {
    const messages = {401: tcL('Sessão expirada. Entre novamente.'), 403: tcL('Acesso não autorizado.'),
      404: tcL('Registro não encontrado.'), 409: tcL('Não foi possível salvar. Verifique os dados ou contate o suporte administrativo.'),
      422: tcL('Verifique os campos informados, o domínio do e-mail e o formato da imagem.')};
    const failure = await response.json().catch(() => ({}));
    throw new Error((typeof failure.detail === 'string' && response.status === 409 ? failure.detail : '') || messages[response.status] || tcL('Não foi possível concluir a operação.'));
  }
  return blob ? response.blob() : response.json();
}

async function boot() {
  if (window.TAGCHECK_ACCESS?.resetFromLink()) return;
  syncHeaderLanguage();
  const viewerUrl = new URL(CONFIG.VIEWER_BASE_URL);
  viewerUrl.searchParams.set('lang', state.language);
  openViewerButton.href = viewerUrl.toString();
  if (openCampoButton) openCampoButton.href = window.TAGCHECK_I18N.url(CONFIG.CAMPO_BASE_URL || 'https://tagcheck-campo.onrender.com/');

  try {
    if (state.pendingPassword) {
      const identity = await readIdentity(state.pendingPassword);
      if (identity.must_change_password) return renderPasswordChange();
      return logoutAdmin();
    }
    if (state.authToken) {
      if (navigator.onLine) await pingApi();
      else state.apiReachable = false;
      if (state.apiReachable === false) {
        const context = window.TAGCHECK_OFFLINE?.loadContext();
        if (!context) throw new Error(tcL('Sessão offline indisponível ou expirada. Conecte-se e entre novamente.'));
        state.companyId = Number(context.company_id);
        state.companyName = context.company_name || '';
        state.userId = context.user_id == null ? null : Number(context.user_id);
        state.authUser = context.email || state.authUser;
        state.role = context.role || '';
        state.isSuperadmin = context.is_superadmin === true;
      } else {
        const identity = await readIdentity();
        if (identity.must_change_password) return requirePasswordChange(state.authToken);
        state.companyName = identity.company_name;
        state.companyId = identity.company_id == null ? null : Number(identity.company_id);
        state.userId = identity.user_id == null ? null : Number(identity.user_id);
        state.isSuperadmin = identity.is_superadmin === true;
      }
      syncHeaderLanguage();
      if (state.apiReachable !== false) await refreshCompanyLogo();
      else clearCompanyLogo();
      await loadUnits();
      await loadCategories();
      await loadItems();
      renderApp(state.apiReachable === false ? tcH('<div class="notice">Modo offline ativo. Cadastros ficam isolados na empresa selecionada e serão sincronizados quando a conexão voltar.</div>') : '');
    } else {
      renderLogin();
    }
  } catch (error) {
    if (state.pendingPassword) {
      renderPasswordChange();
      document.getElementById('passwordFeedback').textContent = tcL('Não foi possível validar a sessão. Verifique sua conexão ou entre novamente.');
      return;
    }
    if (state.authToken && state.companyId) {
      try {
        state.apiReachable = false;
        await loadUnits();
        await loadCategories();
        await loadItems();
        renderApp(tcH('<div class="notice">Modo offline ativo. Os dados locais pertencem somente à empresa atual.</div>'));
        return;
      } catch (_) {}
    }
    if (state.authToken) {
      renderApp(tcH`<div class="notice error">${escapeHtml(tcL(error.message) || t('listError'))}</div>`);
    } else {
      renderLogin(tcH`<div class="notice error">${escapeHtml(tcL(error.message) || t('apiFail'))}</div>`);
    }
  }
}


function renderAudit() {
  if (!state.authToken || !state.isSuperadmin) return;
  app.innerHTML = tcH`<section class="screen"><div class="card panel">
    <div class="inline-actions"><h2>Auditoria</h2><button type="button" class="outline-button" data-audit-back>Voltar</button></div>
    <form id="auditFilters" class="grid-2">
      <label>Empresa<select class="input" name="target_company_id" disabled><option value="">Todas</option></select></label>
      <label>Usuário<select class="input" name="actor_id" disabled><option value="">Todos</option></select></label>
      <label>Registro<select class="input" name="entity"><option value="">Todos</option>
        ${Object.entries(auditEntities).map(([key, label]) => tcH`<option value="${key}">${label}</option>`).join('')}</select></label>
      <label>Ação<select class="input" name="action"><option value="">Todas</option>
        <option value="create">Criação</option><option value="update">Alteração</option><option value="delete">Exclusão</option>
      </select></label>
      <label>De<input class="input" type="datetime-local" name="start"></label>
      <label>Até<input class="input" type="datetime-local" name="end"></label>
      <button class="primary-button">Filtrar</button>
    </form>
    <p data-audit-names role="status"></p>
    <p data-audit-status role="status"></p>
    <div data-audit-results></div>
    <button type="button" class="outline-button" data-audit-more hidden>Mais registros</button>
  </div></section>`;
  app.querySelector('[data-audit-back]').addEventListener('click', () => renderCurrentView());
  const form = app.querySelector('#auditFilters');
  const results = app.querySelector('[data-audit-results]');
  const status = app.querySelector('[data-audit-status]');
  const more = app.querySelector('[data-audit-more]');
  const companyNames = new Map();
  const userNames = new Map();
  const nameStatus = app.querySelector('[data-audit-names]');
  async function loadNames() {
    nameStatus.textContent = tcL('Carregando empresas e usuários...');
    const directories = [
      ['/companies', form.elements.target_company_id, companyNames, item => item.name],
      ['/users', form.elements.actor_id, userNames, item => [item.name, item.email].filter(Boolean).join(' — ')],
    ];
    const outcomes = await Promise.allSettled(directories.map(async ([path, select, names, label]) => {
      const items = await companyRequest(path);
      for (const item of items) names.set(item.id, label(item) || '#' + item.id);
      const options = [...names].sort((a, b) => a[1].localeCompare(b[1], window.TAGCHECK_I18N.locale) || a[0] - b[0]);
      const duplicates = new Set(options.filter((entry, i) => entry[1] === options[i - 1]?.[1] || entry[1] === options[i + 1]?.[1]).map(entry => entry[1]));
      for (const [id, name] of options) {
        select.add(new Option(duplicates.has(name) ? name + ' (#' + id + ')' : name, id));
      }
      select.disabled = false;
    }));
    nameStatus.textContent = outcomes.some(outcome => outcome.status === 'rejected')
      ? tcL('Não foi possível carregar todos os nomes. Reabra a Auditoria para tentar novamente.')
      : '';
  }
  let filters = new URLSearchParams();
  let cursor;
  let requestNumber = 0;
  async function load(append = false) {
    const current = ++requestNumber;
    const query = new URLSearchParams(filters);
    if (append && cursor) query.set('before_id', cursor);
    status.textContent = tcL('Carregando...');
    more.hidden = true;
    try {
      const rows = await companyRequest('/superadmin/audit?' + query);
      if (current !== requestNumber) return;
      const markup = rows.map(row => {
        const actor = userNames.get(row.actor_id) || row.actor_email || (row.actor_id ? String(row.actor_id) : tcL('Sistema ou origem sem identificação'));
        const values = Object.entries(row.changes).map(([key, value]) =>
          tcH`<dt>${escapeHtml(key)}</dt><dd><pre style="white-space:pre-wrap;overflow-wrap:anywhere">${escapeHtml(value.redacted ? tcL('Alteração protegida') : JSON.stringify(value, null, 2))}</pre></dd>`).join('');
        const action = {create: 'Criação', update: 'Alteração', delete: 'Exclusão'}[row.action] || row.action;
        return tcH`<details class="audit-entry"><summary>
          ${escapeHtml(new Date(row.occurred_at).toLocaleString(window.TAGCHECK_I18N.locale))} ·
          ${escapeHtml(actor)} · ${tcL('Empresa')} ${escapeHtml(companyNames.get(row.company_id) || row.company_id)} ·
          ${escapeHtml(tcL(action))} · ${escapeHtml(tcL(auditEntities[row.entity] || row.entity))} #${escapeHtml(row.entity_id)}
        </summary><dl>${values}</dl></details>`;
      }).join('');
      if (append) results.insertAdjacentHTML('beforeend', markup);
      else results.innerHTML = markup;
      cursor = rows.at(-1)?.id;
      more.hidden = rows.length < 50;
      status.textContent = rows.length ? '' : tcL('Nenhum registro encontrado.');
    } catch (error) {
      if (current === requestNumber) status.textContent = error.message;
    }
  }
  form.addEventListener('submit', event => {
    event.preventDefault();
    filters = new URLSearchParams();
    for (const [key, value] of new FormData(form)) {
      if (value) filters.set(key, ['start', 'end'].includes(key) ? new Date(value).toISOString() : value);
    }
    load();
  });
  more.addEventListener('click', () => load(true));
  loadNames().then(() => { if (form.isConnected && !requestNumber) load(); });
}

const auditEntities = {
  companies: 'Empresas', users: 'Usuários', units: 'Unidades', user_companies: 'Vínculos',
  asset_categories: 'Categorias', tagcheck_equipment: 'Instrumentos', tagging_hierarchies: 'Tagueamento',
  maintenance_plans: 'Planos de manutenção', maintenance_executions: 'Execuções de manutenção',
  billing_sandbox: 'Cobranças de teste', billing_production: 'Assinaturas',
  billing_production_invoices: 'Cobranças', billing_production_extra_invoices: 'Cobranças avulsas',
};

function moduleMenuLabels() {
  return {
    pt: { title: 'Módulos', close: 'Fechar' },
    en: { title: 'Modules', close: 'Close' },
    es: { title: 'Módulos', close: 'Cerrar' },
  }[state.language] || { title: 'Módulos', close: 'Fechar' };
}

document.getElementById('moduleHomeButton')?.addEventListener('click', () => {
  if (!state.authToken || state.pendingPassword) return;
  const labels = moduleMenuLabels();
  const menu = document.createElement('dialog');
  menu.className = 'card panel';
  menu.setAttribute('aria-labelledby', 'moduleMenuTitle');
  menu.style.cssText = 'max-width:min(36rem, calc(100vw - 2rem)); color:var(--text); background:var(--panel)';
  const title = document.createElement('h2');
  title.id = 'moduleMenuTitle';
  title.textContent = labels.title;
  const actions = document.createElement('div');
  actions.className = 'inline-actions';
  function addModule(label, open) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'outline-button';
    button.textContent = label;
    button.addEventListener('click', () => {
      menu.close();
      open();
    });
    actions.append(button);
  }
  if (state.companyId) {
    addModule(tcL('Instrumentos'), () => {
      if (document.body.dataset.page === 'maintenance') {
        location.assign(window.TAGCHECK_I18N.url(new URL('./', document.baseURI).href));
        return;
      }
      state.showCompanyAdmin = false;
      state.showSuperadmin = false;
      renderCurrentView();
      document.getElementById('searchTagInput')?.focus();
    });
  }
  for (const id of ['openViewerButton', 'openCampoButton', 'openTaggingButton',
                    'maintenanceButton', 'companyAdminButton', 'superadminButton']) {
    const target = document.getElementById(id);
    if (!target || target.classList.contains('hidden')) continue;
    addModule(target.textContent.trim(), () => target.click());
  }
  if (state.isSuperadmin) addModule(tcL('Auditoria'), renderAudit);
  const close = document.createElement('button');
  close.type = 'button';
  close.className = 'secondary-button';
  close.textContent = labels.close;
  close.addEventListener('click', () => menu.close());
  actions.append(close);
  menu.append(title, actions);
  menu.addEventListener('close', () => menu.remove(), { once: true });
  document.body.append(menu);
  menu.showModal();
});

logoutButton.addEventListener('click', logoutAdmin);
document.getElementById('companyAdminButton').addEventListener('click', () => {
  if (!state.authToken || state.role !== 'company_admin' || state.isSuperadmin) return;
  state.showCompanyAdmin = true; renderCurrentView();
});

document.getElementById('superadminButton').addEventListener('click', () => {
  if (!state.authToken || !state.isSuperadmin) return;
  state.showSuperadmin = true;
  renderCurrentView();
});

openCampoButton?.addEventListener('click', event => {
  event.preventDefault();
  if (!state.authToken || !state.companyId) return;
  const campoUrl = window.TAGCHECK_I18N.url(CONFIG.CAMPO_BASE_URL || 'https://tagcheck-campo.onrender.com/');
  const targetOrigin = new URL(campoUrl).origin;
  const popup = window.open(campoUrl, 'tagcheck_campo_offline');
  if (!popup) return;

  const expiresAt = window.TAGCHECK_OFFLINE?.tokenExpiryMs(state.authToken) || (Date.now() + 8 * 60 * 60 * 1000);
  const payload = {
    type: 'TAGCHECK_CAMPO_SESSION',
    token: state.authToken,
    company_id: state.companyId,
    company_name: state.companyName,
    user_id: state.userId,
    email: state.authUser,
    role: state.role,
    expires_at: expiresAt
  };

  let attempts = 0;
  const timer = setInterval(() => {
    attempts += 1;
    try { popup.postMessage(payload, targetOrigin); } catch (_) {}
    if (attempts >= 20 || popup.closed) clearInterval(timer);
  }, 300);

  const ack = message => {
    if (message.origin !== targetOrigin || message.source !== popup) return;
    if (message.data?.type !== 'TAGCHECK_CAMPO_SESSION_ACK') return;
    if (Number(message.data.company_id) !== Number(state.companyId)) return;
    clearInterval(timer);
    window.removeEventListener('message', ack);
  };
  window.addEventListener('message', ack);
});

window.TAGCHECK_ADMIN_OFFLINE_HOOKS = { renderCurrentView, loadItems, resetCreateForm };

boot();


async function openEquipmentPdf() {
  // Open synchronously to preserve the existing new-tab behavior under popup blockers.
  const target = `tagcheck_pdf_${crypto.randomUUID()}`;
  const tab = window.open('about:blank', target);
  if (!tab) return;
  tab.opener = null;
  try {
    const response = await fetchWithTimeout(`${CONFIG.API_BASE_URL}/equipment/pdf-access`, {
      method: 'POST', headers: getAuthHeaders({ Accept: 'application/json' })
    });
    if (!response.ok) throw new Error(tcL('Não foi possível gerar o PDF. Entre novamente e tente outra vez.'));
    const result = await response.json();
    const form = document.createElement('form');
    form.method = 'POST';
    form.action = `${CONFIG.API_BASE_URL}/equipment/pdf`;
    form.target = target;
    const input = document.createElement('input');
    input.type = 'hidden';
    input.name = 'pdf_token';
    input.value = result.token;
    form.appendChild(input);
    document.body.appendChild(form);
    form.submit();
    form.remove();
  } catch (error) {
    tab.close();
    const feedback = document.getElementById('searchFeedback');
    if (feedback) feedback.textContent = tcL(error.message);
  }
}

async function openConsolidatedReportPdf() {
  try {
    const response = await fetchWithTimeout(`${CONFIG.API_BASE_URL}/equipment/report-pdf`, {
      method: 'POST', headers: getAuthHeaders({'Content-Type': 'application/json', Accept: 'application/pdf'}),
      body: JSON.stringify({category_id: state.selectedCategoryId ? Number(state.selectedCategoryId) : null, unit_id: state.selectedUnitId ? Number(state.selectedUnitId) : null, search: document.getElementById('searchTagInput')?.value || null})
    });
    if (!response.ok) throw new Error(tcL('Não foi possível gerar o relatório.'));
    const blob = await response.blob();
    const url = URL.createObjectURL(blob); window.open(url, '_blank', 'noopener');
    setTimeout(() => URL.revokeObjectURL(url), 60000);
  } catch (error) {
    const feedback = document.getElementById('searchFeedback'); if (feedback) feedback.textContent = tcL(error.message);
  }
}

let companyLogoObjectUrl = null;
function clearCompanyLogo() {
  if (companyLogoObjectUrl) URL.revokeObjectURL(companyLogoObjectUrl);
  companyLogoObjectUrl = null;
  document.querySelector('.brand-logo').src = './public/logo.png';
}
async function refreshCompanyLogo() {
  clearCompanyLogo();
  const token = state.authToken, url = state.logoUrl;
  if (!token || !url) return;
  try {
    const response = await fetchWithTimeout(buildUrl(CONFIG.API_BASE_URL, url), {headers: getAuthHeaders()});
    if (!response.ok) return;
    const blob = await response.blob();
    if (state.authToken !== token || state.logoUrl !== url) return;
    companyLogoObjectUrl = URL.createObjectURL(blob);
    document.querySelector('.brand-logo').src = companyLogoObjectUrl;
  } catch (_) { /* Keep the standard identity if the image is unavailable. */ }
}
async function refreshCompanyIdentity() {
  const identity = await readIdentity();
  state.companyName = identity.company_name;
  syncHeaderLanguage();
  await refreshCompanyLogo();
}
