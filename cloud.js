/* Nuvem do Respira (Firebase): login opcional e sincronização do estado.
   Sem login ou sem internet, o app funciona 100% offline como sempre.
   O SDK só é carregado sob demanda, via CDN, para não pesar nem quebrar o offline.
   Regras do Firestore (publicadas pelo dono do projeto): só o usuário logado
   lê/escreve em usuarios/{uid}/**. Documento: usuarios/{uid}/apps/respira. */
(function () {
  'use strict';
  const CONFIG = {
    apiKey: 'AIzaSyBl3IsEcQctUHGDwdQXeQ5VwzFhUMma1yk',
    authDomain: 'apps-renan1.firebaseapp.com',
    projectId: 'apps-renan1',
    storageBucket: 'apps-renan1.firebasestorage.app',
    messagingSenderId: '977513667939',
    appId: '1:977513667939:web:d515a9ba186d7720384756'
  };
  const SDK = 'https://www.gstatic.com/firebasejs/10.14.1/';
  const META_KEY = 'respira.cloud.v1'; // {uid, email, lastSyncAt, lastChangeAt}
  const BACKUP_KEY = 'mapa-dividas-v1.antes-da-nuvem';

  /* Decisão de sincronização (pura, testável):
     localAt/cloudAt = carimbos (ms) da última alteração de cada lado;
     hasLocal/hasCloud = existe dado de verdade (empresas ou lançamentos).
     Retorna: 'upload' (local vence), 'download' (nuvem vence), 'same' (nada a fazer). */
  function decideSync(localAt, cloudAt, hasLocal, hasCloud) {
    if (!hasCloud && !hasLocal) return 'same';
    if (!hasCloud) return 'upload';          // primeira subida: cópia do aparelho
    if (!hasLocal) return 'download';        // aparelho novo/vazio: baixa da nuvem
    if ((cloudAt || 0) > (localAt || 0)) return 'download';
    if ((localAt || 0) > (cloudAt || 0)) return 'upload';
    return 'same';
  }
  const hasData = s => !!(s && ((s.debts || []).length || (s.tx || []).length || ((s.esposa && s.esposa.debts) || []).length));

  let fb = null;          // {auth, db, fns}
  let user = null;        // usuário logado (ou null)
  let status = 'sem-login'; // sem-login | sincronizando | sincronizado | offline | erro
  let statusDetail = '';
  let hooks = null;       // {getState, setState, isTestMode, onStatus}
  let pushTimer = null;
  let applyingRemote = false;

  const meta = () => { try { return JSON.parse(localStorage.getItem(META_KEY)) || {}; } catch (_) { return {}; } };
  const saveMeta = patch => { try { localStorage.setItem(META_KEY, JSON.stringify(Object.assign(meta(), patch))); } catch (_) { /* ok */ } };
  function setStatus(s, detail) {
    status = s; statusDetail = detail || '';
    if (hooks && hooks.onStatus) { try { hooks.onStatus(status, statusDetail, user); } catch (_) { /* ok */ } }
  }

  async function loadSdk() {
    if (fb) return fb;
    const [appMod, authMod, fsMod] = await Promise.all([
      import(SDK + 'firebase-app.js'),
      import(SDK + 'firebase-auth.js'),
      import(SDK + 'firebase-firestore.js')
    ]);
    const app = appMod.initializeApp(CONFIG);
    fb = {
      auth: authMod.getAuth(app),
      db: fsMod.getFirestore(app),
      fns: { authMod, fsMod }
    };
    return fb;
  }
  const docRef = () => fb.fns.fsMod.doc(fb.db, 'usuarios', user.uid, 'apps', 'respira');

  const isPreview = () => typeof window !== 'undefined' && window.__PREVIEW__;
  async function pull() {
    if (!user || !hooks || hooks.isTestMode() || isPreview()) return;
    setStatus('sincronizando');
    try {
      const snap = await fb.fns.fsMod.getDoc(docRef());
      const cloud = snap.exists() ? snap.data() : null;
      const local = hooks.getState();
      const m = meta();
      const action = decideSync(m.lastChangeAt || 0, cloud && cloud.updatedAt, hasData(local), !!(cloud && hasData(cloud.data)));
      if (action === 'download') {
        // guarda o que estava no aparelho antes de substituir, para nada sumir em silêncio
        try { localStorage.setItem(BACKUP_KEY, JSON.stringify(local)); } catch (_) { /* ok */ }
        applyingRemote = true;
        hooks.setState(cloud.data);
        applyingRemote = false;
        saveMeta({ lastChangeAt: cloud.updatedAt || Date.now(), lastSyncAt: Date.now() });
      } else if (action === 'upload') {
        await pushNow();
        return;
      } else {
        saveMeta({ lastSyncAt: Date.now() });
      }
      setStatus('sincronizado');
    } catch (e) {
      setStatus(navigator.onLine === false ? 'offline' : 'erro', String(e && e.message || e));
    }
  }

  async function pushNow() {
    if (!user || !hooks || hooks.isTestMode() || applyingRemote || isPreview()) return;
    setStatus('sincronizando');
    try {
      const now = Date.now();
      await fb.fns.fsMod.setDoc(docRef(), { data: hooks.getState(), updatedAt: now, app: 'respira' });
      saveMeta({ lastChangeAt: now, lastSyncAt: now });
      setStatus('sincronizado');
    } catch (e) {
      setStatus(navigator.onLine === false ? 'offline' : 'erro', String(e && e.message || e));
    }
  }

  /* Chamado pelo app a cada save() local. */
  function notifyLocalChange() {
    if (applyingRemote || (hooks && hooks.isTestMode())) return;
    saveMeta({ lastChangeAt: Date.now() });
    if (!user) return;
    clearTimeout(pushTimer);
    pushTimer = setTimeout(pushNow, 1500);
  }

  async function init(h) {
    hooks = h;
    if (isPreview()) { setStatus('sem-login'); return; }
    // Só carrega o SDK se já houve login neste aparelho, para o uso offline/sem conta ficar leve.
    if (!meta().uid) { setStatus('sem-login'); return; }
    try {
      await loadSdk();
      fb.fns.authMod.onAuthStateChanged(fb.auth, u => {
        user = u || null;
        if (user) { saveMeta({ uid: user.uid, email: user.email }); pull(); }
        else setStatus('sem-login');
      });
    } catch (e) {
      setStatus('offline', String(e && e.message || e));
    }
  }

  async function signIn(email, password) {
    await loadSdk();
    const cred = await fb.fns.authMod.signInWithEmailAndPassword(fb.auth, email, password);
    user = cred.user;
    saveMeta({ uid: user.uid, email: user.email });
    await pull();
    return user;
  }
  async function signUp(email, password) {
    await loadSdk();
    const cred = await fb.fns.authMod.createUserWithEmailAndPassword(fb.auth, email, password);
    user = cred.user;
    saveMeta({ uid: user.uid, email: user.email });
    await pull();
    return user;
  }
  async function signOut() {
    if (fb) await fb.fns.authMod.signOut(fb.auth);
    user = null;
    saveMeta({ uid: null, email: null });
    setStatus('sem-login');
  }
  async function resetPassword(email) {
    await loadSdk();
    await fb.fns.authMod.sendPasswordResetEmail(fb.auth, email);
  }
  /* Ao voltar para o app: confere se a nuvem tem algo mais novo. */
  function onVisible() { if (user) pull(); }

  const api = {
    init, signIn, signUp, signOut, resetPassword, notifyLocalChange, onVisible,
    syncNow: () => pull(),
    get status() { return status; },
    get statusDetail() { return statusDetail; },
    get user() { return user; },
    get email() { return (user && user.email) || meta().email || null; },
    decideSync, hasData, CONFIG
  };
  if (typeof window !== 'undefined') window.Cloud = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})();
