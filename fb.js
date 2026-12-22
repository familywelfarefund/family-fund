// Thin wrapper around the Firebase SDK. The rest of the app only uses these functions.
import { initializeApp } from 'https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js';
import {
  getAuth, onAuthStateChanged, createUserWithEmailAndPassword, signInWithEmailAndPassword, signOut,
  sendPasswordResetEmail, sendEmailVerification, updatePassword, EmailAuthProvider, reauthenticateWithCredential,
  GoogleAuthProvider, signInWithPopup, signInWithRedirect, getRedirectResult, signInWithCredential, reauthenticateWithPopup,
} from 'https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js';
import {
  initializeFirestore, persistentLocalCache, persistentMultipleTabManager, CACHE_SIZE_UNLIMITED, getDocsFromCache, doc, getDoc, setDoc, updateDoc, deleteDoc, collection, query, where,
  onSnapshot, writeBatch, runTransaction, serverTimestamp, getDocs, orderBy, limit, terminate, clearIndexedDbPersistence, Timestamp,
} from 'https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js';
import { firebaseConfig, APP_CHECK_SITE_KEY } from './firebase-config.js';

const app = initializeApp(firebaseConfig);
// Optional App Check (see README): only real copies of this app on your own web address can use the database.
if (APP_CHECK_SITE_KEY) {
  try {
    const ac = await import('https://www.gstatic.com/firebasejs/10.14.1/firebase-app-check.js');
    ac.initializeAppCheck(app, { provider: new ac.ReCaptchaV3Provider(APP_CHECK_SITE_KEY), isTokenAutoRefreshEnabled: true });
  } catch (e) { console.error('App Check could not start', e); }
}
const auth = getAuth(app);
// v9.5: the copy on this device is kept in full (no size limit) and shared by open tabs, so the app can read only what is new
const db = initializeFirestore(app, { localCache: persistentLocalCache({ tabManager: persistentMultipleTabManager(), cacheSizeBytes: CACHE_SIZE_UNLIMITED }) });

export const now = () => serverTimestamp();
export const newId = coll => doc(collection(db, coll)).id;

export const authApi = {
  onChange: cb => onAuthStateChanged(auth, cb),
  current: () => auth.currentUser,
  signUp: (email, pass) => createUserWithEmailAndPassword(auth, email, pass),
  signIn: (email, pass) => signInWithEmailAndPassword(auth, email, pass),
  signOut: () => signOut(auth),
  reset: email => sendPasswordResetEmail(auth, email),
  verify: () => sendEmailVerification(auth.currentUser),
  reload: async () => { await auth.currentUser?.reload(); await auth.currentUser?.getIdToken(true); return auth.currentUser; },
  // ask for the password again before a sensitive step (backup, restore, admin rights)
  reauth: async pass => { const u = auth.currentUser; await reauthenticateWithCredential(u, EmailAuthProvider.credential(u.email, pass)); },
  idToken: () => auth.currentUser?.getIdToken() || '',
  // v9.3: Sign in with Google (Gmail). In a browser it opens Google's window; the Android app signs in through the phone's browser.
  google: async () => { const p = new GoogleAuthProvider(); p.setCustomParameters({ prompt: 'select_account' });
    try { return await signInWithPopup(auth, p); } catch (e) { if (['auth/popup-blocked', 'auth/operation-not-supported-in-this-environment'].includes(e?.code)) return signInWithRedirect(auth, p); throw e; } },
  // for the Android app: sign in here in the phone's browser and hand Google's one-time pass back to the app
  googleIdToken: async () => { const p = new GoogleAuthProvider(); p.setCustomParameters({ prompt: 'select_account' }); const r = await signInWithPopup(auth, p); const c = GoogleAuthProvider.credentialFromResult(r); return c?.idToken || ''; },
  withGoogleIdToken: tok => signInWithCredential(auth, GoogleAuthProvider.credential(tok)),
  redirectResult: () => getRedirectResult(auth).catch(e => { console.error(e); return null; }),
  isGoogle: () => !!auth.currentUser && auth.currentUser.providerData.some(x => x.providerId === 'google.com') && !auth.currentUser.providerData.some(x => x.providerId === 'password'),
  reauthGoogle: () => reauthenticateWithPopup(auth.currentUser, new GoogleAuthProvider()),
  // sign out and remove the copy of the data that is kept on this phone
  signOutClean: async () => {
    try { await signOut(auth); } catch (e) {}
    try { await terminate(db); await clearIndexedDbPersistence(db); } catch (e) { console.error(e); }
  },
  changePassword: async (oldPass, newPass) => {
    const u = auth.currentUser;
    await reauthenticateWithCredential(u, EmailAuthProvider.credential(u.email, oldPass));
    await updatePassword(u, newPass);
  },
};

const ref = (coll, id) => doc(db, coll, id);

// v9.5: the free plan allows 50,000 reads a day. A big collection (the ledger, payments, notifications) is read in full only
// once a week; in between the app takes the copy kept on this device and asks Firebase only for what changed since.
// key: a name for this device's note; eq: [field, value] or null; fields: time fields that change when a record is made or
// changed; o.since: only records after this time; o.gen: a number that forces a full read when it changes.
const DSYNC_DAYS = 7;
const dsMs = v => !v ? 0 : typeof v === 'number' ? v : typeof v.toMillis === 'function' ? v.toMillis() : typeof v.seconds === 'number' ? v.seconds * 1000 : 0;
function listenDelta(key, coll, eq, fields, onData, onError, o = {}) {
  const lk = 'dsync:' + key, margin = o.margin || 15 * 60e3, since = +o.since || 0, gen = String(o.gen || ''), map = new Map(), unsubs = [];
  let stopped = false, full = 0, mode = 'full';
  const cond = () => [...(eq ? [where(eq[0], '==', eq[1])] : []), ...(since ? [where(fields[0], '>', Timestamp.fromMillis(since))] : [])];
  const base = () => query(collection(db, coll), ...cond());
  let meta = null; try { meta = JSON.parse(localStorage.getItem(lk) || 'null'); } catch (e) {}
  const save = () => { try { localStorage.setItem(lk, JSON.stringify({ v: 1, full, n: map.size, since, gen })); } catch (e) {} };
  const emit = () => { if (!stopped) onData([...map.values()]); };
  const put = d => map.set(d.id, { id: d.id, ...d.data() });
  const fullListen = () => {
    mode = 'full';
    // includeMetadataChanges: the moment Firebase confirms the copy is complete comes without new data
    unsubs.push(onSnapshot(base(), { includeMetadataChanges: true }, s => {
      map.clear(); s.docs.forEach(put); emit();
      if (!s.metadata.fromCache) { full = Date.now(); save(); }
    }, onError));
  };
  const top = () => { let t = 0; for (const d of map.values()) for (const f of fields) t = Math.max(t, dsMs(d[f])); return t; };
  (async () => {
    let ok = meta && meta.v === 1 && meta.since === since && meta.gen === gen && Date.now() - (+meta.full || 0) < DSYNC_DAYS * 864e5;
    if (ok) {
      try { const s = await getDocsFromCache(base()); s.docs.forEach(put); if (map.size < (+meta.n || 0) || !map.size) ok = false; } catch (e) { ok = false; }
    }
    if (stopped) return;
    if (!ok) { map.clear(); return fullListen(); }
    full = +meta.full; mode = 'delta'; emit();
    const T = Math.max(since, top() - margin);
    for (const f of fields) {
      const q = query(collection(db, coll), ...(eq ? [where(eq[0], '==', eq[1])] : []), where(f, '>', Timestamp.fromMillis(T)));
      unsubs.push(onSnapshot(q, s => {
        for (const ch of s.docChanges()) { if (ch.type === 'removed') map.delete(ch.doc.id); else put(ch.doc); }
        emit(); save();
      }, e => {
        // an index is missing (or the query is refused): fall back to reading the whole collection, as before
        if (mode !== 'delta' || stopped) return; mode = 'full';
        unsubs.splice(0).forEach(u => { try { u(); } catch (x) {} }); map.clear();
        if (e?.code === 'failed-precondition' || e?.code === 'invalid-argument' || e?.code === 'permission-denied') fullListen(); else onError?.(e);
      }));
    }
  })();
  return () => { stopped = true; unsubs.splice(0).forEach(u => { try { u(); } catch (x) {} }); };
}
// forget every device note, so the next start reads everything once (after the test data is cleared, for example)
function resetDelta() { try { for (const k of Object.keys(localStorage)) if (k.startsWith('dsync:')) localStorage.removeItem(k); } catch (e) {} }

export const dbApi = {
  listenDelta, resetDelta,
  get: async (coll, id) => { const s = await getDoc(ref(coll, id)); return s.exists() ? { id: s.id, ...s.data() } : null; },
  set: (coll, id, data) => setDoc(ref(coll, id), data),
  merge: (coll, id, data) => setDoc(ref(coll, id), data, { merge: true }),
  update: (coll, id, data) => updateDoc(ref(coll, id), data),
  remove: (coll, id) => deleteDoc(ref(coll, id)),
  // listen to a whole collection, or to the docs where field == value
  listen: (coll, field, value, onData, onError) => {
    const q = field ? query(collection(db, coll), where(field, '==', value)) : collection(db, coll);
    return onSnapshot(q, s => onData(s.docs.map(d => ({ id: d.id, ...d.data() }))), onError);
  },
  listenArr: (coll, field, value, onData, onError) => onSnapshot(query(collection(db, coll), where(field, 'array-contains', value)), s => onData(s.docs.map(d => ({ id: d.id, ...d.data() }))), onError),
  listenDoc: (coll, id, onData, onError) => onSnapshot(ref(coll, id), s => onData(s.exists() ? { id: s.id, ...s.data() } : null), onError),
  // the newest n documents of a collection, newest first (used for the chat)
  listenLast: (coll, n, onData, onError) => onSnapshot(query(collection(db, coll), orderBy('createdAt', 'desc'), limit(n)), s => onData(s.docs.map(d => ({ id: d.id, ...d.data() }))), onError),
  // documents inside a sub-collection, e.g. the votes of a poll
  listenSub: (coll, id, sub, onData, onError) => onSnapshot(collection(db, coll, id, sub), s => onData(s.docs.map(d => ({ id: d.id, ...d.data() }))), onError),
  // newest n documents where field == value (sign-in history, audit log)
  listenWhereLast: (coll, field, value, n, onData, onError) => onSnapshot(query(collection(db, coll), ...(field ? [where(field, '==', value)] : []), orderBy('at', 'desc'), limit(n)), s => onData(s.docs.map(d => ({ id: d.id, ...d.data() }))), onError),
  setSub: (coll, id, sub, sid, data) => setDoc(doc(db, coll, id, sub, sid), data),
  // v9.3 chat clean-up: when a chat message should delete itself, and the oldest messages before a time
  expireIn: days => Timestamp.fromMillis(Date.now() + days * 864e5),
  tsAt: ms => Timestamp.fromMillis(ms),
  olderThan: async (coll, ms, n) => (await getDocs(query(collection(db, coll), where('createdAt', '<', Timestamp.fromMillis(ms)), orderBy('createdAt'), limit(n)))).docs.map(d => ({ id: d.id, ...d.data() })),
  all: async coll => (await getDocs(collection(db, coll))).docs.map(d => ({ id: d.id, ...d.data() })),
  // several writes that succeed or fail together: ops = [{op:'set'|'update'|'delete', coll, id, data}]
  batch: async ops => {
    for (let i = 0; i < ops.length; i += 400) {
      const b = writeBatch(db);
      for (const o of ops.slice(i, i + 400)) {
        const r = ref(o.coll, o.id);
        if (o.op === 'set') b.set(r, o.data); else if (o.op === 'update') b.update(r, o.data); else b.delete(r);
      }
      await b.commit();
    }
  },
  // next receipt number, counted safely even when two admins save at once
  nextReceipt: (year, coll, id, data) => runTransaction(db, async tx => {
    const eRef = ref(coll, id), cRef = ref('counters', 'receipts');
    const have = await tx.get(eRef);
    if (have.exists()) return have.data().no;          // already saved (a retry): never number it twice
    const c = await tx.get(cRef);
    const cur = c.exists() ? (c.data()[year] || 0) : 0;
    const no = cur + 1;
    tx.set(cRef, { [year]: no }, { merge: true });
    tx.set(eRef, { ...data, no, receiptNo: `${year}-${String(no).padStart(4, '0')}` });
    return no;
  }),
};
