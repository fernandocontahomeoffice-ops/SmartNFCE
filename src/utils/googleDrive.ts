import { initializeApp, getApps } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  onAuthStateChanged,
  signInWithPopup,
  type User,
} from 'firebase/auth';
import firebaseConfig from '../../firebase-applet-config.json';
import { parseBackupPayload, type SmartNFCBackupPayload } from './backupPayload';

export const SCOPES = ['https://www.googleapis.com/auth/drive.file'];
export const DRIVE_BACKUP_FILENAME = 'smartnfc_backup.json';

const app = getApps().length > 0 ? getApps()[0] : initializeApp(firebaseConfig);
const auth = getAuth(app);

const provider = new GoogleAuthProvider();
SCOPES.forEach((scope) => provider.addScope(scope));

let isSigningIn = false;
// Strictly in-memory access token cache (never persisted to localStorage/sessionStorage)
let cachedAccessToken: string | null = null;

export interface DriveBackupFileMeta {
  id: string;
  name: string;
  modifiedTime?: string;
  size?: string;
}

export const initAuth = (
  onAuthSuccess?: (user: User, token: string) => void,
  onAuthFailure?: () => void
) => {
  return onAuthStateChanged(auth, (user: User | null) => {
    if (user) {
      if (cachedAccessToken) {
        onAuthSuccess?.(user, cachedAccessToken);
      } else if (!isSigningIn) {
        cachedAccessToken = null;
        onAuthFailure?.();
      }
    } else {
      cachedAccessToken = null;
      onAuthFailure?.();
    }
  });
};

export const googleSignIn = async (): Promise<{ user: User; accessToken: string }> => {
  try {
    isSigningIn = true;
    const result = await signInWithPopup(auth, provider);
    const credential = GoogleAuthProvider.credentialFromResult(result);
    if (!credential?.accessToken) {
      throw new Error('Não foi possível obter acesso ao Google Drive.');
    }
    cachedAccessToken = credential.accessToken;
    return { user: result.user, accessToken: cachedAccessToken };
  } finally {
    isSigningIn = false;
  }
};

export const getAccessToken = (): string | null => cachedAccessToken;

export const logoutGoogle = async (): Promise<void> => {
  cachedAccessToken = null;
  await auth.signOut();
};

export async function findDriveBackupFile(
  accessToken: string
): Promise<DriveBackupFileMeta | null> {
  const query = encodeURIComponent(
    `name='${DRIVE_BACKUP_FILENAME}' and trashed=false and mimeType='application/json'`
  );
  const url = `https://www.googleapis.com/drive/v3/files?q=${query}&fields=files(id,name,modifiedTime,size)&orderBy=modifiedTime desc&pageSize=1`;

  const res = await fetch(url, {
    headers: { Authorization: `Bearer ${accessToken}` },
  });

  if (res.status === 401) {
    cachedAccessToken = null;
    throw new Error('Sessão do Google expirada. Faça login novamente.');
  }
  if (!res.ok) {
    throw new Error('Não foi possível consultar o Google Drive.');
  }

  const data = (await res.json()) as { files?: DriveBackupFileMeta[] };
  return data.files && data.files.length > 0 ? data.files[0] : null;
}

export async function downloadDriveBackup(
  accessToken: string,
  fileId: string
): Promise<SmartNFCBackupPayload> {
  const res = await fetch(
    `https://www.googleapis.com/drive/v3/files/${encodeURIComponent(fileId)}?alt=media`,
    {
      headers: { Authorization: `Bearer ${accessToken}` },
    }
  );

  if (res.status === 401) {
    cachedAccessToken = null;
    throw new Error('Sessão do Google expirada. Faça login novamente.');
  }
  if (!res.ok) {
    throw new Error('Erro ao baixar o backup do Google Drive.');
  }

  const json = await res.json();
  return parseBackupPayload(json);
}

export async function saveDriveBackup(
  accessToken: string,
  payload: SmartNFCBackupPayload,
  existingFileId?: string | null
): Promise<DriveBackupFileMeta> {
  const boundary = `smartnfc_${Date.now()}`;
  const metadata = existingFileId
    ? { name: DRIVE_BACKUP_FILENAME, mimeType: 'application/json' }
    : {
        name: DRIVE_BACKUP_FILENAME,
        mimeType: 'application/json',
        description: 'Backup automático SmartNFC (notas NFC-e, lista de compras e despensa)',
      };

  const body =
    `--${boundary}\r\n` +
    `Content-Type: application/json; charset=UTF-8\r\n\r\n` +
    `${JSON.stringify(metadata)}\r\n` +
    `--${boundary}\r\n` +
    `Content-Type: application/json\r\n\r\n` +
    `${JSON.stringify(payload, null, 2)}\r\n` +
    `--${boundary}--`;

  const uploadUrl = existingFileId
    ? `https://www.googleapis.com/upload/drive/v3/files/${encodeURIComponent(existingFileId)}?uploadType=multipart&fields=id,name,modifiedTime,size`
    : `https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id,name,modifiedTime,size`;

  const res = await fetch(uploadUrl, {
    method: existingFileId ? 'PATCH' : 'POST',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': `multipart/related; boundary=${boundary}`,
    },
    body,
  });

  if (res.status === 401) {
    cachedAccessToken = null;
    throw new Error('Sessão do Google expirada. Faça login novamente.');
  }
  if (!res.ok) {
    throw new Error('Não foi possível salvar o backup no Google Drive.');
  }

  return (await res.json()) as DriveBackupFileMeta;
}
