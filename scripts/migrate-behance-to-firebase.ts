import crypto from "node:crypto";
import fs from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";
import { cert, initializeApp, type ServiceAccount } from "firebase-admin/app";
import { getFirestore } from "firebase-admin/firestore";
import { getStorage } from "firebase-admin/storage";
import { designProjects, illustrationProjects } from "../src/data/projects";
import { behanceContent, type BehanceModule } from "../src/data/behance";
import {
  buildSeedProjects,
  type CanvasBuilderOptions,
} from "../src/lib/defaultCanvas";

const ROOT = path.resolve(process.cwd());
const PUBLIC_DIR = path.join(ROOT, "public");
const DRY_RUN = process.argv.includes("--dry-run");
const CONCURRENCY = 4;
const MAX_WIDTH = 2400;
const WEBP_QUALITY = 85;

type ProcessedAsset = {
  buffer: Buffer;
  ext: string;
  contentType: string;
  aspectRatio: number;
  sha1Short: string;
  originalBytes: number;
};

function collectModuleUrls(modules: BehanceModule[]): string[] {
  const urls: string[] = [];
  for (const mod of modules) {
    if (mod.type === "image") {
      urls.push(mod.src);
    } else if (mod.type === "video") {
      if (mod.poster) urls.push(mod.poster);
      if (mod.src) urls.push(mod.src);
    } else if (mod.type === "grid") {
      urls.push(...collectModuleUrls(mod.items));
    }
  }
  return urls;
}

async function fetchSourceBuffer(
  src: string,
): Promise<{ buffer: Buffer; extHint: string }> {
  if (src.startsWith("/")) {
    const localPath = path.join(PUBLIC_DIR, src.replace(/^\/+/, ""));
    const buffer = await fs.readFile(localPath);
    const extHint = path.extname(localPath).replace(".", "").toLowerCase();
    return { buffer, extHint };
  }

  let lastErr: unknown;
  for (let attempt = 1; attempt <= 3; attempt++) {
    try {
      const res = await fetch(src, {
        headers: {
          "User-Agent": "site-feital-migrator/1.0",
        },
      });
      if (!res.ok) {
        throw new Error(`HTTP ${res.status} for ${src}`);
      }
      const arrayBuffer = await res.arrayBuffer();
      const urlPath = new URL(src).pathname;
      const extHint = path.extname(urlPath).replace(".", "").toLowerCase();
      return { buffer: Buffer.from(arrayBuffer), extHint };
    } catch (err) {
      lastErr = err;
      await new Promise((r) => setTimeout(r, 500 * attempt));
    }
  }
  throw lastErr;
}

async function processImageBuffer(
  raw: Buffer,
  extHint: string,
  src: string,
): Promise<ProcessedAsset> {
  const sha1Short = crypto
    .createHash("sha1")
    .update(src)
    .digest("hex")
    .slice(0, 12);

  if (extHint === "gif") {
    const meta = await sharp(raw, {
      animated: false,
      limitInputPixels: false,
    }).metadata();
    const width = meta.width ?? 1200;
    const height = meta.height ?? 800;
    return {
      buffer: raw,
      ext: "gif",
      contentType: "image/gif",
      aspectRatio: width / Math.max(height, 1),
      sha1Short,
      originalBytes: raw.byteLength,
    };
  }

  if (extHint === "svg") {
    return {
      buffer: raw,
      ext: "svg",
      contentType: "image/svg+xml",
      aspectRatio: 1.5,
      sha1Short,
      originalBytes: raw.byteLength,
    };
  }

  const image = sharp(raw, { limitInputPixels: false }).rotate();
  const meta = await image.metadata();
  const srcW = meta.width ?? 1200;
  const srcH = meta.height ?? 800;

  const resized =
    srcW > MAX_WIDTH ? image.resize({ width: MAX_WIDTH, withoutEnlargement: true }) : image;
  const webpBuffer = await resized.webp({ quality: WEBP_QUALITY }).toBuffer();
  const outMeta = await sharp(webpBuffer).metadata();
  const outW = outMeta.width ?? srcW;
  const outH = outMeta.height ?? srcH;

  return {
    buffer: webpBuffer,
    ext: "webp",
    contentType: "image/webp",
    aspectRatio: outW / Math.max(outH, 1),
    sha1Short,
    originalBytes: raw.byteLength,
  };
}

async function runWithConcurrency<T, R>(
  items: T[],
  limit: number,
  fn: (item: T) => Promise<R>,
): Promise<R[]> {
  const results: R[] = new Array(items.length);
  let nextIdx = 0;

  async function worker() {
    while (nextIdx < items.length) {
      const idx = nextIdx++;
      results[idx] = await fn(items[idx]);
    }
  }

  await Promise.all(
    Array.from({ length: Math.min(limit, items.length) }, () => worker()),
  );
  return results;
}

async function readBucketFromEnvLocal(): Promise<string | undefined> {
  if (process.env.FIREBASE_STORAGE_BUCKET) {
    return process.env.FIREBASE_STORAGE_BUCKET;
  }
  if (process.env.VITE_FIREBASE_STORAGE_BUCKET) {
    return process.env.VITE_FIREBASE_STORAGE_BUCKET;
  }
  try {
    const envFile = await fs.readFile(path.join(ROOT, ".env.local"), "utf8");
    const match = envFile.match(/^VITE_FIREBASE_STORAGE_BUCKET=(.+)$/m);
    return match?.[1]?.trim();
  } catch {
    return undefined;
  }
}

async function initFirebaseAdmin() {
  const keyPath =
    process.env.GOOGLE_APPLICATION_CREDENTIALS ||
    path.join(ROOT, "serviceAccountKey.json");
  const rawKey = await fs.readFile(keyPath, "utf8");
  const serviceAccount = JSON.parse(rawKey) as ServiceAccount & {
    project_id?: string;
  };
  const bucketName =
    (await readBucketFromEnvLocal()) ||
    (serviceAccount.project_id
      ? `${serviceAccount.project_id}.firebasestorage.app`
      : undefined);

  if (!bucketName) {
    throw new Error(
      "Could not determine FIREBASE_STORAGE_BUCKET. Set it in .env.local or environment.",
    );
  }

  initializeApp({
    credential: cert(serviceAccount),
    storageBucket: bucketName,
  });

  const db = getFirestore();
  db.settings({ ignoreUndefinedProperties: true });

  return {
    db,
    bucket: getStorage().bucket(bucketName),
    bucketName,
  };
}

async function main() {
  console.log(
    DRY_RUN
      ? "\n[DRY RUN] Measuring & optimizing all Behance + local project images (no Firebase writes)...\n"
      : "\n[LIVE] Migrating all Behance + local project images to Firebase Storage & Firestore...\n",
  );

  const fb = DRY_RUN ? null : await initFirebaseAdmin();

  // Deduplicate slugs across design & illustration
  const slugs = Array.from(
    new Set([
      ...designProjects.map((p) => p.slug),
      ...illustrationProjects.map((p) => p.slug),
    ]),
  );

  const optionsBySlug: Record<string, CanvasBuilderOptions> = {};
  let totalOriginalBytes = 0;
  let totalOptimizedBytes = 0;
  let totalFiles = 0;
  let skippedUploads = 0;

  for (const slug of slugs) {
    const rawProject =
      designProjects.find((p) => p.slug === slug) ??
      illustrationProjects.find((p) => p.slug === slug)!;
    const content = behanceContent[slug];

    const assetUrls = Array.from(
      new Set([
        rawProject.image,
        ...(content?.hero ? [content.hero] : []),
        ...collectModuleUrls(content?.modules ?? []),
      ]),
    );

    const aspectRatios: Record<string, number> = {};
    const urlMap: Record<string, { url: string; storagePath: string }> = {};

    console.log(`Processing "${slug}" (${assetUrls.length} unique assets)...`);

    await runWithConcurrency(assetUrls, CONCURRENCY, async (src) => {
      const { buffer, extHint } = await fetchSourceBuffer(src);
      const processed = await processImageBuffer(buffer, extHint, src);

      totalFiles++;
      totalOriginalBytes += processed.originalBytes;
      totalOptimizedBytes += processed.buffer.byteLength;
      aspectRatios[src] = processed.aspectRatio;

      const storagePath = `projects/${slug}/${processed.sha1Short}.${processed.ext}`;

      if (!DRY_RUN && fb) {
        const fileRef = fb.bucket.file(storagePath);
        const [exists] = await fileRef.exists();
        let token: string;

        if (exists) {
          skippedUploads++;
          const [meta] = await fileRef.getMetadata();
          token =
            (meta.metadata?.firebaseStorageDownloadTokens as string) ||
            crypto.randomUUID();
        } else {
          token = crypto.randomUUID();
          await fileRef.save(processed.buffer, {
            resumable: false,
            metadata: {
              contentType: processed.contentType,
              cacheControl: "public, max-age=31536000, immutable",
              metadata: {
                firebaseStorageDownloadTokens: token,
              },
            },
          });
        }

        const encodedPath = encodeURIComponent(storagePath);
        const downloadUrl = `https://firebasestorage.googleapis.com/v0/b/${fb.bucketName}/o/${encodedPath}?alt=media&token=${token}`;
        urlMap[src] = { url: downloadUrl, storagePath };
      }
    });

    optionsBySlug[slug] = { aspectRatios, urlMap };
  }

  const projectDocs = buildSeedProjects(optionsBySlug);

  if (!DRY_RUN && fb) {
    console.log(`\nWriting ${projectDocs.length} project documents to Firestore...`);
    const batch = fb.db.batch();
    for (const project of projectDocs) {
      batch.set(fb.db.collection("projects").doc(project.slug), project);
    }
    await batch.commit();
  }

  const origMb = (totalOriginalBytes / (1024 * 1024)).toFixed(2);
  const optMb = (totalOptimizedBytes / (1024 * 1024)).toFixed(2);
  const pctOfFree = ((totalOptimizedBytes / (5 * 1024 * 1024 * 1024)) * 100).toFixed(2);

  console.log("\n==========================================");
  console.log(`Projects prepared: ${projectDocs.length}`);
  console.log(`Total assets processed: ${totalFiles}`);
  if (!DRY_RUN) {
    console.log(`Already in Storage (skipped): ${skippedUploads}`);
  }
  console.log(`Original size:  ${origMb} MB`);
  console.log(`Optimized size: ${optMb} MB (${pctOfFree}% of 5 GB Blaze free limit)`);
  console.log("==========================================\n");
}

main().catch((err) => {
  console.error("Migration failed:", err);
  process.exit(1);
});
