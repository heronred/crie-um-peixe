import { useCallback, useEffect, useRef, useState } from 'react';
import {
  getRedirectResult,
  GoogleAuthProvider,
  linkWithPopup,
  onAuthStateChanged,
  signInAnonymously,
  signInWithCredential,
  signInWithPopup,
  signInWithRedirect,
  signOut,
  type AuthCredential,
  type User,
} from 'firebase/auth';
import {
  doc,
  onSnapshot,
  serverTimestamp,
  setDoc,
  updateDoc,
} from 'firebase/firestore';
import { onValue, ref, set, update } from 'firebase/database';
import {
  activeFirebaseMeta,
  auth,
  buildFirestoreErrorInfo,
  db,
  googleProvider,
  handleFirestoreError,
  hasRealtimeDatabaseUrl,
  isFirebaseConfigured,
  OperationType,
  rtdb,
} from '../lib/firebase';
import {
  CLOUD_SYNC_INTERVAL_MS,
  OFFLINE_BANNER_MIN_AWAY_MS,
  ONLINE_TICK_INTERVAL_MS,
} from '../config/gameConfig';
import {
  applyOfflineProgress,
  applyOnlineTick,
  clampStat,
  createNewPetState,
  sanitizePetName,
  type OfflineSummary,
  type PetState,
} from '../types/pet';

function isValidPetShape(raw: unknown): raw is PetState {
  if (!raw || typeof raw !== 'object') return false;
  const p = raw as Record<string, unknown>;
  return (
    typeof p.ownerId === 'string' &&
    typeof p.name === 'string' &&
    typeof p.stage === 'string' &&
    typeof p.hunger === 'number' &&
    typeof p.cleanliness === 'number' &&
    typeof p.fun === 'number' &&
    typeof p.energy === 'number' &&
    typeof p.health === 'number' &&
    typeof p.isSleeping === 'boolean' &&
    typeof p.isDead === 'boolean' &&
    typeof p.generation === 'number' &&
    typeof p.bornAt === 'number' &&
    typeof p.lastUpdated === 'number'
  );
}

function isPermissionDeniedError(err: unknown): boolean {
  const msg = err instanceof Error ? err.message.toLowerCase() : String(err).toLowerCase();
  return (
    msg.includes('permission_denied') ||
    msg.includes('permission-denied') ||
    msg.includes('insufficient permissions')
  );
}

export interface PermissionBlockedInfo {
  backend: 'rtdb' | 'firestore';
  path: string;
}

export function usePetStorage() {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(!isFirebaseConfigured);
  const [isAuthenticating, setIsAuthenticating] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [needsAnonymousHint, setNeedsAnonymousHint] = useState(false);
  const [needsGoogleDomainHint, setNeedsGoogleDomainHint] = useState(false);
  const [pendingGoogleCredential, setPendingGoogleCredential] =
    useState<AuthCredential | null>(null);

  const [useRtdb, setUseRtdb] = useState(hasRealtimeDatabaseUrl && Boolean(rtdb));
  const [rtdbFallbackNotice, setRtdbFallbackNotice] = useState<string | null>(null);
  const [permissionBlocked, setPermissionBlocked] =
    useState<PermissionBlockedInfo | null>(null);

  const [pet, setPet] = useState<PetState | null>(null);
  const [needsAdoption, setNeedsAdoption] = useState(false);
  const [petLoading, setPetLoading] = useState(false);
  const [offlineSummary, setOfflineSummary] = useState<OfflineSummary | null>(null);
  const [fatalError, setFatalError] = useState<Error | null>(null);

  const petRef = useRef<PetState | null>(null);
  petRef.current = pet;

  const userRef = useRef<User | null>(null);
  userRef.current = user;

  const useRtdbRef = useRef(useRtdb);
  useRtdbRef.current = useRtdb;

  const initialOfflineCheckedRef = useRef(false);
  const isPersistedRef = useRef(false);
  const lastCloudSyncRef = useRef(0);

  const captureError = useCallback(
    (
      err: unknown,
      op: OperationType,
      path: string | null,
      backend: 'rtdb' | 'firestore' = 'firestore'
    ) => {
      if (isPermissionDeniedError(err)) {
        const info = buildFirestoreErrorInfo(err, op, path);
        console.warn('Firebase Permission Notice: ', JSON.stringify(info));
        setPermissionBlocked({ backend, path: path ?? '' });
        return;
      }
      try {
        handleFirestoreError(err, op, path);
      } catch (wrapped) {
        setFatalError(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
      }
    },
    []
  );

  const switchToFirestoreFallback = useCallback(() => {
    if (!db) return false;
    useRtdbRef.current = false;
    setUseRtdb(false);
    setRtdbFallbackNotice(
      'Realtime Database sem permissão no momento (publique database.rules.json no Console). Usando Cloud Firestore automaticamente.'
    );
    return true;
  }, []);

  // Persist pet snapshot to RTDB (`users/{uid}/pet`) or Firestore (`users/{uid}/pet/current`)
  const persistPetToCloud = useCallback(
    async (nextPet: PetState, mode: 'create' | 'state' | 'rename' | 'rebirth') => {
      const currentUser = userRef.current;
      if (!currentUser) return;
      if (mode !== 'create' && !isPersistedRef.current) return;

      const safeLastUpdated = Math.max(nextPet.bornAt, nextPet.lastUpdated);
      const safePet: PetState = {
        ...nextPet,
        lastUpdated: safeLastUpdated,
      };
      lastCloudSyncRef.current = Date.now();

      if (useRtdbRef.current && rtdb) {
        const rtdbRef = ref(rtdb, `users/${currentUser.uid}/pet`);
        try {
          if (mode === 'create' || mode === 'rebirth') {
            await set(rtdbRef, safePet);
            isPersistedRef.current = true;
          } else {
            await update(rtdbRef, safePet);
          }
          return;
        } catch (err) {
          if (isPermissionDeniedError(err) && switchToFirestoreFallback()) {
            // Fall through to Firestore
          } else {
            captureError(err, OperationType.WRITE, `users/${currentUser.uid}/pet`, 'rtdb');
            return;
          }
        }
      }

      if (db) {
        const petPath = `users/${currentUser.uid}/pet/current`;
        const petDocRef = doc(db, 'users', currentUser.uid, 'pet', 'current');
        try {
          if (mode === 'create') {
            await setDoc(petDocRef, {
              ...safePet,
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            });
            isPersistedRef.current = true;
          } else if (mode === 'rename') {
            await updateDoc(petDocRef, {
              name: safePet.name,
              lastUpdated: safePet.lastUpdated,
              updatedAt: serverTimestamp(),
            });
          } else if (mode === 'rebirth') {
            await updateDoc(petDocRef, {
              name: safePet.name,
              stage: safePet.stage,
              hunger: safePet.hunger,
              cleanliness: safePet.cleanliness,
              fun: safePet.fun,
              energy: safePet.energy,
              health: safePet.health,
              isSleeping: safePet.isSleeping,
              isDead: safePet.isDead,
              generation: safePet.generation,
              bornAt: safePet.bornAt,
              lastUpdated: safePet.lastUpdated,
              updatedAt: serverTimestamp(),
            });
          } else {
            await updateDoc(petDocRef, {
              stage: safePet.stage,
              hunger: safePet.hunger,
              cleanliness: safePet.cleanliness,
              fun: safePet.fun,
              energy: safePet.energy,
              health: safePet.health,
              isSleeping: safePet.isSleeping,
              isDead: safePet.isDead,
              lastUpdated: safePet.lastUpdated,
              updatedAt: serverTimestamp(),
            });
          }
        } catch (err) {
          captureError(err, OperationType.WRITE, petPath, 'firestore');
        }
      }
    },
    [captureError, switchToFirestoreFallback]
  );

  // Auth listener + handle redirect result if popup fallback used redirect
  useEffect(() => {
    if (!auth) {
      setAuthReady(true);
      return;
    }

    void getRedirectResult(auth).catch((err) => {
      const code = (err as { code?: string })?.code ?? '';
      if (code && code !== 'auth/no-current-user') {
        console.warn('Google redirect auth warning:', code, err);
        if (code === 'auth/unauthorized-domain') {
          setNeedsGoogleDomainHint(true);
          setAuthError(
            `Domínio "${window.location.hostname}" não autorizado no projeto "${activeFirebaseMeta.projectId}".`
          );
        } else {
          setAuthError(`Falha ao concluir login Google (${code}).`);
        }
      }
    });

    const unsub = onAuthStateChanged(auth, (nextUser) => {
      setUser(nextUser);
      setAuthReady(true);
      setPermissionBlocked(null);
      setPendingGoogleCredential(null);
      initialOfflineCheckedRef.current = false;
      isPersistedRef.current = false;
      if (!nextUser) {
        setPet(null);
        setNeedsAdoption(false);
        setOfflineSummary(null);
      }
    });
    return () => unsub();
  }, []);

  // Real-time subscription (RTDB with automatic Firestore fallback if RTDB rules reject)
  useEffect(() => {
    if (!authReady || !user) return;
    setPetLoading(true);
    setPermissionBlocked(null);

    const handleLoadedData = (raw: unknown) => {
      setPetLoading(false);
      setPermissionBlocked(null);
      if (!isValidPetShape(raw)) {
        isPersistedRef.current = false;
        setPet(null);
        setNeedsAdoption(true);
        return;
      }

      isPersistedRef.current = true;
      setNeedsAdoption(false);
      if (!initialOfflineCheckedRef.current) {
        initialOfflineCheckedRef.current = true;
        const { updatedPet, summary } = applyOfflineProgress(raw, Date.now());
        setPet(updatedPet);
        if (
          summary.awayMs >= OFFLINE_BANNER_MIN_AWAY_MS ||
          summary.evolvedTo !== null
        ) {
          setOfflineSummary(summary);
        }
        if (summary.awayMs > 15000 && !raw.isDead) {
          void persistPetToCloud(updatedPet, 'state');
        }
      } else {
        setPet(raw);
      }
    };

    if (useRtdb && rtdb) {
      const petRtdbRef = ref(rtdb, `users/${user.uid}/pet`);
      const unsub = onValue(
        petRtdbRef,
        (snapshot) => {
          handleLoadedData(snapshot.exists() ? snapshot.val() : null);
        },
        (err) => {
          if (isPermissionDeniedError(err) && switchToFirestoreFallback()) {
            return;
          }
          setPetLoading(false);
          captureError(err, OperationType.GET, `users/${user.uid}/pet`, 'rtdb');
        }
      );
      return () => unsub();
    }

    if (db) {
      const petPath = `users/${user.uid}/pet/current`;
      const petDocRef = doc(db, 'users', user.uid, 'pet', 'current');
      const unsub = onSnapshot(
        petDocRef,
        (snap) => {
          handleLoadedData(snap.exists() ? snap.data() : null);
        },
        (err) => {
          setPetLoading(false);
          captureError(err, OperationType.GET, petPath, 'firestore');
        }
      );
      return () => unsub();
    }
  }, [authReady, user, useRtdb, persistPetToCloud, captureError, switchToFirestoreFallback]);

  // Online simulation tick (every 2s) + periodic cloud sync (every 15s)
  useEffect(() => {
    if (!user) return;
    const interval = window.setInterval(() => {
      const current = petRef.current;
      if (!current || current.isDead || !isPersistedRef.current) return;

      const now = Date.now();
      const elapsed = Math.max(0, now - current.lastUpdated);
      if (elapsed < 500) return;

      // If browser suspended timers (> 45s gap), treat as offline progress so health never drops abruptly
      const ticked =
        elapsed > 45000
          ? applyOfflineProgress(current, now).updatedPet
          : applyOnlineTick(current, elapsed);

      setPet(ticked);

      if (
        ticked.isDead ||
        elapsed > 45000 ||
        now - lastCloudSyncRef.current >= CLOUD_SYNC_INTERVAL_MS
      ) {
        void persistPetToCloud(ticked, 'state');
      }
    }, ONLINE_TICK_INTERVAL_MS);

    return () => window.clearInterval(interval);
  }, [user, persistPetToCloud]);

  // Save on visibilitychange & pagehide so progress is never lost
  useEffect(() => {
    const flushState = () => {
      const current = petRef.current;
      if (!current || !userRef.current || !isPersistedRef.current) return;
      const stamped = { ...current, lastUpdated: Math.max(current.bornAt, Date.now()) };
      void persistPetToCloud(stamped, 'state');
    };

    const handleVisibility = () => {
      if (document.visibilityState === 'hidden') {
        flushState();
      } else if (document.visibilityState === 'visible') {
        const current = petRef.current;
        if (!current || current.isDead || !isPersistedRef.current) return;
        const now = Date.now();
        if (now - current.lastUpdated > 15000) {
          const { updatedPet } = applyOfflineProgress(current, now);
          setPet(updatedPet);
          void persistPetToCloud(updatedPet, 'state');
        }
      }
    };

    document.addEventListener('visibilitychange', handleVisibility);
    window.addEventListener('pagehide', flushState);
    return () => {
      document.removeEventListener('visibilitychange', handleVisibility);
      window.removeEventListener('pagehide', flushState);
    };
  }, [persistPetToCloud]);

  const adoptPet = useCallback(
    async (rawName: string) => {
      if (!user) return;
      const fresh = createNewPetState(user.uid, rawName, 1, Date.now());
      initialOfflineCheckedRef.current = true;
      await persistPetToCloud(fresh, 'create');
      setPet(fresh);
      setNeedsAdoption(false);
    },
    [user, persistPetToCloud]
  );

  const restartAfterDeath = useCallback(
    async (rawName: string) => {
      if (!user || !petRef.current) return;
      const nextGen = (petRef.current.generation || 1) + 1;
      const fresh = createNewPetState(user.uid, rawName, nextGen, Date.now());
      initialOfflineCheckedRef.current = true;
      await persistPetToCloud(fresh, 'rebirth');
      setPet(fresh);
      setOfflineSummary(null);
    },
    [user, persistPetToCloud]
  );

  const renamePet = useCallback(
    async (rawName: string) => {
      if (!petRef.current || petRef.current.isDead || !isPersistedRef.current) return;
      const nextName = sanitizePetName(rawName);
      if (nextName === petRef.current.name) return;
      const updated: PetState = {
        ...petRef.current,
        name: nextName,
        lastUpdated: Math.max(petRef.current.bornAt, Date.now()),
      };
      setPet(updated);
      await persistPetToCloud(updated, 'rename');
    },
    [persistPetToCloud]
  );

  const applyCareMutation = useCallback(
    (mutator: (current: PetState) => Partial<PetState>) => {
      const current = petRef.current;
      if (!current || current.isDead || !isPersistedRef.current) return;
      const patch = mutator(current);
      const updated: PetState = {
        ...current,
        ...patch,
        hunger: clampStat(patch.hunger ?? current.hunger),
        cleanliness: clampStat(patch.cleanliness ?? current.cleanliness),
        fun: clampStat(patch.fun ?? current.fun),
        energy: clampStat(patch.energy ?? current.energy),
        health: clampStat(patch.health ?? current.health),
        lastUpdated: Math.max(current.bornAt, Date.now()),
      };
      setPet(updated);
      void persistPetToCloud(updated, 'state');
    },
    [persistPetToCloud]
  );

  const loginWithGoogle = useCallback(async () => {
    if (!auth) return;
    setAuthError(null);
    setNeedsAnonymousHint(false);
    setNeedsGoogleDomainHint(false);
    setIsAuthenticating(true);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      const code = (err as { code?: string })?.code ?? '';
      console.warn('Google signInWithPopup error:', code, err);

      if (
        code === 'auth/popup-blocked' ||
        code === 'auth/operation-not-supported-in-this-environment'
      ) {
        try {
          await signInWithRedirect(auth, googleProvider);
          return;
        } catch (redirectErr) {
          console.warn('Google signInWithRedirect error:', redirectErr);
          setAuthError(
            'O navegador bloqueou a janela do Google. Permita pop-ups para este site e tente novamente.'
          );
        }
      } else if (
        code === 'auth/popup-closed-by-user' ||
        code === 'auth/cancelled-popup-request'
      ) {
        setAuthError('Login com Google cancelado antes da conclusão.');
      } else if (code === 'auth/unauthorized-domain') {
        setNeedsGoogleDomainHint(true);
        setAuthError(
          `Domínio "${window.location.hostname}" não autorizado no projeto "${activeFirebaseMeta.projectId}".`
        );
      } else if (code === 'auth/operation-not-allowed') {
        setNeedsGoogleDomainHint(true);
        setAuthError(
          `O provedor Google não está ativado no projeto "${activeFirebaseMeta.projectId}" (Authentication > Sign-in method).`
        );
      } else if (code === 'auth/network-request-failed') {
        setAuthError('Falha de conexão ao tentar entrar com Google. Verifique sua internet.');
      } else {
        setNeedsGoogleDomainHint(true);
        setAuthError(
          `Não foi possível entrar com Google (${code || 'erro inesperado'}).`
        );
      }
    } finally {
      setIsAuthenticating(false);
    }
  }, []);

  const loginAnonymously = useCallback(async () => {
    if (!auth) return;
    setAuthError(null);
    setNeedsAnonymousHint(false);
    setNeedsGoogleDomainHint(false);
    setIsAuthenticating(true);
    try {
      await signInAnonymously(auth);
    } catch (err) {
      const code = (err as { code?: string })?.code ?? '';
      if (
        code === 'auth/operation-not-allowed' ||
        code === 'auth/admin-restricted-operation'
      ) {
        setNeedsAnonymousHint(true);
        setAuthError(
          'O login Anônimo precisa ser ativado no Firebase Console (Authentication > Sign-in method).'
        );
      } else {
        setAuthError(`Não foi possível entrar no modo anônimo (${code || 'erro'}).`);
      }
    } finally {
      setIsAuthenticating(false);
    }
  }, []);

  const linkGoogleAccount = useCallback(async () => {
    if (!auth?.currentUser || !auth.currentUser.isAnonymous) return;
    setAuthError(null);
    setNeedsGoogleDomainHint(false);
    setPendingGoogleCredential(null);
    try {
      await linkWithPopup(auth.currentUser, googleProvider);
    } catch (err) {
      const code = (err as { code?: string })?.code ?? '';
      console.warn('Google linkWithPopup error:', code, err);
      if (code === 'auth/credential-already-in-use') {
        const cred = GoogleAuthProvider.credentialFromError(
          err as Parameters<typeof GoogleAuthProvider.credentialFromError>[0]
        );
        if (cred) {
          setPendingGoogleCredential(cred);
        }
        setAuthError('Essa conta Google já possui um aquário salvo.');
      } else if (code === 'auth/unauthorized-domain') {
        setNeedsGoogleDomainHint(true);
        setAuthError(
          `Domínio "${window.location.hostname}" não autorizado no projeto "${activeFirebaseMeta.projectId}".`
        );
      } else if (code === 'auth/operation-not-allowed') {
        setNeedsGoogleDomainHint(true);
        setAuthError(
          `O provedor Google não está ativado no projeto "${activeFirebaseMeta.projectId}".`
        );
      } else if (code === 'auth/popup-blocked') {
        setAuthError('Pop-up bloqueado pelo navegador. Permita pop-ups para vincular o Gmail.');
      } else if (
        code !== 'auth/popup-closed-by-user' &&
        code !== 'auth/cancelled-popup-request'
      ) {
        setAuthError(`Não foi possível vincular a conta Google (${code || 'erro'}).`);
      }
    }
  }, []);

  const switchToExistingGoogleAccount = useCallback(async () => {
    if (!auth) return;
    setAuthError(null);
    setIsAuthenticating(true);
    try {
      if (pendingGoogleCredential) {
        await signInWithCredential(auth, pendingGoogleCredential);
        setPendingGoogleCredential(null);
      } else {
        await signInWithPopup(auth, googleProvider);
      }
    } catch (err) {
      console.warn('Switch to existing Google error:', err);
      setPendingGoogleCredential(null);
      await signInWithPopup(auth, googleProvider).catch(() => {
        setAuthError('Não foi possível acessar a conta Google existente.');
      });
    } finally {
      setIsAuthenticating(false);
    }
  }, [pendingGoogleCredential]);

  const logout = useCallback(async () => {
    if (!auth) return;
    const current = petRef.current;
    if (current && isPersistedRef.current) {
      await persistPetToCloud(
        { ...current, lastUpdated: Math.max(current.bornAt, Date.now()) },
        'state'
      );
    }
    await signOut(auth);
  }, [persistPetToCloud]);

  return {
    user,
    authReady,
    isAuthenticating,
    authError,
    dismissAuthError: () => {
      setAuthError(null);
      setPendingGoogleCredential(null);
    },
    needsAnonymousHint,
    needsGoogleDomainHint,
    hasPendingGoogleSwitch: Boolean(pendingGoogleCredential),
    rtdbFallbackNotice,
    dismissRtdbNotice: () => setRtdbFallbackNotice(null),
    permissionBlocked,
    pet,
    needsAdoption,
    petLoading,
    offlineSummary,
    dismissOfflineSummary: () => setOfflineSummary(null),
    fatalError,
    adoptPet,
    restartAfterDeath,
    renamePet,
    applyCareMutation,
    loginWithGoogle,
    loginAnonymously,
    linkGoogleAccount,
    switchToExistingGoogleAccount,
    logout,
  };
}
