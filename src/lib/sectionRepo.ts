import {
  collection,
  deleteDoc,
  doc,
  getDocs,
  setDoc,
} from "firebase/firestore";
import { db, isFirebaseBackend } from "./firebase";
import enLocale from "../../public/locales/en.json";
import ptBrLocale from "../../public/locales/pt-BR.json";
import type { SectionDoc } from "@/types/project";

const LOCAL_SECTIONS_KEY = "site-feital:sections:v1";

const en = enLocale as Record<string, string>;
const pt = ptBrLocale as Record<string, string>;

export const DEFAULT_SECTIONS: SectionDoc[] = [
  {
    id: "design",
    anchorId: "work",
    order: 0,
    theme: "cream",
    name: { "pt-BR": pt["nav.work"] || "Design", en: en["nav.work"] || "Design" },
    kicker: { "pt-BR": pt["work.kicker"] || "Design", en: en["work.kicker"] || "Design" },
    titleSans: { "pt-BR": pt["work.titleSans"] || "SELECTED", en: en["work.titleSans"] || "SELECTED" },
    titleSerif: { "pt-BR": pt["work.titleSerif"] || "Work", en: en["work.titleSerif"] || "Work" },
    isDefault: true,
  },
  {
    id: "illustration",
    anchorId: "illustration",
    order: 1,
    theme: "blue",
    name: {
      "pt-BR": pt["nav.illustration"] || "Ilustração",
      en: en["nav.illustration"] || "Illustration",
    },
    kicker: {
      "pt-BR": pt["illustration.kicker"] || "Ilustração",
      en: en["illustration.kicker"] || "Illustration",
    },
    titleSans: {
      "pt-BR": pt["illustration.titleSans"] || "SELECTED",
      en: en["illustration.titleSans"] || "SELECTED",
    },
    titleSerif: {
      "pt-BR": pt["illustration.titleSerif"] || "Illustration",
      en: en["illustration.titleSerif"] || "Illustration",
    },
    isDefault: true,
  },
];

function readLocalSections(): SectionDoc[] {
  try {
    const raw = localStorage.getItem(LOCAL_SECTIONS_KEY);
    if (!raw) {
      localStorage.setItem(LOCAL_SECTIONS_KEY, JSON.stringify(DEFAULT_SECTIONS));
      return DEFAULT_SECTIONS;
    }
    const parsed = JSON.parse(raw) as SectionDoc[];
    return Array.isArray(parsed) && parsed.length > 0 ? parsed : DEFAULT_SECTIONS;
  } catch {
    return DEFAULT_SECTIONS;
  }
}

function writeLocalSections(sections: SectionDoc[]): void {
  localStorage.setItem(LOCAL_SECTIONS_KEY, JSON.stringify(sections));
}

export async function listSections(): Promise<SectionDoc[]> {
  if (isFirebaseBackend && db) {
    const snap = await getDocs(collection(db, "sections"));
    if (snap.empty) {
      return DEFAULT_SECTIONS;
    }
    const docs = snap.docs.map((d) => d.data() as SectionDoc);
    return docs.sort((a, b) => a.order - b.order);
  }
  return [...readLocalSections()].sort((a, b) => a.order - b.order);
}

export async function saveSection(section: SectionDoc): Promise<SectionDoc> {
  if (isFirebaseBackend && db) {
    // Ensure default sections exist in Firestore before adding a custom one
    const snap = await getDocs(collection(db, "sections"));
    if (snap.empty) {
      for (const def of DEFAULT_SECTIONS) {
        await setDoc(doc(db, "sections", def.id), def);
      }
    }
    await setDoc(doc(db, "sections", section.id), section);
    return section;
  }

  const existing = readLocalSections();
  const filtered = existing.filter((s) => s.id !== section.id);
  filtered.push(section);
  filtered.sort((a, b) => a.order - b.order);
  writeLocalSections(filtered);
  return section;
}

export async function deleteSection(id: string): Promise<void> {
  if (id === "design" || id === "illustration") {
    throw new Error("As seções padrão não podem ser excluídas.");
  }

  if (isFirebaseBackend && db) {
    await deleteDoc(doc(db, "sections", id));
    return;
  }

  const remaining = readLocalSections().filter((s) => s.id !== id);
  writeLocalSections(remaining);
}
