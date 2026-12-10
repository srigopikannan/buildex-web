import React, { useState } from 'react';
import {
  Menu,
  X,
  ShoppingBag,
  Globe,
  User,
  ChevronDown,
  PanelLeftClose,
  PanelLeftOpen,
  ShieldCheck
} from 'lucide-react';
import type { SiteMetaConfig, SiteRouteItem } from './types';

export interface SiteNavbarProps {
  siteMeta: SiteMetaConfig;
  navItems: SiteRouteItem[];
  activeRoute: string;
  onNavigate: (slug: string) => void;
  activeRole: string;
  onChangeRole: (role: string) => void;
  cartCount: number;
  onOpenCart: () => void;
  lang: string;
  onChangeLang: (lang: string) => void;
  sidebarCollapsed: boolean;
  onToggleSidebar: () => void;
}

export function SiteNavbar({
  siteMeta,
  navItems,
  activeRoute,
  onNavigate,
  activeRole,
  onChangeRole,
  cartCount,
  onOpenCart,
  lang,
  onChangeLang,
  sidebarCollapsed,
  onToggleSidebar
}: SiteNavbarProps) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [megaOpen, setMegaOpen] = useState(false);

  const styleKey = siteMeta.styleKey;
  const isSidebarMode = siteMeta.useSidebar || styleKey === 'dashboard-ui';
  const isEditorial = styleKey === 'editorial';
  const isCorporate = styleKey === 'corporate';
  const isBrutalist = styleKey === 'brutalist';
  const isCenteredNav = siteMeta.navigationStyle === 'Centered' && !isSidebarMode;

  const headerPosition =
    siteMeta.headerStyle === 'Fixed'
      ? 'fixed top-0 left-0 right-0 z-40'
      : siteMeta.headerStyle === 'Sticky' || siteMeta.ux?.groups?.navigation?.stickyNav !== false || isSidebarMode
      ? 'sticky top-0 z-40'
      : 'relative z-30';

  const primaryLimit = isSidebarMode ? 0 : isEditorial ? 6 : 6;
  const overflowItems = navItems.length > primaryLimit ? navItems : [];
  const showDropdown =
    !isSidebarMode && (navItems.length > primaryLimit || siteMeta.headerStyle === 'Mega menu' || siteMeta.ux?.dropdowns);

  return (
    <header
      className={`bx-header ${headerPosition} transition-all`}
      style={{
        backgroundColor:
          siteMeta.headerStyle === 'Transparent' ? 'transparent' : 'var(--surface-color)',
        borderBottom: siteMeta.headerStyle === 'Transparent' ? 'none' : '1px solid var(--border-color)'
      }}
    >
      {/* Corporate top utility strip */}
      {isCorporate && (
        <div
          className="px-4 sm:px-6 py-1.5 text-[11px] border-b flex items-center justify-between gap-2"
          style={{
            backgroundColor: 'var(--secondary-color)',
            borderColor: 'var(--border-color)',
            color: 'var(--heading-color)'
          }}
        >
          <span className="inline-flex items-center gap-1.5 font-semibold">
            <ShieldCheck className="w-3.5 h-3.5" style={{ color: 'var(--primary-color)' }} />
            <span>{siteMeta.category} Enterprise Portal</span>
          </span>
          <span className="opacity-80 hidden sm:inline">Role: {activeRole}</span>
        </div>
      )}

      {/* Editorial magazine dateline masthead banner */}
      {isEditorial && (
        <div
          className="px-4 sm:px-6 py-1.5 text-[10px] uppercase tracking-[0.2em] border-b flex items-center justify-between"
          style={{
            borderColor: 'var(--border-color)',
            color: 'var(--body-color)',
            fontFamily: 'var(--font-label)'
          }}
        >
          <span>VOL. 2026 · {siteMeta.category.toUpperCase()} EDITION</span>
          <span className="hidden sm:inline">{siteMeta.brand.toUpperCase()}</span>
        </div>
      )}

      <div className="px-4 sm:px-6 py-3">
        <div
          className={`${siteMeta.containerWidth || 'max-w-6xl'} mx-auto flex items-center ${
            isCenteredNav ? 'flex-col md:flex-row md:justify-between' : 'justify-between'
          } gap-3 flex-wrap`}
        >
          <div className="flex items-center gap-2.5 shrink-0">
            {isSidebarMode && siteMeta.ux?.groups?.navigation?.collapsibleSidebar !== false && (
              <button
                type="button"
                onClick={onToggleSidebar}
                aria-label="Toggle sidebar"
                className="hidden md:inline-flex p-1.5 bx-btn-secondary"
              >
                {sidebarCollapsed ? <PanelLeftOpen className="w-4 h-4" /> : <PanelLeftClose className="w-4 h-4" />}
              </button>
            )}

            <button
              type="button"
              onClick={() => onNavigate(navItems[0]?.slug || '/')}
              className="flex items-center gap-2.5 text-left"
            >
              <span
                className="w-8 h-8 flex items-center justify-center font-bold text-sm shrink-0"
                style={{
                  backgroundColor: 'var(--primary-color)',
                  color: 'var(--button-text-color)',
                  borderRadius: isBrutalist ? '0px' : '10px',
                  border: isBrutalist ? '2px solid var(--heading-color)' : 'none'
                }}
              >
                {(siteMeta.brand || 'B').charAt(0).toUpperCase()}
              </span>
              <span
                className="font-bold text-sm sm:text-base tracking-tight"
                style={{ color: 'var(--heading-color)', fontFamily: 'var(--font-heading)' }}
              >
                {siteMeta.brand}
              </span>
            </button>
          </div>

          {!isSidebarMode && siteMeta.navigationStyle !== 'Drawer' && (
            <nav
              aria-label="Primary navigation"
              className={`hidden md:flex items-center gap-1 flex-wrap ${isCenteredNav ? 'justify-center' : ''}`}
            >
              {navItems.slice(0, primaryLimit).map((r) => {
                const active = activeRoute === r.slug;
                return (
                  <button
                    key={r.slug}
                    type="button"
                    onClick={() => onNavigate(r.slug)}
                    className="bx-nav-link px-3 py-1.5 text-xs font-semibold"
                    style={{
                      borderRadius: isBrutalist || isEditorial ? '0px' : '10px',
                      backgroundColor: active ? 'var(--secondary-color)' : 'transparent',
                      color: active ? 'var(--primary-color)' : 'var(--body-color)',
                      borderBottom:
                        active && isEditorial ? '2px solid var(--primary-color)' : undefined
                    }}
                  >
                    {r.name}
                  </button>
                );
              })}

              {showDropdown && overflowItems.length > 0 && (
                <div className="relative">
                  <button
                    type="button"
                    onClick={() => setMegaOpen((o) => !o)}
                    aria-expanded={megaOpen}
                    className="bx-nav-link px-2.5 py-1.5 text-xs font-semibold inline-flex items-center gap-1"
                    style={{ color: 'var(--body-color)' }}
                  >
                    <span>Pages</span>
                    <ChevronDown className="w-3.5 h-3.5" />
                  </button>
                  {megaOpen && (
                    <div
                      className="bx-card absolute right-0 mt-2 w-60 p-2 z-50 space-y-1 max-h-72 overflow-y-auto"
                    >
                      {overflowItems.map((p) => (
                        <button
                          key={p.slug}
                          type="button"
                          onClick={() => {
                            onNavigate(p.slug);
                            setMegaOpen(false);
                          }}
                          className="w-full text-left px-2.5 py-1.5 text-xs font-semibold transition"
                          style={{
                            borderRadius: isBrutalist ? '0px' : '8px',
                            backgroundColor:
                              activeRoute === p.slug ? 'var(--secondary-color)' : 'transparent',
                            color:
                              activeRoute === p.slug ? 'var(--primary-color)' : 'var(--heading-color)'
                          }}
                        >
                          {p.name}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </nav>
          )}

          <div className="flex items-center gap-2">
            {Array.isArray(siteMeta.userRoles) && siteMeta.userRoles.length > 1 && (
              <div
                className="flex items-center gap-1.5 px-2.5 py-1 text-xs font-semibold border"
                style={{
                  borderRadius: isBrutalist ? '0px' : '10px',
                  borderColor: 'var(--border-color)',
                  backgroundColor: 'var(--secondary-color)',
                  color: 'var(--primary-color)'
                }}
              >
                <User className="w-3.5 h-3.5" />
                <select
                  aria-label="User Role"
                  value={activeRole}
                  onChange={(e) => onChangeRole(e.target.value)}
                  className="bg-transparent text-xs font-semibold focus:outline-none"
                >
                  {siteMeta.userRoles.map((role) => (
                    <option key={role} value={role}>
                      {role}
                    </option>
                  ))}
                </select>
              </div>
            )}

            {siteMeta.isMultilingual && (
              <div
                className="flex items-center gap-1 px-2 py-1 text-xs border"
                style={{
                  borderRadius: isBrutalist ? '0px' : '8px',
                  borderColor: 'var(--border-color)'
                }}
              >
                <Globe className="w-3.5 h-3.5" style={{ color: 'var(--accent-color)' }} />
                <select
                  aria-label="Language"
                  value={lang}
                  onChange={(e) => onChangeLang(e.target.value)}
                  className="bg-transparent text-xs focus:outline-none"
                >
                  <option value="English">EN</option>
                  <option value="Tamil">தமிழ்</option>
                  <option value="Hindi">हिन्दी</option>
                </select>
              </div>
            )}

            {siteMeta.enableCart && (
              <button
                type="button"
                onClick={onOpenCart}
                aria-label="Open shopping bag"
                className="bx-btn-secondary px-3 py-1.5 text-xs font-semibold inline-flex items-center gap-1.5"
              >
                <ShoppingBag className="w-3.5 h-3.5" style={{ color: 'var(--accent-color)' }} />
                <span>{cartCount}</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => setMobileOpen((m) => !m)}
              aria-label="Toggle menu"
              className={`p-2 bx-btn-secondary ${
                siteMeta.navigationStyle === 'Drawer' || isSidebarMode ? '' : 'md:hidden'
              }`}
            >
              {mobileOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
            </button>
          </div>
        </div>
      </div>

      {mobileOpen && (
        <div
          className="px-4 pb-3 pt-2 border-t flex flex-col gap-1 max-h-80 overflow-y-auto"
          style={{ borderColor: 'var(--border-color)', backgroundColor: 'var(--surface-color)' }}
        >
          {navItems.map((r) => (
            <button
              key={r.slug}
              type="button"
              onClick={() => {
                onNavigate(r.slug);
                setMobileOpen(false);
              }}
              className="px-3 py-2 text-left text-xs font-semibold transition"
              style={{
                borderRadius: isBrutalist ? '0px' : '10px',
                backgroundColor:
                  activeRoute === r.slug ? 'var(--secondary-color)' : 'transparent',
                color: activeRoute === r.slug ? 'var(--primary-color)' : 'var(--body-color)'
              }}
            >
              {r.name}
            </button>
          ))}
        </div>
      )}
    </header>
  );
}
