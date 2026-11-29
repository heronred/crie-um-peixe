import { initializeApp, type FirebaseApp } from 'firebase/app';
import {
  browserLocalPersistence,
  getAuth,
  GoogleAuthProvider,
  setPersistence,
  type Auth,
} from 'firebase/auth';
import { getDatabase, type Database } from 'firebase/database';
import { doc, getDocFromServer, getFirestore, type Firestore } from 'firebase/firestore';
import appletConfig from '../../firebase-applet-config.json';

interface FirebaseRuntimeConfig {
  apiKey: string;
  authDomain: string;
  databaseURL?: string;
  projectId: string;
  storageBucket?: string;
  messagingSenderId?: string;
  appId: string;
  firestoreDatabaseId?: string;
  isUsingEnvOverride: boolean;
}

const FORCE_APPLET_KEY = 'petbabilho_force_applet_config';

export const hasProvisionedAppletConfig = Boolean(
  appletConfig?.apiKey &&
    appletConfig?.projectId &&
    appletConfig.projectId !== 'remixed-project-id'
);

function readForceAppletFlag(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return (
      window.localStorage?.getItem(FORCE_APPLET_KEY) === '1' ||
      window.sessionStorage?.getItem(FORCE_APPLET_KEY) === '1'
    );
  } catch {
    return false;
  }
}

function resolveFirebaseConfig(): FirebaseRuntimeConfig | null {
  const forceApplet = readForceAppletFlag() && hasProvisionedAppletConfig;

  const envApiKey = import.meta.env.VITE_FIREBASE_API_KEY as string | undefined;
  const envProjectId = import.meta.env.VITE_FIREBASE_PROJECT_ID as string | undefined;
  const envAppId = import.meta.env.VITE_FIREBASE_APP_ID as string | undefined;
  const envDatabaseUrl = import.meta.env.VITE_FIREBASE_DATABASE_URL as string | undefined;

  if (!forceApplet && envApiKey && envProjectId && envAppId) {
    return {
      apiKey: envApiKey,
      authDomain:
        (import.meta.env.VITE_FIREBASE_AUTH_DOMAIN as string) ||
        `${envProjectId}.firebaseapp.com`,
      databaseURL: envDatabaseUrl || undefined,
      projectId: envProjectId,
      storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET as string | undefined,
      messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID as string | undefined,
      appId: envAppId,
      firestoreDatabaseId:
        envProjectId === appletConfig.projectId
          ? appletConfig.firestoreDatabaseId || undefined
          : undefined,
      isUsingEnvOverride: envProjectId !== appletConfig.projectId,
    };
  }

  if (hasProvisionedAppletConfig) {
    return {
      apiKey: appletConfig.apiKey,
      authDomain: appletConfig.authDomain,
      databaseURL: !forceApplet ? envDatabaseUrl || undefined : undefined,
      projectId: appletConfig.projectId,
      storageBucket: appletConfig.storageBucket,
      messagingSenderId: appletConfig.messagingSenderId,
      appId: appletConfig.appId,
      firestoreDatabaseId: appletConfig.firestoreDatabaseId,
      isUsingEnvOverride: false,
    };
  }

  return null;
}

const resolvedConfig = resolveFirebaseConfig();

export const isFirebaseConfigured = Boolean(resolvedConfig);
export const hasRealtimeDatabaseUrl = Boolean(resolvedConfig?.databaseURL);
export const activeFirebaseMeta = {
  projectId: resolvedConfig?.projectId ?? '',
  databaseId: resolvedConfig?.firestoreDatabaseId ?? '(default)',
  isUsingEnvOverride: Boolean(resolvedConfig?.isUsingEnvOverride),
  hasProvisionedAppletConfig,
  provisionedProjectId: appletConfig?.projectId ?? '',
};

export function switchToProvisionedAppletProject(): void {
  if (typeof window !== 'undefined') {
    try {
      window.localStorage?.setItem(FORCE_APPLET_KEY, '1');
    } catch {
      // Ignore storage error
    }
    try {
      window.sessionStorage?.setItem(FORCE_APPLET_KEY, '1');
    } catch {
      // Ignore storage error
    }
    window.location.reload();
  }
}

let app: FirebaseApp | null = null;
let authInstance: Auth | null = null;
let dbInstance: Firestore | null = null;
let rtdbInstance: Database | null = null;

if (resolvedConfig) {
  app = initializeApp(resolvedConfig);
  authInstance = getAuth(app);
  void setPersistence(authInstance, browserLocalPersistence).catch(() => {
    // Fallback to Firebase default persistence in restricted contexts
  });
  if (resolvedConfig.databaseURL) {
    rtdbInstance = getDatabase(app, resolvedConfig.databaseURL);
  }
  dbInstance = resolvedConfig.firestoreDatabaseId
    ? getFirestore(app, resolvedConfig.firestoreDatabaseId)
    : getFirestore(app);
}

export const auth = authInstance;
export const db = dbInstance;
export const rtdb = rtdbInstance;
export const googleProvider = new GoogleAuthProvider();
googleProvider.addScope('email');
googleProvider.addScope('profile');
googleProvider.setCustomParameters({ prompt: 'select_account' });

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function buildFirestoreErrorInfo(
  error: unknown,
  operationType: OperationType,
  path: string | null
): FirestoreErrorInfo {
  const currentUser = authInstance?.currentUser;
  return {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: currentUser?.uid ?? null,
      email: currentUser?.email ?? null,
      emailVerified: currentUser?.emailVerified ?? null,
      isAnonymous: currentUser?.isAnonymous ?? null,
      tenantId: currentUser?.tenantId ?? null,
      providerInfo:
        currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) ?? [],
    },
    operationType,
    path,
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo = buildFirestoreErrorInfo(error, operationType, path);
  console.error('Firebase Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

export async function testConnection(): Promise<boolean> {
  if (!dbInstance) return false;
  try {
    await getDocFromServer(doc(dbInstance, 'test', 'connection'));
    return true;
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Verifique sua configuração do Firebase: cliente offline.');
    }
    return false;
  }
}

void testConnection();
