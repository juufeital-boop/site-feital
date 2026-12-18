import { useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  ArrowDown,
  ArrowUp,
  Database,
  ExternalLink,
  FolderPlus,
  LogOut,
  Pencil,
  Plus,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { useAuth } from "@/context/AuthContext";
import {
  useAllProjects,
  useDeleteProject,
  useReorderSection,
  useSaveProject,
  useSeedProjects,
} from "@/hooks/useProjects";
import {
  useDeleteSection,
  useSaveSection,
  useSections,
} from "@/hooks/useSections";
import { isFirebaseBackend, isFirebaseStorage } from "@/lib/firebase";
import {
  sortProjectsForSection,
  type ProjectDoc,
  type SectionDoc,
} from "@/types/project";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";

function slugifyId(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

const AdminDashboard = () => {
  const { user, signOut } = useAuth();
  const navigate = useNavigate();
  const { data: projects = [], isLoading } = useAllProjects();
  const { data: sections = [] } = useSections();
  const saveProjectMutation = useSaveProject();
  const deleteProjectMutation = useDeleteProject();
  const reorderMutation = useReorderSection();
  const seedMutation = useSeedProjects();
  const saveSectionMutation = useSaveSection();
  const deleteSectionMutation = useDeleteSection();

  const [tab, setTab] = useState<string>("all");
  const [deleteTarget, setDeleteTarget] = useState<ProjectDoc | null>(null);
  const [deleteSectionTarget, setDeleteSectionTarget] =
    useState<SectionDoc | null>(null);

  // Estado do modal de Nova Seção
  const [newSectionOpen, setNewSectionOpen] = useState(false);
  const [secNamePt, setSecNamePt] = useState("");
  const [secNameEn, setSecNameEn] = useState("");
  const [secTitleSansPt, setSecTitleSansPt] = useState("");
  const [secTitleSerifPt, setSecTitleSerifPt] = useState("");
  const [secTitleSansEn, setSecTitleSansEn] = useState("");
  const [secTitleSerifEn, setSecTitleSerifEn] = useState("");
  const [secBgColor, setSecBgColor] = useState("#f0a9d8");

  const activeSection = useMemo(
    () => sections.find((s) => s.id === tab) ?? null,
    [sections, tab],
  );

  const visibleProjects = useMemo(() => {
    if (tab === "all") {
      return [...projects].sort((a, b) => {
        const orderA = Object.values(a.sectionOrder)[0] ?? 999;
        const orderB = Object.values(b.sectionOrder)[0] ?? 999;
        if (orderA !== orderB) return orderA - orderB;
        return a.slug.localeCompare(b.slug);
      });
    }
    return sortProjectsForSection(projects, tab);
  }, [projects, tab]);

  const handleTogglePublished = async (project: ProjectDoc, next: boolean) => {
    try {
      await saveProjectMutation.mutateAsync({
        project: { ...project, published: next },
      });
      toast.success(next ? "Projeto publicado" : "Projeto salvo como rascunho");
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Falha ao atualizar status",
      );
    }
  };

  const handleMove = async (index: number, direction: -1 | 1) => {
    if (tab === "all") return;
    const nextIndex = index + direction;
    if (nextIndex < 0 || nextIndex >= visibleProjects.length) return;
    const reordered = [...visibleProjects];
    const [moved] = reordered.splice(index, 1);
    reordered.splice(nextIndex, 0, moved);
    try {
      await reorderMutation.mutateAsync({
        section: tab,
        orderedSlugs: reordered.map((p) => p.slug),
      });
      toast.success("Ordem atualizada");
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Falha ao reordenar projetos",
      );
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    try {
      await deleteProjectMutation.mutateAsync(deleteTarget);
      toast.success(
        `Projeto "${deleteTarget.title["pt-BR"] || deleteTarget.slug}" excluído`,
      );
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Falha ao excluir projeto",
      );
    } finally {
      setDeleteTarget(null);
    }
  };

  const handleSeed = async () => {
    try {
      const count = await seedMutation.mutateAsync();
      toast.success(
        `${count} projetos importados com layouts padrão de canvas`,
      );
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Falha ao importar projetos",
      );
    }
  };

  const resetNewSectionForm = () => {
    setSecNamePt("");
    setSecNameEn("");
    setSecTitleSansPt("");
    setSecTitleSerifPt("");
    setSecTitleSansEn("");
    setSecTitleSerifEn("");
    setSecBgColor("#f0a9d8");
  };

  const handleCreateSection = async () => {
    const baseName = secNamePt.trim() || secNameEn.trim();
    const id = slugifyId(baseName);
    if (!id) {
      toast.error("Digite o nome da seção primeiro");
      return;
    }
    if (sections.some((s) => s.id === id)) {
      toast.error(`Já existe uma seção com o identificador "${id}"`);
      return;
    }

    const ptLabel = secNamePt.trim() || secNameEn.trim();
    const enLabel = secNameEn.trim() || secNamePt.trim();

    const newSection: SectionDoc = {
      id,
      anchorId: id,
      order: sections.length,
      theme: "cream",
      backgroundColor: secBgColor,
      name: { "pt-BR": ptLabel, en: enLabel },
      kicker: { "pt-BR": ptLabel, en: enLabel },
      titleSans: {
        "pt-BR": secTitleSansPt.trim() || ptLabel.toUpperCase(),
        en: secTitleSansEn.trim() || enLabel.toUpperCase(),
      },
      titleSerif: {
        "pt-BR": secTitleSerifPt.trim(),
        en: secTitleSerifEn.trim(),
      },
      isDefault: false,
    };

    try {
      await saveSectionMutation.mutateAsync(newSection);
      toast.success(`Seção "${ptLabel}" criada!`);
      setNewSectionOpen(false);
      resetNewSectionForm();
      setTab(newSection.id);
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Falha ao criar seção",
      );
    }
  };

  const handleConfirmDeleteSection = async () => {
    if (!deleteSectionTarget) return;
    try {
      await deleteSectionMutation.mutateAsync(deleteSectionTarget.id);
      toast.success(
        `Seção "${deleteSectionTarget.name["pt-BR"] || deleteSectionTarget.id}" excluída`,
      );
      if (tab === deleteSectionTarget.id) setTab("all");
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Falha ao excluir seção",
      );
    } finally {
      setDeleteSectionTarget(null);
    }
  };

  const modeLabel = !isFirebaseBackend
    ? "Modo Local"
    : isFirebaseStorage
      ? "Firebase Blaze (Online)"
      : "Firebase Spark (Imagens Locais)";

  return (
    <div className="min-h-screen bg-cream text-ink">
      <header className="sticky top-0 z-30 border-b-2 border-ink bg-cream px-4 py-4 md:px-10">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <Link
              to="/"
              className="font-display text-xl font-extrabold uppercase tracking-[-0.02em]"
            >
              Julia Feital · Painel
            </Link>
            <Badge
              variant="outline"
              className="rounded-full border-ink bg-blue/10 text-[10px] font-bold uppercase tracking-[0.8px] text-ink"
            >
              {modeLabel}
            </Badge>
          </div>

          <div className="flex items-center gap-3">
            <span className="hidden text-xs font-medium text-ink/70 sm:inline">
              {user?.email}
            </span>
            <Button
              variant="outline"
              size="sm"
              asChild
              className="rounded-xl border-2 border-ink bg-cream text-xs font-bold uppercase tracking-[0.8px]"
            >
              <Link to="/" target="_blank" rel="noreferrer">
                <ExternalLink className="mr-1.5 size-3.5" />
                Ver Site
              </Link>
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => void signOut()}
              className="rounded-xl border-2 border-ink bg-cream text-xs font-bold uppercase tracking-[0.8px]"
            >
              <LogOut className="mr-1.5 size-3.5" />
              Sair
            </Button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-8 md:px-10">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="font-display text-4xl font-extrabold uppercase leading-none tracking-[-0.02em] md:text-5xl">
              Projetos
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {projects.length === 0 && (
              <Button
                variant="outline"
                onClick={() => void handleSeed()}
                disabled={seedMutation.isPending}
                className="rounded-xl border-2 border-ink bg-cream text-xs font-bold uppercase tracking-[0.8px]"
              >
                <Database className="mr-2 size-4" />
                Importar 12 Projetos Existentes
              </Button>
            )}
            <Button
              variant="outline"
              onClick={() => setNewSectionOpen(true)}
              className="rounded-xl border-2 border-ink bg-cream text-xs font-bold uppercase tracking-[0.8px] hover:bg-ink/5"
            >
              <FolderPlus className="mr-2 size-4" />
              Nova Seção
            </Button>
            <Button
              onClick={() => navigate("/admin/projects/new")}
              className="rounded-xl border-2 border-ink bg-blue text-xs font-bold uppercase tracking-[0.8px] text-cream hover:bg-blue/90"
            >
              <Plus className="mr-2 size-4" />
              Novo Projeto
            </Button>
          </div>
        </div>

        {/* Abas dinâmicas de seções */}
        <div className="mt-8 flex flex-wrap items-center justify-between gap-4 border-b border-ink/20 pb-4">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setTab("all")}
              className={cn(
                "rounded-xl border-2 px-4 py-2 text-xs font-bold uppercase tracking-[0.8px] transition-colors",
                tab === "all"
                  ? "border-ink bg-ink text-cream"
                  : "border-ink/30 bg-cream text-ink hover:border-ink",
              )}
            >
              Todos ({projects.length})
            </button>

            {sections.map((sec) => {
              const count = projects.filter((p) =>
                p.sections.includes(sec.id),
              ).length;
              return (
                <button
                  key={sec.id}
                  type="button"
                  onClick={() => setTab(sec.id)}
                  className={cn(
                    "rounded-xl border-2 px-4 py-2 text-xs font-bold uppercase tracking-[0.8px] transition-colors",
                    tab === sec.id
                      ? "border-ink bg-ink text-cream"
                      : "border-ink/30 bg-cream text-ink hover:border-ink",
                  )}
                >
                  {sec.name["pt-BR"] || sec.name.en || sec.id} ({count})
                </button>
              );
            })}
          </div>

          {activeSection && (
            <div className="flex items-center gap-3">
              <p className="text-xs font-medium text-ink/65">
                Use as setas para reordenar em{" "}
                <strong className="uppercase">
                  {activeSection.name["pt-BR"] || activeSection.id}
                </strong>
                .
              </p>
              {!activeSection.isDefault && (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setDeleteSectionTarget(activeSection)}
                  className="h-8 rounded-lg border-ink text-[11px] font-bold text-destructive hover:bg-destructive hover:text-cream"
                >
                  <Trash2 className="mr-1 size-3.5" />
                  Excluir Seção
                </Button>
              )}
            </div>
          )}
        </div>

        {/* Lista de projetos */}
        {isLoading ? (
          <div className="mt-6 space-y-3">
            {Array.from({ length: 4 }).map((_, i) => (
              <div
                key={i}
                className="h-24 animate-pulse rounded-2xl border-2 border-ink/20 bg-ink/5"
              />
            ))}
          </div>
        ) : visibleProjects.length === 0 ? (
          <div className="mt-10 rounded-2xl border-2 border-dashed border-ink/40 p-12 text-center">
            <p className="text-sm font-medium text-ink/70">
              Nenhum projeto atribuído a esta seção ainda.
            </p>
            <Button
              onClick={() => navigate("/admin/projects/new")}
              className="mt-4 rounded-xl border-2 border-ink bg-blue text-xs font-bold uppercase tracking-[0.8px] text-cream"
            >
              <Plus className="mr-2 size-4" />
              Criar Projeto
            </Button>
          </div>
        ) : (
          <div className="mt-6 space-y-3">
            {visibleProjects.map((project, index) => (
              <div
                key={project.slug}
                className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border-2 border-ink bg-cream p-3.5 transition-shadow hover:shadow-[4px_4px_0_0_theme(colors.ink)] md:flex-nowrap"
              >
                <div className="flex min-w-0 items-center gap-4">
                  <div
                    className={`relative h-16 w-20 shrink-0 overflow-hidden rounded-xl border-2 border-ink ${project.gradientClass}`}
                  >
                    {project.image && (
                      <img
                        src={project.image}
                        alt={project.title["pt-BR"] || project.title.en}
                        className="h-full w-full object-cover"
                      />
                    )}
                  </div>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="truncate text-base font-bold">
                        {project.title["pt-BR"] ||
                          project.title.en ||
                          project.slug}
                      </h2>
                      <span className="text-xs font-bold text-ink/50">
                        {project.year}
                      </span>
                      {project.sections.map((secId) => {
                        const secObj = sections.find((s) => s.id === secId);
                        return (
                          <Badge
                            key={secId}
                            variant="outline"
                            className="rounded-full border-ink/40 px-2 py-0 text-[10px] font-bold uppercase"
                          >
                            {secObj?.name["pt-BR"] || secObj?.name.en || secId}
                          </Badge>
                        );
                      })}
                    </div>
                    <p className="mt-0.5 truncate text-xs text-ink/65">
                      /work/{project.slug} · {project.canvas.items.length}{" "}
                      {project.canvas.items.length === 1
                        ? "item no canvas"
                        : "itens no canvas"}
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-3">
                  <label className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.6px]">
                    <Switch
                      checked={project.published}
                      onCheckedChange={(checked) =>
                        void handleTogglePublished(project, checked)
                      }
                    />
                    <span
                      className={
                        project.published ? "text-ink" : "text-ink/50"
                      }
                    >
                      {project.published ? "Publicado" : "Rascunho"}
                    </span>
                  </label>

                  {tab !== "all" && (
                    <div className="flex items-center gap-1">
                      <Button
                        type="button"
                        variant="outline"
                        size="icon"
                        disabled={index === 0 || reorderMutation.isPending}
                        onClick={() => void handleMove(index, -1)}
                        className="h-8 w-8 rounded-lg border-ink"
                        title="Mover para cima"
                      >
                        <ArrowUp className="size-3.5" />
                      </Button>
                      <Button
                        type="button"
                        variant="outline"
                        size="icon"
                        disabled={
                          index === visibleProjects.length - 1 ||
                          reorderMutation.isPending
                        }
                        onClick={() => void handleMove(index, 1)}
                        className="h-8 w-8 rounded-lg border-ink"
                        title="Mover para baixo"
                      >
                        <ArrowDown className="size-3.5" />
                      </Button>
                    </div>
                  )}

                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    asChild
                    className="rounded-xl border-2 border-ink bg-cream text-xs font-bold uppercase tracking-[0.6px]"
                  >
                    <Link to={`/admin/projects/${project.slug}`}>
                      <Pencil className="mr-1.5 size-3.5" />
                      Editar
                    </Link>
                  </Button>

                  <Button
                    type="button"
                    variant="outline"
                    size="icon"
                    onClick={() => setDeleteTarget(project)}
                    className="h-9 w-9 rounded-xl border-2 border-ink text-destructive hover:bg-destructive hover:text-cream"
                    title="Excluir projeto"
                  >
                    <Trash2 className="size-4" />
                  </Button>
                </div>
              </div>
            ))}
          </div>
        )}
      </main>

      {/* Modal de Nova Seção */}
      <Dialog open={newSectionOpen} onOpenChange={setNewSectionOpen}>
        <DialogContent className="border-2 border-ink bg-cream text-ink sm:max-w-lg">
          <DialogHeader>
            <DialogTitle className="font-display text-2xl font-extrabold uppercase">
              Nova Seção do Portfólio
            </DialogTitle>
            <DialogDescription>
              Crie uma nova seção para a página inicial (ex.: Movimento,
              Branding, 3D). Assim que tiver projetos publicados atribuídos a
              ela, ela aparecerá automaticamente no site e no menu.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-2">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label className="text-[11px] font-bold uppercase">
                  Nome (PT-BR)
                </Label>
                <Input
                  value={secNamePt}
                  placeholder="Ex: Movimento"
                  onChange={(e) => setSecNamePt(e.target.value)}
                  className="mt-1 rounded-xl border-2 border-ink bg-cream"
                />
              </div>
              <div>
                <Label className="text-[11px] font-bold uppercase">
                  Nome (EN)
                </Label>
                <Input
                  value={secNameEn}
                  placeholder="Ex: Motion"
                  onChange={(e) => setSecNameEn(e.target.value)}
                  className="mt-1 rounded-xl border-2 border-ink bg-cream"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label className="text-[11px] font-bold uppercase">
                  Título Sans (PT-BR)
                </Label>
                <Input
                  value={secTitleSansPt}
                  placeholder="PROJETOS DE"
                  onChange={(e) => setSecTitleSansPt(e.target.value)}
                  className="mt-1 rounded-xl border-2 border-ink bg-cream"
                />
              </div>
              <div>
                <Label className="text-[11px] font-bold uppercase">
                  Título Serif (PT-BR)
                </Label>
                <Input
                  value={secTitleSerifPt}
                  placeholder="Movimento"
                  onChange={(e) => setSecTitleSerifPt(e.target.value)}
                  className="mt-1 rounded-xl border-2 border-ink bg-cream"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label className="text-[11px] font-bold uppercase">
                  Título Sans (EN)
                </Label>
                <Input
                  value={secTitleSansEn}
                  placeholder="SELECTED"
                  onChange={(e) => setSecTitleSansEn(e.target.value)}
                  className="mt-1 rounded-xl border-2 border-ink bg-cream"
                />
              </div>
              <div>
                <Label className="text-[11px] font-bold uppercase">
                  Título Serif (EN)
                </Label>
                <Input
                  value={secTitleSerifEn}
                  placeholder="Motion"
                  onChange={(e) => setSecTitleSerifEn(e.target.value)}
                  className="mt-1 rounded-xl border-2 border-ink bg-cream"
                />
              </div>
            </div>

            <div>
              <Label className="text-[11px] font-bold uppercase">
                Cor de Fundo
              </Label>

              <div className="mt-1.5 flex items-center gap-3">
                <input
                  type="color"
                  value={
                    /^#[0-9a-fA-F]{6}$/.test(secBgColor)
                      ? secBgColor
                      : "#f0a9d8"
                  }
                  onChange={(e) => setSecBgColor(e.target.value)}
                  aria-label="Escolher cor de fundo"
                  className="h-10 w-10 shrink-0 cursor-pointer appearance-none overflow-hidden rounded-xl border-2 border-ink bg-transparent p-0 [&::-moz-color-swatch]:border-0 [&::-webkit-color-swatch-wrapper]:p-0 [&::-webkit-color-swatch]:border-0"
                />

                <Input
                  value={secBgColor}
                  onChange={(e) => setSecBgColor(e.target.value)}
                  placeholder="#f0a9d8"
                  className="h-10 w-32 rounded-xl border-2 border-ink bg-cream font-mono text-xs uppercase"
                />
              </div>
            </div>
          </div>

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => setNewSectionOpen(false)}
              className="rounded-xl border-2 border-ink"
            >
              Cancelar
            </Button>
            <Button
              type="button"
              onClick={() => void handleCreateSection()}
              disabled={saveSectionMutation.isPending}
              className="rounded-xl border-2 border-ink bg-blue text-cream hover:bg-blue/90"
            >
              {saveSectionMutation.isPending ? "Criando..." : "Criar Seção"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Confirmação de exclusão de projeto */}
      <AlertDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => {
          if (!open) setDeleteTarget(null);
        }}
      >
        <AlertDialogContent className="border-2 border-ink bg-cream text-ink">
          <AlertDialogHeader>
            <AlertDialogTitle>Excluir projeto?</AlertDialogTitle>
            <AlertDialogDescription>
              Isso excluirá permanentemente{" "}
              <strong>
                {deleteTarget?.title["pt-BR"] || deleteTarget?.slug}
              </strong>{" "}
              e removerá as imagens enviadas associadas a ele do armazenamento.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="rounded-xl border-2 border-ink">
              Cancelar
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={() => void handleConfirmDelete()}
              className="rounded-xl border-2 border-ink bg-destructive text-cream hover:bg-destructive/90"
            >
              Excluir
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Confirmação de exclusão de seção customizada */}
      <AlertDialog
        open={Boolean(deleteSectionTarget)}
        onOpenChange={(open) => {
          if (!open) setDeleteSectionTarget(null);
        }}
      >
        <AlertDialogContent className="border-2 border-ink bg-cream text-ink">
          <AlertDialogHeader>
            <AlertDialogTitle>Excluir seção?</AlertDialogTitle>
            <AlertDialogDescription>
              Isso remove a seção{" "}
              <strong>
                {deleteSectionTarget?.name["pt-BR"] || deleteSectionTarget?.id}
              </strong>{" "}
              da página inicial e do painel. Os projetos em si não são
              excluídos.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="rounded-xl border-2 border-ink">
              Cancelar
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={() => void handleConfirmDeleteSection()}
              className="rounded-xl border-2 border-ink bg-destructive text-cream hover:bg-destructive/90"
            >
              Excluir Seção
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
};

export default AdminDashboard;
