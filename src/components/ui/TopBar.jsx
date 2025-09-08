
import React, { useEffect, useMemo, useState } from "react";
import { useLocation, useNavigate, Link, NavLink } from "react-router";
import { Menu, Search, ChevronLeft, ChevronRight, User, Settings, LogOut, ChevronDown, LucideChevronsRight, LucideChevronsLeft, HomeIcon } from "lucide-react";
import { routeConfig } from "../../routes/routeConfig"
import { useUserAuth } from "../../hooks/useUserContext";
import { AllStates } from "../../hooks/allState";


import {AppConfig} from "../../utils/config"


export default function Topbar({ onMenuClick, collapsed, onToggleCollapse, user, logout }) {
  // const {allState} = AllStates()
  const location = useLocation();
  const navigate = useNavigate();
  const {user:userId} = useUserAuth();


  const pathTitleMap = useMemo(() => {
    const map = {};

    function norm(p) {
      if (!p) return "/";
      if (p === "/") return "/";
      return p.startsWith("/") ? p : `/${p}`;
    }

    function joinPaths(parent, child) {
      if (!parent || parent === "/") return `/${child}`.replace(/\/+/g, "/");
      return `${parent}/${child}`.replace(/\/+/g, "/");
    }

    function walk(routes, parent = "") {
      routes.forEach((r) => {
        const parentAbs = parent || (r.path ? (r.path === "/" ? "" : r.path) : "");
       
        if (r.meta && r.meta.title) {
          const abs = norm(parentAbs || r.path || "/");
          map[abs] = r.meta.title;
        }

        if (r.children) {
          r.children.forEach((c) => {
            let abs;
            if (c.index) {
              
              abs = norm(parentAbs || r.path || "/");
            } else {
              const childPath = c.path || "";
              abs = joinPaths(parentAbs || r.path || "", childPath);
            }
            if (c.meta && c.meta.title) map[abs] = c.meta.title;
           
            if (c.children) walk([c], parentAbs || r.path || "");
          });
        }
      });
    }

    walk(routeConfig, "");
    return map;
  }, []);

  const breadcrumbs = useMemo(() => {
    const pathname = location.pathname || "/";
    if (pathname === "/") {
      return [{ path: "/", label: pathTitleMap["/"] || "Home" }];
    }
    const parts = pathname.split("/").filter(Boolean);
    const crumbs = [];
    let acc = "";
    parts.forEach((seg) => {
      acc += `/${seg}`;
      const label = pathTitleMap[acc] || seg.replace(/-/g, " ");
      crumbs.push({ path: acc, label });
    });
    
    return [{ path: "/", label: pathTitleMap["/"] || "Home" }, ...crumbs];
  }, [location.pathname, pathTitleMap]);

  // Search suggestions (flat list of route titles + paths)
  const suggestions = useMemo(() => {
    const items = [];
    function walk(routes, parent = "") {
      routes.forEach((r) => {
        const base = parent || (r.path ? (r.path === "/" ? "" : r.path) : "");
        if (r.children) {
          r.children.forEach((c) => {
            let abs;
            if (c.index) abs = base || "/";
            else abs = `${base}/${(c.path || "")}`.replace(/\/+/g, "/");
            if (c.meta && c.meta.title) items.push({ title: c.meta.title, path: abs === "" ? "/" : abs });
          });
        } else if (r.meta && r.meta.title) {
          const abs = base || r.path || "/";
          items.push({ title: r.meta.title, path: abs });
        }
      });
    }
    walk(routeConfig, "");
    // dedupe & sort
    const unique = [];
    const seen = new Set();
    items.forEach((it) => {
      const key = `${it.title}::${it.path}`;
      if (!seen.has(key)) {
        seen.add(key);
        unique.push(it);
      }
    });
    return unique;
  }, []);

  // Search state
  const [query, setQuery] = useState("");
  const [filtered, setFiltered] = useState([]);
  const [showSuggestions, setShowSuggestions] = useState(false);

  useEffect(() => {
    if (!query) {
      setFiltered([]);
      return;
    }
    const q = query.toLowerCase();
    setFiltered(
      suggestions
        .filter((s) => s.title.toLowerCase().includes(q) || s.path.toLowerCase().includes(q))
        .slice(0, 8)
    );
  }, [query, suggestions]);

  // profile dropdown
  const [profileOpen, setProfileOpen] = useState(false);

  return (
    <header className="w-full rounded-t-md bg-white">
      <div className="max-w-full px-4">
        <div className="flex items-center gap-4 h-14">
          
          <div className="flex items-center gap-2">
            {/* mobile: open sidebar */}
            <button
              aria-label="Open sidebar"
              onClick={onMenuClick}
              className="p-2 rounded-md hover:bg-gray-100 lg:hidden"
            >
              <Menu size={18} />
            </button>

            {/* desktop: collapse */}
            <button
              aria-label="Toggle collapse"
              onClick={onToggleCollapse}
              className="hidden lg:flex items-center gap-1 px-2 py-1 rounded-md hover:bg-gray-100"
            >
              {collapsed ? <LucideChevronsRight size={16} /> : <LucideChevronsLeft size={16} />}
            </button>
          </div>

          {/* MIDDLE: breadcrumbs */}
          <nav aria-label="Breadcrumb" className="flex-1">
            <ol className="flex items-center gap-3 text-sm text-gray-600">
              {breadcrumbs.map((b, idx) => (
                <li key={b.path} className="flex items-center gap-3">
                  <Link to={b.path} className="hover:underline">
                    <span className="text-sm text-gray-700">{b.label}</span>
                  </Link>
                  {idx < breadcrumbs.length - 1 && <span className="text-gray-400">/</span>}
                </li>
              ))}
            </ol>
          </nav>

          {/* RIGHT: search + user */}
          <div className="flex items-center gap-3">
          
            <div className="relative">
              <div className="flex items-center border rounded-md px-2 py-1 gap-2 w-64 bg-white">
                <Search size={16} className="text-gray-500" />
                <input
                  value={query}
                  onChange={(e) => {
                    setQuery(e.target.value);
                    setShowSuggestions(true);
                  }}
                  onFocus={() => setShowSuggestions(true)}
                  onBlur={() => {
                    setTimeout(() => setShowSuggestions(false), 150);
                  }}
                  placeholder="Search (commands, pages, help...)"
                  className="w-full outline-none text-sm"
                />
              </div>

              {/* Suggestions dropdown */}
              {showSuggestions && (filtered.length > 0 || query) && (
                <div className="absolute right-0 mt-2 w-80 bg-white rounded-md shadow-lg z-50">
                  {filtered.length === 0 ? (
                    <div className="p-3 text-sm text-gray-500">No results for "{query}"</div>
                  ) : (
                    filtered.map((s) => (
                      <div
                        key={s.path}
                        onMouseDown={() => {
                          navigate(s.path);
                          setQuery("");
                          setShowSuggestions(false);
                        }}
                        className="px-3 py-2 hover:bg-gray-50 cursor-pointer"
                      >
                        <div className="text-sm font-medium text-gray-800">{s.title}</div>
                        <div className="text-xs text-gray-500">{s.path}</div>
                      </div>
                    ))
                  )}
                </div>
              )}
            </div>

            {/* User profile */}

            {
            userId &&
              <div className="relative">
              <button
                onClick={() => setProfileOpen((v) => !v)}
                className="flex items-center gap-2 px-3 py-1 rounded-md hover:bg-gray-100"
                aria-haspopup="true"
                aria-expanded={profileOpen}
              >
                <div className="h-8 w-8 rounded-full bg-gray-300 flex items-center justify-center text-gray-700">
                    <User size={16} />
                </div>
                <div className="hidden md:flex flex-col items-start text-left">
                  <span className="text-sm font-medium text-gray-700">{user?.first_name || "Unknown"}</span>
                  <span className="text-xs text-gray-500">{userId || "user@example.com"}</span>
                </div>
                <ChevronDown size={14} className="text-gray-500" />
              </button>

              {profileOpen && (
                <div
                  onMouseLeave={() => setProfileOpen(false)}
                  className="absolute right-0 mt-2 w-48 bg-white border rounded-md shadow-lg z-50"
                >
                  {/* <Link
                    to="/profile"
                    className="block px-3 py-2 hover:bg-gray-50 text-sm text-gray-700"
                    onClick={() => setProfileOpen(false)}
                  >
                    <div className="flex items-center gap-2">
                      <User size={14} />
                      <span>Profile</span>
                    </div>
                  </Link> */}

                  <button
                    onClick={async() => {
                      setProfileOpen(false);
                      await logout();
                      navigate("/auth")
                    }}
                    className="w-full text-left px-3 py-2 hover:bg-gray-50 text-sm text-gray-700 flex items-center gap-2"
                  >
                    <LogOut size={14} />
                    <span>Logout</span>
                  </button>
                </div>
              )}
            </div>
            
            }
            

            <a href="https://gdn-dev.extensionerp.com/app/" target="_blank" className={"flex items-center gap-1 px-2 py-1 rounded-md hover:bg-gray-100 relative group"}>
              <HomeIcon  size={18} className="transition group-hover:hidden"/>
              <ChevronRight size={18} className="hidden transition group-hover:block" />
              <span className="hidden transition group-hover:block px-2 py-1 bg-foreground text-background absolute -bottom-4 rounded-md left-0 text-nowrap -translate-x-1/2 translate-y-full">open frappe app</span>
            </a>
          </div>
        </div>
      </div>
    </header>
  );
}
