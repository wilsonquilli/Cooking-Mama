import { useEffect, useState } from 'react';
import { readBrowser } from './browserData.js';
import { allAccountPhotos } from './devicePhotos.js';

// Photos live in IndexedDB because localStorage is too small for them.
const MAX_SIDE = 1000;
let database;

function open() {
  database ??= new Promise((resolve, reject) => {
    const request = indexedDB.open('cooking-mama-photos', 1);
    request.onupgradeneeded = () => request.result.createObjectStore('photos');
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
  return database;
}

async function run(mode, action) {
  const db = await open();
  return new Promise((resolve, reject) => {
    const transaction = db.transaction('photos', mode);
    const request = action(transaction.objectStore('photos'));
    transaction.oncomplete = () => resolve(request.result);
    transaction.onerror = transaction.onabort = () => reject(transaction.error);
  });
}

export async function savePhoto(file) {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  const context = canvas.getContext('2d');
  context.fillStyle = '#fff';
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/jpeg', 0.82));
  const id = `photo-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
  await run('readwrite', (photos) => photos.put(blob, id));
  return id;
}

// Runs once at startup, so undoing a delete during a visit still finds its photo.
export async function removeUnusedPhotos() {
  try {
    const ids = await run('readonly', (photos) => photos.getAllKeys());
    const { recipes, meals } = readBrowser();
    const used = new Set([...recipes.map((r) => r.photo), ...allAccountPhotos()]);
    Object.values(meals).forEach((slots) => Object.values(slots).forEach((m) => used.add(m.photo)));
    for (const id of ids) {
      if (!used.has(id)) await run('readwrite', (photos) => photos.delete(id));
    }
  } catch {
    // Private browsing can block IndexedDB; the app still works without photos.
  }
}

export function usePhoto(id) {
  const [photo, setPhoto] = useState({});

  useEffect(() => {
    if (!id) return undefined;
    let url;
    let active = true;
    run('readonly', (photos) => photos.get(id))
      .then((blob) => {
        if (!active || !blob) return;
        url = URL.createObjectURL(blob);
        setPhoto({ id, url });
      })
      .catch(() => {});
    return () => {
      active = false;
      if (url) URL.revokeObjectURL(url);
    };
  }, [id]);

  return id && photo.id === id ? photo.url : null;
}
