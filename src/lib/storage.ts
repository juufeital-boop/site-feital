import {
  deleteObject,
  getDownloadURL,
  ref,
  uploadBytesResumable,
} from "firebase/storage";
import { isFirebaseStorage, storage } from "./firebase";

const IDB_NAME = "site-feital-local-storage";
const IDB_STORE = "assets";
const LOCAL_PREFIX = "local:";

const objectUrlCache = new Map<string, string>();

function openAssetDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(IDB_NAME, 1);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(IDB_STORE)) {
        db.createObjectStore(IDB_STORE);
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

async function idbPut(key: string, blob: Blob): Promise<void> {
  const db = await openAssetDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(IDB_STORE, "readwrite");
    tx.objectStore(IDB_STORE).put(blob, key);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

async function idbGet(key: string): Promise<Blob | undefined> {
  const db = await openAssetDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(IDB_STORE, "readonly");
    const req = tx.objectStore(IDB_STORE).get(key);
    req.onsuccess = () => resolve(req.result as Blob | undefined);
    req.onerror = () => reject(req.error);
  });
}

async function idbDelete(key: string): Promise<void> {
  const db = await openAssetDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(IDB_STORE, "readwrite");
    tx.objectStore(IDB_STORE).delete(key);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export async function resolveLocalBlobUrl(
  storagePath?: string,
  fallbackUrl?: string,
): Promise<string | undefined> {
  if (!storagePath || !storagePath.startsWith(LOCAL_PREFIX)) {
    return fallbackUrl;
  }
  const cached = objectUrlCache.get(storagePath);
  if (cached) return cached;
  try {
    const blob = await idbGet(storagePath);
    if (!blob) return fallbackUrl;
    const url = URL.createObjectURL(blob);
    objectUrlCache.set(storagePath, url);
    return url;
  } catch {
    return fallbackUrl;
  }
}

export type CompressedAsset = {
  blob: Blob;
  ext: string;
  contentType: string;
  width?: number;
  height?: number;
  aspectRatio?: number;
};

function readImageDimensions(file: Blob): Promise<{ width: number; height: number }> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      resolve({ width: img.naturalWidth, height: img.naturalHeight });
    };
    img.onerror = (err) => {
      URL.revokeObjectURL(url);
      reject(err);
    };
    img.src = url;
  });
}

/**
 * Optimizes PNG/JPEG uploads to WebP (max 2400px wide, quality 0.85) in the browser.
 * Preserves GIFs, SVGs, WebPs, and videos as-is while still extracting image dimensions.
 */
export async function compressAssetForUpload(
  file: File,
  maxWidth = 2400,
  quality = 0.85,
): Promise<CompressedAsset> {
  const mime = file.type.toLowerCase();

  if (mime.startsWith("video/")) {
    const ext = file.name.split(".").pop()?.toLowerCase() || "mp4";
    return { blob: file, ext, contentType: mime };
  }

  if (mime === "image/gif" || mime === "image/svg+xml") {
    const dims = await readImageDimensions(file).catch(() => undefined);
    const ext = mime === "image/gif" ? "gif" : "svg";
    return {
      blob: file,
      ext,
      contentType: mime,
      width: dims?.width,
      height: dims?.height,
      aspectRatio: dims && dims.height > 0 ? dims.width / dims.height : undefined,
    };
  }

  // Raster images (PNG, JPEG, WebP, AVIF): resize if wider than maxWidth and encode as WebP
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = reject;
      el.src = url;
    });

    const srcW = img.naturalWidth;
    const srcH = img.naturalHeight;
    const scale = srcW > maxWidth ? maxWidth / srcW : 1;
    const targetW = Math.max(1, Math.round(srcW * scale));
    const targetH = Math.max(1, Math.round(srcH * scale));
    const aspectRatio = targetW / targetH;

    // If already WebP and within maxWidth, keep original bytes
    if (mime === "image/webp" && scale === 1) {
      return {
        blob: file,
        ext: "webp",
        contentType: "image/webp",
        width: srcW,
        height: srcH,
        aspectRatio,
      };
    }

    const canvas = document.createElement("canvas");
    canvas.width = targetW;
    canvas.height = targetH;
    const ctx = canvas.getContext("2d");
    if (!ctx) {
      return {
        blob: file,
        ext: file.name.split(".").pop()?.toLowerCase() || "png",
        contentType: mime || "application/octet-stream",
        width: srcW,
        height: srcH,
        aspectRatio,
      };
    }

    ctx.drawImage(img, 0, 0, targetW, targetH);
    const webpBlob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, "image/webp", quality),
    );

    if (!webpBlob) {
      return {
        blob: file,
        ext: file.name.split(".").pop()?.toLowerCase() || "png",
        contentType: mime || "application/octet-stream",
        width: srcW,
        height: srcH,
        aspectRatio,
      };
    }

    return {
      blob: webpBlob,
      ext: "webp",
      contentType: "image/webp",
      width: targetW,
      height: targetH,
      aspectRatio,
    };
  } finally {
    URL.revokeObjectURL(url);
  }
}

export type UploadedAssetResult = {
  url: string;
  storagePath: string;
  aspectRatio?: number;
  sizeBytes: number;
};

function randomId(): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return crypto.randomUUID().slice(0, 12);
  }
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

export async function uploadProjectAsset(
  slug: string,
  file: File,
  onProgress?: (percent: number) => void,
): Promise<UploadedAssetResult> {
  const safeSlug = slug.trim() || "draft";
  const compressed = await compressAssetForUpload(file);
  const fileName = `${randomId()}.${compressed.ext}`;

  if (isFirebaseStorage && storage) {
    const storagePath = `projects/${safeSlug}/${fileName}`;
    const storageRef = ref(storage, storagePath);
    const uploadTask = uploadBytesResumable(storageRef, compressed.blob, {
      contentType: compressed.contentType,
      cacheControl: "public, max-age=31536000, immutable",
    });

    await new Promise<void>((resolve, reject) => {
      uploadTask.on(
        "state_changed",
        (snapshot) => {
          if (snapshot.totalBytes > 0) {
            onProgress?.(
              Math.round((snapshot.bytesTransferred / snapshot.totalBytes) * 100),
            );
          }
        },
        reject,
        () => resolve(),
      );
    });

    const url = await getDownloadURL(uploadTask.snapshot.ref);
    onProgress?.(100);
    return {
      url,
      storagePath,
      aspectRatio: compressed.aspectRatio,
      sizeBytes: compressed.blob.size,
    };
  }

  // Local dev mode (IndexedDB) — works identically without Firebase Blaze
  const storagePath = `${LOCAL_PREFIX}projects/${safeSlug}/${fileName}`;
  await idbPut(storagePath, compressed.blob);
  const url = URL.createObjectURL(compressed.blob);
  objectUrlCache.set(storagePath, url);
  onProgress?.(100);

  return {
    url,
    storagePath,
    aspectRatio: compressed.aspectRatio,
    sizeBytes: compressed.blob.size,
  };
}

export async function deleteStorageAsset(storagePath?: string): Promise<void> {
  if (!storagePath) return;

  if (storagePath.startsWith(LOCAL_PREFIX)) {
    const cached = objectUrlCache.get(storagePath);
    if (cached) {
      URL.revokeObjectURL(cached);
      objectUrlCache.delete(storagePath);
    }
    await idbDelete(storagePath).catch(() => undefined);
    return;
  }

  if (isFirebaseStorage && storage) {
    const storageRef = ref(storage, storagePath);
    await deleteObject(storageRef).catch(() => undefined);
  }
}
