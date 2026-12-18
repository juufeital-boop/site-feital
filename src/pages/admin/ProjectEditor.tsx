import { useEffect, useRef, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import {
  ArrowLeft,
  Monitor,
  Plus,
  Save,
  Smartphone,
  Trash2,
  Upload,
} from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import {
  useAllProjects,
  useProjectBySlug,
  useSaveProject,
} from "@/hooks/useProjects";
import { useSections } from "@/hooks/useSections";
import { deleteStorageAsset, uploadProjectAsset } from "@/lib/storage";
import {
  GRADIENT_OPTIONS,
  emptyLocalizedText,
  type LocalizedText,
  type ProjectDoc,
  type ProjectSection,
} from "@/types/project";
import { CanvasEditor } from "@/components/admin/CanvasEditor";
import { ProjectDetailView } from "@/pages/ProjectDetail";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";

function slugify(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function createEmptyProject(nextDesignOrder: number): ProjectDoc {
  return {
    slug: "",
    sections: ["design"],
    sectionOrder: { design: nextDesignOrder },
    published: false,
    title: emptyLocalizedText(),
    category: emptyLocalizedText(),
    year: String(new Date().getFullYear()),
    gradientClass: "gradient-g1",
    image: "",
    behanceUrl: "",
    overview: [emptyLocalizedText()],
    role: emptyLocalizedText(),
    scope: [emptyLocalizedText()],
    layoutOptions: { frameless: false },
    canvas: {
      gridColumns: 24,
      snapStepY: Math.round((100 / 24) * 100) / 100,
      height: 60,
      items: [],
    },
  };
}

const ProjectEditor = () => {
  const { slug } = useParams<{ slug: string }>();
  const isNew = !slug;
  const navigate = useNavigate();

  const { data: existingProject, isLoading } = useProjectBySlug(slug);
  const { data: allProjects = [] } = useAllProjects();
  const { data: sections = [] } = useSections();
  const saveMutation = useSaveProject();

  const [draft, setDraft] = useState<ProjectDoc | null>(null);
  const [slugTouched, setSlugTouched] = useState(!isNew);
  const [copyLang, setCopyLang] = useState<"pt-BR" | "en">("pt-BR");
  const [previewViewport, setPreviewViewport] = useState<"desktop" | "mobile">(
    "desktop",
  );
  const [uploadingCover, setUploadingCover] = useState(false);
  const [uploadingHero, setUploadingHero] = useState(false);
  const deletedStoragePathsRef = useRef<Set<string>>(new Set());

  useEffect(() => {
    if (isNew) {
      setDraft((prev) => prev ?? createEmptyProject(allProjects.length));
    } else if (existingProject) {
      setDraft(existingProject);
    }
  }, [isNew, existingProject, allProjects.length]);

  const trackDeletedAsset = (storagePath?: string) => {
    if (storagePath) deletedStoragePathsRef.current.add(storagePath);
  };

  const updateDraft = (patch: Partial<ProjectDoc>) => {
    setDraft((prev) => (prev ? { ...prev, ...patch } : prev));
  };

  const toggleSection = (section: ProjectSection, checked: boolean) => {
    if (!draft) return;
    const nextSections = checked
      ? Array.from(new Set([...draft.sections, section]))
      : draft.sections.filter((s) => s !== section);
    const nextOrder = { ...draft.sectionOrder };
    if (checked && nextOrder[section] === undefined) {
      nextOrder[section] = allProjects.filter((p) =>
        p.sections.includes(section),
      ).length;
    }
    updateDraft({ sections: nextSections, sectionOrder: nextOrder });
  };

  const handleUploadImage = async (
    target: "cover" | "hero",
    file: File | undefined,
  ) => {
    if (!file || !draft) return;
    const setBusy = target === "cover" ? setUploadingCover : setUploadingHero;
    setBusy(true);
    try {
      const res = await uploadProjectAsset(draft.slug || "draft", file);
      if (target === "cover") {
        trackDeletedAsset(draft.imageStoragePath);
        updateDraft({ image: res.url, imageStoragePath: res.storagePath });
      } else {
        trackDeletedAsset(draft.heroStoragePath);
        updateDraft({ hero: res.url, heroStoragePath: res.storagePath });
      }
      toast.success(
        `${target === "cover" ? "Capa" : "Banner"} enviado (WebP)`,
      );
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Falha no envio");
    } finally {
      setBusy(false);
    }
  };

  const handleSave = async () => {
    if (!draft) return;
    const cleanSlug = slugify(draft.slug);
    if (!cleanSlug) {
      toast.error("Digite um slug válido para o projeto");
      return;
    }
    if (draft.sections.length === 0) {
      toast.error("Atribua o projeto a pelo menos uma seção");
      return;
    }
    if (!draft.title["pt-BR"].trim() && !draft.title.en.trim()) {
      toast.error("Digite o título do projeto");
      return;
    }

    const cleaned: ProjectDoc = {
      ...draft,
      slug: cleanSlug,
      overview: draft.overview.filter(
        (p) => p["pt-BR"].trim() || p.en.trim(),
      ),
      scope: draft.scope.filter((s) => s["pt-BR"].trim() || s.en.trim()),
    };

    try {
      const saved = await saveMutation.mutateAsync({
        project: cleaned,
        previousSlug: isNew ? undefined : slug,
      });

      const toDelete = Array.from(deletedStoragePathsRef.current);
      deletedStoragePathsRef.current.clear();
      await Promise.all(toDelete.map((p) => deleteStorageAsset(p)));

      toast.success("Projeto salvo!");
      if (isNew || saved.slug !== slug) {
        navigate(`/admin/projects/${saved.slug}`, { replace: true });
      }
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Falha ao salvar projeto",
      );
    }
  };

  if (!isNew && isLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-cream text-ink">
        <span className="text-xs font-bold uppercase tracking-[1.2px]">
          Carregando projeto...
        </span>
      </div>
    );
  }

  if (!draft) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-cream text-ink">
        <p className="text-sm font-bold">Projeto não encontrado.</p>
        <Button
          asChild
          variant="outline"
          className="mt-4 rounded-xl border-2 border-ink"
        >
          <Link to="/admin">Voltar ao Painel</Link>
        </Button>
      </div>
    );
  }

  const updateLocalizedList = (
    field: "overview" | "scope",
    index: number,
    value: string,
  ) => {
    const list = [...draft[field]];
    list[index] = {
      ...(list[index] ?? emptyLocalizedText()),
      [copyLang]: value,
    };
    updateDraft({ [field]: list });
  };

  const addLocalizedListItem = (field: "overview" | "scope") => {
    updateDraft({ [field]: [...draft[field], emptyLocalizedText()] });
  };

  const removeLocalizedListItem = (
    field: "overview" | "scope",
    index: number,
  ) => {
    const next = draft[field].filter((_, i) => i !== index);
    updateDraft({ [field]: next });
  };

  const updateLocalizedField = (
    field: "title" | "category" | "role",
    value: string,
  ) => {
    const next: LocalizedText = {
      ...draft[field],
      [copyLang]: value,
    };
    const patch: Partial<ProjectDoc> = { [field]: next };
    if (field === "title" && !slugTouched) {
      patch.slug = slugify(value);
    }
    updateDraft(patch);
  };

  return (
    <div className="min-h-screen bg-cream text-ink">
      {/* Barra superior fixa */}
      <header className="sticky top-0 z-30 border-b-2 border-ink bg-cream px-4 py-3.5 md:px-10">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <Link
              to="/admin"
              className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-[1px] hover:opacity-60"
            >
              <ArrowLeft className="size-4" />
              Painel
            </Link>
            <span className="text-ink/30">/</span>
            <h1 className="truncate font-display text-xl font-extrabold uppercase tracking-[-0.02em]">
              {isNew
                ? "Novo Projeto"
                : draft.title["pt-BR"] || draft.title.en || draft.slug}
            </h1>
          </div>

          <div className="flex items-center gap-4">
            <label className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.8px]">
              <Switch
                checked={draft.published}
                onCheckedChange={(checked) =>
                  updateDraft({ published: checked })
                }
              />
              {draft.published ? "Publicado" : "Rascunho"}
            </label>

            <Button
              type="button"
              onClick={() => void handleSave()}
              disabled={saveMutation.isPending}
              className="rounded-xl border-2 border-ink bg-blue text-xs font-bold uppercase tracking-[0.8px] text-cream hover:bg-blue/90"
            >
              <Save className="mr-1.5 size-4" />
              {saveMutation.isPending ? "Salvando..." : "Salvar Projeto"}
            </Button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-[1440px] px-4 py-8 md:px-10">
        <Tabs defaultValue="canvas" className="w-full">
          <TabsList className="mb-6 grid h-auto w-full max-w-xl grid-cols-3 overflow-hidden rounded-xl border-2 border-ink bg-cream p-0">
            <TabsTrigger
              value="details"
              className="h-10 rounded-none px-4 text-xs font-bold uppercase tracking-[0.8px] text-ink/70 data-[state=active]:bg-ink data-[state=active]:text-cream data-[state=active]:shadow-none"
            >
              1. Detalhes e Textos
            </TabsTrigger>
            <TabsTrigger
              value="canvas"
              className="h-10 rounded-none px-4 text-xs font-bold uppercase tracking-[0.8px] text-ink/70 data-[state=active]:bg-ink data-[state=active]:text-cream data-[state=active]:shadow-none"
            >
              2. Layout do Canvas
            </TabsTrigger>
            <TabsTrigger
              value="preview"
              className="h-10 rounded-none px-4 text-xs font-bold uppercase tracking-[0.8px] text-ink/70 data-[state=active]:bg-ink data-[state=active]:text-cream data-[state=active]:shadow-none"
            >
              3. Pré-visualização
            </TabsTrigger>
          </TabsList>

          {/* ABA 1: DETALHES E TEXTOS */}
          <TabsContent value="details" className="space-y-6">
            <div className="grid grid-cols-1 gap-6 rounded-2xl border-2 border-ink bg-cream p-6 md:grid-cols-2">
              <div>
                <Label className="text-xs font-bold uppercase tracking-[0.8px]">
                  Slug da URL
                </Label>
                <Input
                  value={draft.slug}
                  placeholder="ex.: life-at-hurb"
                  onChange={(e) => {
                    setSlugTouched(true);
                    updateDraft({ slug: slugify(e.target.value) });
                  }}
                  className="mt-1.5 rounded-xl border-2 border-ink bg-cream"
                />
                <p className="mt-1 text-[11px] text-ink/60">
                  Link público: <code>/work/{draft.slug || "slug"}</code>
                </p>
              </div>

              <div>
                <Label className="text-xs font-bold uppercase tracking-[0.8px]">
                  Seções (Onde aparece na página inicial)
                </Label>
                <div className="mt-3 flex flex-wrap items-center gap-x-6 gap-y-2">
                  {sections.map((sec) => (
                    <label
                      key={sec.id}
                      className="flex cursor-pointer items-center gap-2 text-sm font-bold"
                    >
                      <Checkbox
                        checked={draft.sections.includes(sec.id)}
                        onCheckedChange={(checked) =>
                          toggleSection(sec.id, Boolean(checked))
                        }
                        className="border-2 border-ink"
                      />
                      {sec.name["pt-BR"] || sec.name.en || sec.id}
                    </label>
                  ))}
                </div>
              </div>

              <div>
                <Label className="text-xs font-bold uppercase tracking-[0.8px]">
                  Ano
                </Label>
                <Input
                  value={draft.year}
                  placeholder="2025"
                  onChange={(e) => updateDraft({ year: e.target.value })}
                  className="mt-1.5 rounded-xl border-2 border-ink bg-cream"
                />
              </div>

              <div>
                <Label className="text-xs font-bold uppercase tracking-[0.8px]">
                  Gradiente de Fundo
                </Label>
                <div className="mt-1.5 flex flex-wrap gap-2">
                  {GRADIENT_OPTIONS.map((g) => (
                    <button
                      key={g.value}
                      type="button"
                      onClick={() => updateDraft({ gradientClass: g.value })}
                      className={cn(
                        "flex items-center gap-2 rounded-xl border-2 px-2.5 py-1.5 text-xs font-bold",
                        draft.gradientClass === g.value
                          ? "border-ink ring-2 ring-blue"
                          : "border-ink/30",
                      )}
                    >
                      <span
                        className={cn(
                          "h-4 w-4 rounded-full border border-ink",
                          g.value,
                        )}
                      />
                      {g.value.replace("gradient-", "").toUpperCase()}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <Label className="text-xs font-bold uppercase tracking-[0.8px]">
                  Link do Behance (Opcional)
                </Label>
                <Input
                  value={draft.behanceUrl ?? ""}
                  placeholder="https://www.behance.net/gallery/..."
                  onChange={(e) => updateDraft({ behanceUrl: e.target.value })}
                  className="mt-1.5 rounded-xl border-2 border-ink bg-cream"
                />
              </div>

              <div className="flex items-center justify-between rounded-xl border border-ink/25 px-4 py-3">
                <div>
                  <p className="text-xs font-bold uppercase tracking-[0.8px]">
                    Galeria sem bordas
                  </p>
                  <p className="text-xs text-ink/65">
                    Remove a borda preta e cantos arredondados dos itens da
                    galeria por padrão
                  </p>
                </div>
                <Switch
                  checked={Boolean(draft.layoutOptions?.frameless)}
                  onCheckedChange={(checked) =>
                    updateDraft({
                      layoutOptions: {
                        ...draft.layoutOptions,
                        frameless: checked,
                      },
                    })
                  }
                />
              </div>
            </div>

            {/* Capa e Banner */}
            <div className="grid grid-cols-1 gap-6 rounded-2xl border-2 border-ink bg-cream p-6 md:grid-cols-2">
              <div>
                <Label className="text-xs font-bold uppercase tracking-[0.8px]">
                  Imagem de Capa (Card 5:4)
                </Label>
                <div
                  className={cn(
                    "relative mt-2 aspect-[5/4] overflow-hidden rounded-xl border-2 border-ink",
                    draft.gradientClass,
                  )}
                >
                  {draft.image && (
                    <img
                      src={draft.image}
                      alt="Prévia da capa"
                      className="h-full w-full object-cover"
                    />
                  )}
                </div>
                <div className="mt-2 flex gap-2">
                  <Input
                    value={draft.image}
                    placeholder="URL da imagem ou envie um arquivo"
                    onChange={(e) => updateDraft({ image: e.target.value })}
                    className="rounded-xl border-2 border-ink bg-cream text-xs"
                  />
                  <label className="inline-flex shrink-0 cursor-pointer items-center rounded-xl border-2 border-ink bg-blue px-3 text-xs font-bold uppercase text-cream hover:bg-blue/90">
                    <Upload className="mr-1.5 size-3.5" />
                    {uploadingCover ? "..." : "Enviar"}
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => {
                        void handleUploadImage("cover", e.target.files?.[0]);
                        e.target.value = "";
                      }}
                    />
                  </label>
                </div>
              </div>

              <div>
                <Label className="text-xs font-bold uppercase tracking-[0.8px]">
                  Imagem de Banner / Hero (Opcional — usa a capa se vazio)
                </Label>
                <div
                  className={cn(
                    "relative mt-2 aspect-[5/4] overflow-hidden rounded-xl border-2 border-ink",
                    draft.gradientClass,
                  )}
                >
                  {(draft.hero || draft.image) && (
                    <img
                      src={draft.hero || draft.image}
                      alt="Prévia do banner"
                      className="h-full w-full object-cover"
                    />
                  )}
                </div>
                <div className="mt-2 flex gap-2">
                  <Input
                    value={draft.hero ?? ""}
                    placeholder="URL de banner separado (opcional)"
                    onChange={(e) => updateDraft({ hero: e.target.value })}
                    className="rounded-xl border-2 border-ink bg-cream text-xs"
                  />
                  <label className="inline-flex shrink-0 cursor-pointer items-center rounded-xl border-2 border-ink bg-cream px-3 text-xs font-bold uppercase hover:bg-ink/5">
                    <Upload className="mr-1.5 size-3.5" />
                    {uploadingHero ? "..." : "Enviar"}
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => {
                        void handleUploadImage("hero", e.target.files?.[0]);
                        e.target.value = "";
                      }}
                    />
                  </label>
                </div>
              </div>
            </div>

            {/* Textos Bilíngues */}
            <div className="rounded-2xl border-2 border-ink bg-cream p-6">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-ink/15 pb-4">
                <div>
                  <h2 className="text-sm font-bold uppercase tracking-[0.8px]">
                    Textos Bilíngues
                  </h2>
                  <p className="text-xs text-ink/65">
                    Se um idioma ficar em branco, o site usa automaticamente o
                    outro idioma.
                  </p>
                </div>
                <div className="flex items-center gap-1.5">
                  {(["pt-BR", "en"] as const).map((lng) => (
                    <button
                      key={lng}
                      type="button"
                      onClick={() => setCopyLang(lng)}
                      className={cn(
                        "rounded-xl border-2 px-3 py-1.5 text-xs font-bold uppercase",
                        copyLang === lng
                          ? "border-ink bg-ink text-cream"
                          : "border-ink/30 bg-cream text-ink",
                      )}
                    >
                      {lng === "pt-BR" ? "Português (PT-BR)" : "Inglês (EN)"}
                    </button>
                  ))}
                </div>
              </div>

              <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-2">
                <div>
                  <Label className="text-xs font-bold uppercase">
                    Título ({copyLang})
                  </Label>
                  <Input
                    value={draft.title[copyLang]}
                    onChange={(e) =>
                      updateLocalizedField("title", e.target.value)
                    }
                    className="mt-1.5 rounded-xl border-2 border-ink bg-cream"
                  />
                </div>

                <div>
                  <Label className="text-xs font-bold uppercase">
                    Categoria ({copyLang})
                  </Label>
                  <Input
                    value={draft.category[copyLang]}
                    placeholder="Branding & Direção de Arte"
                    onChange={(e) =>
                      updateLocalizedField("category", e.target.value)
                    }
                    className="mt-1.5 rounded-xl border-2 border-ink bg-cream"
                  />
                </div>

                <div className="md:col-span-2">
                  <Label className="text-xs font-bold uppercase">
                    Papel / Contribuição ({copyLang})
                  </Label>
                  <Input
                    value={draft.role[copyLang]}
                    onChange={(e) =>
                      updateLocalizedField("role", e.target.value)
                    }
                    className="mt-1.5 rounded-xl border-2 border-ink bg-cream"
                  />
                </div>
              </div>

              {/* Parágrafos de Visão Geral */}
              <div className="mt-6">
                <div className="flex items-center justify-between">
                  <Label className="text-xs font-bold uppercase">
                    Parágrafos de Visão Geral ({copyLang})
                  </Label>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => addLocalizedListItem("overview")}
                    className="h-8 rounded-lg border-ink text-xs font-bold"
                  >
                    <Plus className="mr-1 size-3.5" />
                    Adicionar Parágrafo
                  </Button>
                </div>
                <div className="mt-2 space-y-2.5">
                  {draft.overview.map((p, idx) => (
                    <div key={idx} className="flex gap-2">
                      <Textarea
                        rows={3}
                        value={p[copyLang]}
                        onChange={(e) =>
                          updateLocalizedList("overview", idx, e.target.value)
                        }
                        className="rounded-xl border-2 border-ink bg-cream text-sm"
                      />
                      <Button
                        type="button"
                        variant="outline"
                        size="icon"
                        onClick={() => removeLocalizedListItem("overview", idx)}
                        className="h-9 w-9 shrink-0 rounded-xl border-ink text-destructive"
                        title="Remover parágrafo"
                      >
                        <Trash2 className="size-4" />
                      </Button>
                    </div>
                  ))}
                </div>
              </div>

              {/* Itens de Escopo */}
              <div className="mt-6">
                <div className="flex items-center justify-between">
                  <Label className="text-xs font-bold uppercase">
                    Itens de Escopo ({copyLang})
                  </Label>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => addLocalizedListItem("scope")}
                    className="h-8 rounded-lg border-ink text-xs font-bold"
                  >
                    <Plus className="mr-1 size-3.5" />
                    Adicionar Item
                  </Button>
                </div>
                <div className="mt-2 space-y-2">
                  {draft.scope.map((item, idx) => (
                    <div key={idx} className="flex gap-2">
                      <Input
                        value={item[copyLang]}
                        onChange={(e) =>
                          updateLocalizedList("scope", idx, e.target.value)
                        }
                        className="rounded-xl border-2 border-ink bg-cream text-sm"
                      />
                      <Button
                        type="button"
                        variant="outline"
                        size="icon"
                        onClick={() => removeLocalizedListItem("scope", idx)}
                        className="h-9 w-9 shrink-0 rounded-xl border-ink text-destructive"
                        title="Remover item"
                      >
                        <Trash2 className="size-4" />
                      </Button>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </TabsContent>

          {/* ABA 2: EDITOR LIVRE DE CANVAS */}
          <TabsContent value="canvas">
            <CanvasEditor
              slug={draft.slug || "draft"}
              canvas={draft.canvas}
              pageFrameless={draft.layoutOptions?.frameless}
              onChange={(nextCanvas) => updateDraft({ canvas: nextCanvas })}
              onTrackDeletedAsset={trackDeletedAsset}
            />
          </TabsContent>

          {/* ABA 3: PRÉ-VISUALIZAÇÃO AO VIVO */}
          <TabsContent value="preview" className="space-y-4">
            <div className="flex items-center justify-between rounded-2xl border-2 border-ink bg-cream p-3">
              <span className="text-xs font-bold uppercase tracking-[0.8px]">
                Pré-visualização ao vivo (inclui alterações não salvas)
              </span>
              <div className="flex items-center gap-1.5">
                <Button
                  type="button"
                  size="sm"
                  variant={
                    previewViewport === "desktop" ? "default" : "outline"
                  }
                  onClick={() => setPreviewViewport("desktop")}
                  className="rounded-xl border-2 border-ink text-xs font-bold"
                >
                  <Monitor className="mr-1.5 size-3.5" />
                  Desktop
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant={previewViewport === "mobile" ? "default" : "outline"}
                  onClick={() => setPreviewViewport("mobile")}
                  className="rounded-xl border-2 border-ink text-xs font-bold"
                >
                  <Smartphone className="mr-1.5 size-3.5" />
                  Celular (390px)
                </Button>
              </div>
            </div>

            <div
              className={cn(
                "mx-auto overflow-hidden rounded-2xl border-2 border-ink bg-cream shadow-[6px_6px_0_0_theme(colors.ink)]",
                previewViewport === "mobile" ? "max-w-[390px]" : "w-full",
              )}
            >
              <ProjectDetailView
                project={draft}
                allProjects={allProjects}
                previewMode
                forceViewport={previewViewport}
              />
            </div>
          </TabsContent>
        </Tabs>
      </main>
    </div>
  );
};

export default ProjectEditor;
