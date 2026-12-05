// Your profile photo and cover photo, kept on this device for now.
// They move to the backend (Supabase Storage) once photo sharing is set up there.
import * as ImagePicker from 'expo-image-picker';
import { useSyncExternalStore } from 'react';

type Photos = { avatar: string | null; cover: string | null };
const KEY = 'waywil:photos';
let photos: Photos = load();
const listeners = new Set<() => void>();

function load(): Photos {
  try {
    const raw = globalThis.localStorage?.getItem(KEY);
    return raw ? { avatar: null, cover: null, ...JSON.parse(raw) } : { avatar: null, cover: null };
  } catch {
    return { avatar: null, cover: null };
  }
}

function set(next: Photos) {
  photos = next;
  try {
    globalThis.localStorage?.setItem(KEY, JSON.stringify(next));
  } catch {
    // Too big to save, or no storage: it still shows until the app closes.
  }
  listeners.forEach((l) => l());
}

export function usePhotos(): Photos {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    () => photos,
    () => photos,
  );
}

/** Let the person pick a photo from their library and crop it. Returns false if they cancel. */
export async function pickPhoto(which: 'avatar' | 'cover'): Promise<boolean> {
  const res = await ImagePicker.launchImageLibraryAsync({
    mediaTypes: ['images'],
    allowsEditing: true,
    aspect: which === 'avatar' ? [1, 1] : [8, 3],
    quality: which === 'avatar' ? 0.4 : 0.5,
    base64: true,
  });
  if (res.canceled || !res.assets?.[0]) return false;
  const a = res.assets[0];
  const uri = a.base64 ? `data:${a.mimeType ?? 'image/jpeg'};base64,${a.base64}` : a.uri;
  set({ ...photos, [which]: uri });
  return true;
}

export function removePhoto(which: 'avatar' | 'cover') {
  set({ ...photos, [which]: null });
}
