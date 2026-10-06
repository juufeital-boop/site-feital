import { Outlet, ScrollRestoration } from "react-router-dom";
import { Header } from "./Header";

const SiteLayout = () => (
  <>
    <ScrollRestoration />
    <Header />
    <Outlet />
  </>
);

export default SiteLayout;
