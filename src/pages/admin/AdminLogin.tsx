import { useEffect } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { ArrowLeft, LogIn, ShieldCheck } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { isFirebaseBackend, isFirebaseStorage } from "@/lib/firebase";
import { Button } from "@/components/ui/button";

const AdminLogin = () => {
  const { isAuthorized, loading, authError, signInWithGoogle } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const redirectTo =
    (location.state as { from?: string } | null)?.from || "/admin";

  useEffect(() => {
    if (!loading && isAuthorized) {
      navigate(redirectTo, { replace: true });
    }
  }, [loading, isAuthorized, navigate, redirectTo]);

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-cream px-4 text-ink">
      <div className="w-full max-w-md rounded-2xl border-2 border-ink bg-cream p-8 shadow-[6px_6px_0_0_theme(colors.ink)]">
        <div className="flex items-center justify-between">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-ink px-3 py-1 text-[10px] font-bold uppercase tracking-[1px]">
            <ShieldCheck className="size-3.5 text-blue" />
            Painel do Portfólio
          </span>
          <Link
            to="/"
            className="inline-flex items-center gap-1 text-[11px] font-bold uppercase tracking-[1px] hover:opacity-60"
          >
            <ArrowLeft className="size-3.5" />
            Voltar ao site
          </Link>
        </div>

        <h1 className="mt-6 font-display text-4xl font-extrabold uppercase leading-none tracking-[-0.02em]">
          Acesso Admin
        </h1>
        <p className="mt-3 text-sm text-ink/75">
          {isFirebaseBackend
            ? "Entre com sua conta Google autorizada para gerenciar projetos, imagens e layouts do canvas."
            : "Executando em Modo Local (sem precisar do Firebase Blaze ainda). As alterações ficam salvas no navegador até você conectar o Firebase."}
        </p>

        {!isFirebaseBackend && (
          <div className="mt-4 rounded-xl border border-ink/30 bg-blue/10 px-3.5 py-2.5 text-xs text-ink">
            <strong>Modo:</strong> Desenvolvimento Local (
            <code>localStorage</code> + <code>IndexedDB</code> em WebP)
          </div>
        )}

        {isFirebaseBackend && !isFirebaseStorage && (
          <div className="mt-4 rounded-xl border border-ink/30 bg-blue/10 px-3.5 py-2.5 text-xs text-ink">
            <strong>Modo:</strong> Firebase Spark Híbrido (Login Google +
            Firestore ativos, imagens salvas localmente no IndexedDB)
          </div>
        )}

        {authError && (
          <div className="mt-4 rounded-xl border-2 border-destructive bg-destructive/10 px-3.5 py-2.5 text-xs font-medium text-ink">
            {authError}
          </div>
        )}

        <Button
          type="button"
          onClick={() => void signInWithGoogle()}
          className="mt-6 h-12 w-full rounded-xl border-2 border-ink bg-blue text-xs font-bold uppercase tracking-[1px] text-cream hover:bg-blue/90"
        >
          <LogIn className="mr-2 size-4" />
          {isFirebaseBackend
            ? "Continuar com o Google"
            : "Entrar no Painel (Modo Local)"}
        </Button>
      </div>
    </div>
  );
};

export default AdminLogin;
