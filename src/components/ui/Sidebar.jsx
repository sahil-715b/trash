import { useState } from "react";
import { NavLink } from "react-router";
import { routeConfig } from "../../routes/routeConfig";
import { Menu, X, ChevronLeft, ChevronRight } from "lucide-react";


export default function Sidebar({ open, setOpen, collapsed, setCollapsed, theme = "light" }) {

  const themes = {
    light: {
      sidebar: "bg-foreground text-background",
      active: "bg-primary text-primary-foreground font-semibold",
      hover: "hover:bg-primary-foreground hover:text-primary",
    },
    dark: {
      sidebar: "bg-background-dark text-foreground-dark",
      active: "bg-primary-dark text-primary-foreground-dark font-semibold",
      hover: "hover:bg-primary-foreground-dark hover:text-primary",
    },
  };

  

  const styles = themes[theme] || themes.light;

  const sidebarRoutes = routeConfig
    .flatMap((route) => route.children || [])
    .filter((child) => child?.meta?.showInSidebar)
    .sort((a, b) => (a.meta.order || 0) - (b.meta.order || 0));

  return (
    <>
      {/* Overlay for mobile */}
      {open && (
        <div
          className="fixed inset-0 bg-black/50 z-40 lg:hidden"
          onClick={() => setOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`lg:sticky fixed max-h-screen top-0 left-0 h-full ${
          collapsed ? "w-20" : "w-64"
        } ${styles.sidebar} p-4 z-50 transform transition-all duration-300
        ${open ? "translate-x-0" : "-translate-x-full"} 
        lg:translate-x-0`}
      >
        {/* Header */}
        <div className="flex items-center justify-between mb-6">
          {!collapsed && (
            <h1 className="text-2xl font-bold hidden lg:block">Dashboard</h1>
          )}

          {/* Collapse toggle (desktop) */}
          <button
            onClick={() => setCollapsed(!collapsed)}
            className="hidden lg:flex size-10 items-center justify-center"
          >
            {collapsed ? <ChevronRight size={20} /> : <ChevronLeft size={20} />}
          </button>

          {/* Close button (mobile) */}
          <button className="lg:hidden" onClick={() => setOpen(false)}>
            <X size={28} />
          </button>
        </div>

        {/* Nav */}
        <nav className="flex flex-col gap-2">
          {sidebarRoutes.map((child, i) => (
            <NavLink
              key={i}
              to={child?.path || child?.meta?.path || "/"
              }
              end={child.index}
              onClick={() => setOpen(false)}
              className={({ isActive }) =>
                `flex items-center gap-3 px-3 py-2 rounded-lg transition-all duration-200
                ${isActive ? styles.active : styles.hover}`
              }
            >
              {child?.meta?.icon && <child.meta.icon size={20} />}
              {!collapsed && <span>{child?.meta?.title || `Option ${i}`}</span>}
            </NavLink>
          ))}
        </nav>

       
      </aside>
    </>
  );
}
