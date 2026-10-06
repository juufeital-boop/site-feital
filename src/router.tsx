import Index from "./pages/Index";
import NotFound from "./pages/NotFound";
import ProjectDetail from "./pages/ProjectDetail";
import SiteLayout from "./components/portfolio/SiteLayout";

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
