import { lazy, Suspense, type ReactNode } from "react";
import Index from "./pages/Index";
import NotFound from "./pages/NotFound";
import ProjectDetail from "./pages/ProjectDetail";
import SiteLayout from "./components/portfolio/SiteLayout";
import { ProtectedRoute } from "./components/admin/ProtectedRoute";

const AdminLogin = lazy(() => import("./pages/admin/AdminLogin"));
const AdminDashboard = lazy(() => import("./pages/admin/AdminDashboard"));
const ProjectEditor = lazy(() => import("./pages/admin/ProjectEditor"));

const AdminSuspense = ({ children }: { children: ReactNode }) => (
  <Suspense
    fallback={
      <div className="flex min-h-screen items-center justify-center bg-cream text-xs font-bold uppercase tracking-[1.2px] text-ink">
        Carregando painel...
      </div>
    }
  >
    {children}
  </Suspense>
);

export const routers = [
  {
    path: "/",
    element: <SiteLayout />,
    children: [
      {
        path: "/",
        name: "home",
        element: <Index />,
      },
      {
        path: "/work/:slug",
        name: "project-detail",
        element: <ProjectDetail />,
      },
    ],
  },
  {
    path: "/admin/login",
    name: "admin-login",
    element: (
      <AdminSuspense>
        <AdminLogin />
      </AdminSuspense>
    ),
  },
  {
    path: "/admin",
    name: "admin-dashboard",
    element: (
      <ProtectedRoute>
        <AdminSuspense>
          <AdminDashboard />
        </AdminSuspense>
      </ProtectedRoute>
    ),
  },
  {
    path: "/admin/projects/new",
    name: "admin-project-new",
    element: (
      <ProtectedRoute>
        <AdminSuspense>
          <ProjectEditor />
        </AdminSuspense>
      </ProtectedRoute>
    ),
  },
  {
    path: "/admin/projects/:slug",
    name: "admin-project-edit",
    element: (
      <ProtectedRoute>
        <AdminSuspense>
          <ProjectEditor />
        </AdminSuspense>
      </ProtectedRoute>
    ),
  },
  /* ADD ALL CUSTOM ROUTES ABOVE THE CATCH-ALL "*" ROUTE */
  {
    path: "*",
    name: "404",
    element: <NotFound />,
  },
];

declare global {
  interface Window {
    __routers__: typeof routers;
  }
}

window.__routers__ = routers;
