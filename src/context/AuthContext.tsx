import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import {
  onAuthStateChanged,
  signInWithPopup,
  signOut as firebaseSignOut,
  type User,
} from "firebase/auth";
import {
  auth,
  googleProvider,
  isEmailAllowlisted,
  isFirebaseBackend,
} from "@/lib/firebase";

const LOCAL_AUTH_KEY = "site-feital:local-admin-auth";

export type AdminUser = {
  uid: string;
  email: string;
  displayName: string;
  photoURL?: string | null;
  isLocalDev?: boolean;
};

type AuthContextValue = {
  user: AdminUser | null;
  isAuthorized: boolean;
  loading: boolean;
  authError: string | null;
  signInWithGoogle: () => Promise<void>;
  signOut: () => Promise<void>;
};

const AuthContext = createContext<AuthContextValue | null>(null);

function mapFirebaseUser(u: User): AdminUser {
  return {
    uid: u.uid,
    email: u.email ?? "",
    displayName: u.displayName ?? u.email ?? "Admin",
    photoURL: u.photoURL,
  };
}

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const [user, setUser] = useState<AdminUser | null>(null);
  const [loading, setLoading] = useState(true);
  const [authError, setAuthError] = useState<string | null>(null);

  useEffect(() => {
    if (isFirebaseBackend && auth) {
      const unsubscribe = onAuthStateChanged(auth, (fbUser) => {
        if (fbUser) {
          const mapped = mapFirebaseUser(fbUser);
          setUser(mapped);
          if (!isEmailAllowlisted(mapped.email)) {
            setAuthError(
              `A conta ${mapped.email} não está autorizada como administradora.`,
            );
          } else {
            setAuthError(null);
          }
        } else {
          setUser(null);
        }
        setLoading(false);
      });
      return unsubscribe;
    }

    // Local dev mode session
    try {
      const saved = sessionStorage.getItem(LOCAL_AUTH_KEY);
      if (saved) {
        setUser(JSON.parse(saved) as AdminUser);
      }
    } catch {
      // ignore
    }
    setLoading(false);
  }, []);

  const signInWithGoogle = async () => {
    setAuthError(null);
    if (isFirebaseBackend && auth && googleProvider) {
      try {
        const result = await signInWithPopup(auth, googleProvider);
        const mapped = mapFirebaseUser(result.user);
        if (!isEmailAllowlisted(mapped.email)) {
          setAuthError(
            `A conta ${mapped.email} não tem permissão de acesso ao painel.`,
          );
          await firebaseSignOut(auth);
          setUser(null);
        }
      } catch (err) {
        const message =
          err instanceof Error ? err.message : "Falha ao entrar com o Google.";
        setAuthError(message);
      }
      return;
    }

    // Local dev mock login
    const localUser: AdminUser = {
      uid: "local-dev-admin",
      email: "admin-local@dev.local",
      displayName: "Admin Local",
      isLocalDev: true,
    };
    sessionStorage.setItem(LOCAL_AUTH_KEY, JSON.stringify(localUser));
    setUser(localUser);
  };

  const signOut = async () => {
    setAuthError(null);
    if (isFirebaseBackend && auth) {
      await firebaseSignOut(auth);
    } else {
      sessionStorage.removeItem(LOCAL_AUTH_KEY);
    }
    setUser(null);
  };

  const isAuthorized = Boolean(
    user && (user.isLocalDev || isEmailAllowlisted(user.email)),
  );

  return (
    <AuthContext.Provider
      value={{
        user,
        isAuthorized,
        loading,
        authError,
        signInWithGoogle,
        signOut,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth must be used inside AuthProvider");
  }
  return ctx;
}
