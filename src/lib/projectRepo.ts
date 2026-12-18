import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  query,
  setDoc,
  where,
  writeBatch,
} from "firebase/firestore";
import { db, isFirebaseBackend } from "./firebase";
import { buildSeedProjects } from "./defaultCanvas";
import { deleteStorageAsset, resolveLocalBlobUrl } from "./storage";
import type { ProjectDoc, ProjectSection } from "@/types/project";

const LOCAL_PROJECTS_KEY = "site-feital:projects:v1";

function collectProjectStoragePaths(project: ProjectDoc): string[] {
  const paths: string[] = [];
  if (project.imageStoragePath) paths.push(project.imageStoragePath);
  if (project.heroStoragePath) paths.push(project.heroStoragePath);
  for (const item of project.canvas.items) {
    if (item.storagePath) paths.push(item.storagePath);
    if (item.posterStoragePath) paths.push(item.posterStoragePath);
  }
  return paths;
}

async function hydrateLocalAssets(project: ProjectDoc): Promise<ProjectDoc> {
  const image =
    (await resolveLocalBlobUrl(project.imageStoragePath, project.image)) ??
    project.image;
  const hero = project.hero
    ? await resolveLocalBlobUrl(project.heroStoragePath, project.hero)
    : undefined;

  const items = await Promise.all(
    project.canvas.items.map(async (item) => ({
      ...item,
      src: item.src
        ? await resolveLocalBlobUrl(item.storagePath, item.src)
        : undefined,
      poster: item.poster
        ? await resolveLocalBlobUrl(item.posterStoragePath, item.poster)
        : undefined,
    })),
  );

  return {
    ...project,
    image,
    hero,
    canvas: {
      ...project.canvas,
      items,
    },
  };
}

function readLocalRaw(): ProjectDoc[] {
  try {
    const raw = localStorage.getItem(LOCAL_PROJECTS_KEY);
    if (!raw) {
      const seeded = buildSeedProjects();
      localStorage.setItem(LOCAL_PROJECTS_KEY, JSON.stringify(seeded));
      return seeded;
    }
    const parsed = JSON.parse(raw) as ProjectDoc[];
    return Array.isArray(parsed) ? parsed : buildSeedProjects();
  } catch {
    return buildSeedProjects();
  }
}

function writeLocalRaw(projects: ProjectDoc[]): void {
  localStorage.setItem(LOCAL_PROJECTS_KEY, JSON.stringify(projects));
}

function stripUndefined<T>(value: T): T {
  if (Array.isArray(value)) {
    return value.map((v) => stripUndefined(v)) as unknown as T;
  }
  if (value && typeof value === "object") {
    const result: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      if (v !== undefined) {
        result[k] = stripUndefined(v);
      }
    }
    return result as T;
  }
  return value;
}

export async function listProjects(options: {
  publishedOnly?: boolean;
} = {}): Promise<ProjectDoc[]> {
  const { publishedOnly = false } = options;

  if (isFirebaseBackend && db) {
    const colRef = collection(db, "projects");
    const q = publishedOnly
      ? query(colRef, where("published", "==", true))
      : colRef;
    const snap = await getDocs(q);
    if (snap.empty && publishedOnly) {
      // Safe fallback to static seed if Firestore hasn't been seeded yet
      return buildSeedProjects();
    }
    const docs = snap.docs.map((d) => d.data() as ProjectDoc);
    return Promise.all(docs.map(hydrateLocalAssets));
  }

  const all = readLocalRaw();
  const filtered = publishedOnly ? all.filter((p) => p.published) : all;
  return Promise.all(filtered.map(hydrateLocalAssets));
}

export async function getProjectBySlug(
  slug: string,
): Promise<ProjectDoc | null> {
  if (!slug) return null;

  if (isFirebaseBackend && db) {
    const snap = await getDoc(doc(db, "projects", slug));
    if (!snap.exists()) {
      const fallback = buildSeedProjects().find((p) => p.slug === slug);
      return fallback ?? null;
    }
    return hydrateLocalAssets(snap.data() as ProjectDoc);
  }

  const found = readLocalRaw().find((p) => p.slug === slug);
  return found ? hydrateLocalAssets(found) : null;
}

export async function saveProject(
  project: ProjectDoc,
  previousSlug?: string,
): Promise<ProjectDoc> {
  const now = new Date().toISOString();
  const payload: ProjectDoc = stripUndefined({
    ...project,
    createdAt: project.createdAt ?? now,
    updatedAt: now,
  });

  if (isFirebaseBackend && db) {
    await setDoc(doc(db, "projects", payload.slug), payload);
    if (previousSlug && previousSlug !== payload.slug) {
      await deleteDoc(doc(db, "projects", previousSlug));
    }
    return hydrateLocalAssets(payload);
  }

  const existing = readLocalRaw();
  const filtered = existing.filter(
    (p) => p.slug !== payload.slug && (!previousSlug || p.slug !== previousSlug),
  );
  filtered.push(payload);
  writeLocalRaw(filtered);
  return hydrateLocalAssets(payload);
}

export async function deleteProject(project: ProjectDoc): Promise<void> {
  const paths = collectProjectStoragePaths(project);

  if (isFirebaseBackend && db) {
    await deleteDoc(doc(db, "projects", project.slug));
  } else {
    const remaining = readLocalRaw().filter((p) => p.slug !== project.slug);
    writeLocalRaw(remaining);
  }

  // Best-effort cleanup of uploaded assets in Storage / IndexedDB
  await Promise.all(paths.map((p) => deleteStorageAsset(p)));
}

export async function reorderProjectsInSection(
  section: ProjectSection,
  orderedSlugs: string[],
): Promise<void> {
  const now = new Date().toISOString();

  if (isFirebaseBackend && db) {
    const batch = writeBatch(db);
    orderedSlugs.forEach((slug, index) => {
      batch.update(doc(db, "projects", slug), {
        [`sectionOrder.${section}`]: index,
        updatedAt: now,
      });
    });
    await batch.commit();
    return;
  }

  const all = readLocalRaw();
  const indexMap = new Map(orderedSlugs.map((slug, i) => [slug, i]));
  const updated = all.map((p) => {
    const nextIdx = indexMap.get(p.slug);
    if (nextIdx === undefined) return p;
    return {
      ...p,
      sectionOrder: {
        ...p.sectionOrder,
        [section]: nextIdx,
      },
      updatedAt: now,
    };
  });
  writeLocalRaw(updated);
}

export async function seedProjectsToBackend(): Promise<number> {
  const seeds = buildSeedProjects();
  if (isFirebaseBackend && db) {
    const batch = writeBatch(db);
    for (const p of seeds) {
      batch.set(doc(db, "projects", p.slug), stripUndefined(p));
    }
    await batch.commit();
    return seeds.length;
  }
  writeLocalRaw(seeds);
  return seeds.length;
}
