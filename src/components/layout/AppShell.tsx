import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Home,
  FolderKanban,
  Wand2,
  Settings,
  PanelLeftClose,
  PanelLeftOpen,
  Plus,
  Menu,
  X,
  User as UserIcon,
  LogOut
} from 'lucide-react';
import { BuildexLogo, BuildexMark } from '../common/BuildexLogo';
import { useProject } from '../../context/ProjectContext';
import { useAuth } from '../../context/AuthContext';
import { Modal } from '../ui/Modal';
import { Input, Textarea } from '../ui/Input';
import { Button } from '../ui/Button';
import type { WebsiteCategory } from '../../types/buildex';

export type AppRoute =
  | 'landing'
  | 'home'
  | 'projects'
  | 'creator'
  | 'settings'
  | 'profile'
  | 'login'
  | 'signup'
  | 'forgot-password'
  | 'reset-password'
  | 'verify-email'
  | 'privacy-policy'
  | 'terms'
  | 'cookie-policy';

interface AppShellProps {
  activeRoute: AppRoute;
  onNavigate: (
    route: AppRoute,
    opts?: { creatorMode?: 'describe' | 'import' | 'analyze'; editProjectId?: string | null; signedOut?: boolean }
  ) => void;
  children: React.ReactNode;
}

const NAV_ITEMS: Array<{ id: 'home' | 'projects' | 'creator' | 'settings' | 'profile'; label: string; icon: any }> = [
  { id: 'home', label: 'Home', icon: Home },
  { id: 'projects', label: 'My Projects', icon: FolderKanban },
  { id: 'creator', label: 'Website Creator', icon: Wand2 },
  { id: 'settings', label: 'Settings', icon: Settings },
  { id: 'profile', label: 'Account Profile', icon: UserIcon }
];

export const AppShell: React.FC<AppShellProps> = ({ activeRoute, onNavigate, children }) => {
  const { projects, activeProject, selectProject, createProject } = useProject();
  const { user, logout } = useAuth();

  const [collapsed, setCollapsed] = useState<boolean>(() => localStorage.getItem('buildex_sidebar_collapsed') === 'true');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [newModalOpen, setNewModalOpen] = useState(false);
  const [newName, setNewName] = useState('');
  const [newDesc, setNewDesc] = useState('');
  const [newCat, setNewCat] = useState<WebsiteCategory>('Custom');
  const [creating, setCreating] = useState(false);

  const toggleCollapse = () => {
    const next = !collapsed;
    setCollapsed(next);
    localStorage.setItem('buildex_sidebar_collapsed', String(next));
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim()) return;
    setCreating(true);
    try {
      const created = await createProject({
        name: newName.trim(),
        description: newDesc.trim(),
        category: newCat,
        source_type: 'description',
        source_input: newDesc.trim()
      });
      setNewName('');
      setNewDesc('');
      setNewModalOpen(false);
      onNavigate('creator', { editProjectId: created.id });
    } finally {
      setCreating(false);
    }
  };

  const renderSidebarContent = (isMobile = false) => {
    const isCollapsed = collapsed && !isMobile;
    return (
      <div className="flex flex-col h-full justify-between select-none">
        <div>
          {/* Brand Header */}
          <div className={`h-16 px-4 flex items-center border-b border-[#E8E7ED] ${isCollapsed ? 'justify-center' : 'justify-between'}`}>
            <button
              type="button"
              onClick={() => {
                onNavigate('home');
                setMobileMenuOpen(false);
              }}
              className="focus:outline-none"
              title="BUILDEX Home"
            >
              {isCollapsed ? <BuildexMark size={28} /> : <BuildexLogo size={28} />}
            </button>

            {!isMobile && !isCollapsed && (
              <button
                type="button"
                onClick={toggleCollapse}
                title="Collapse sidebar"
                className="p-1.5 rounded-lg text-[#657087] hover:text-[#182238] hover:bg-[#F1EFFA] transition"
              >
                <PanelLeftClose className="w-4 h-4" />
              </button>
            )}
          </div>

          {!isMobile && isCollapsed && (
            <div className="flex justify-center pt-2">
              <button
                type="button"
                onClick={toggleCollapse}
                title="Expand sidebar"
                className="p-1.5 rounded-lg text-[#657087] hover:text-[#182238] hover:bg-[#F1EFFA] transition"
              >
                <PanelLeftOpen className="w-4 h-4" />
              </button>
            </div>
          )}

          {/* Active Project Quick Switcher */}
          {!isCollapsed && (
            <div className="p-3.5 border-b border-[#E8E7ED]/80">
              <div className="flex items-center justify-between mb-1.5">
                <span className="text-[10px] font-bold uppercase tracking-wider text-[#657087]">Workspace</span>
                <button
                  type="button"
                  onClick={() => setNewModalOpen(true)}
                  className="p-1 rounded-lg text-[#8B7CF6] hover:bg-[#F1EFFA] transition"
                  title="New Project"
                >
                  <Plus className="w-3.5 h-3.5" />
                </button>
              </div>
              {projects.length > 0 ? (
                <select
                  aria-label="Switch active project"
                  value={activeProject?.id || ''}
                  onChange={(e) => selectProject(e.target.value)}
                  className="w-full bg-[#F8F7F4] border border-[#E8E7ED] rounded-xl px-2.5 py-2 text-xs font-semibold text-[#182238] focus:outline-none focus:border-[#8B7CF6] truncate"
                >
                  {projects.map(p => (
                    <option key={p.id} value={p.id}>
                      {p.name}
                    </option>
                  ))}
                </select>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    onNavigate('creator');
                    setMobileMenuOpen(false);
                  }}
                  className="w-full text-left px-3 py-2 rounded-xl border border-dashed border-[#D6D3E3] text-[11px] text-[#657087] hover:border-[#8B7CF6] hover:text-[#182238] transition"
                >
                  + Create your first site
                </button>
              )}
            </div>
          )}

          {/* 5 Core Navigation Links */}
          <nav className="p-2.5 space-y-1" aria-label="Primary Navigation">
            {NAV_ITEMS.map(item => {
              const Icon = item.icon;
              const isActive = activeRoute === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    onNavigate(item.id);
                    setMobileMenuOpen(false);
                  }}
                  title={isCollapsed ? item.label : undefined}
                  className={`relative w-full flex items-center ${
                    isCollapsed ? 'justify-center px-2 py-2.5' : 'justify-between px-3.5 py-2.5'
                  } rounded-xl text-xs font-semibold transition-colors ${
                    isActive ? 'text-white' : 'text-[#657087] hover:text-[#182238] hover:bg-[#F1EFFA]/75'
                  }`}
                >
                  {isActive && (
                    <motion.span
                      layoutId={isMobile ? 'bx-nav-active-mobile' : 'bx-nav-active'}
                      transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                      className="absolute inset-0 bg-[#182238] rounded-xl shadow-sm"
                    />
                  )}
                  <span className="relative z-10 flex items-center gap-2.5 truncate">
                    <Icon className={`w-4 h-4 shrink-0 ${isActive ? 'text-[#A8C5F5]' : 'text-[#8B7CF6]'}`} />
                    {!isCollapsed && <span className="truncate">{item.label}</span>}
                  </span>
                  {!isCollapsed && item.id === 'projects' && projects.length > 0 && (
                    <span
                      className={`relative z-10 text-[10px] px-1.5 py-0.5 rounded-full font-semibold ${
                        isActive ? 'bg-white/20 text-white' : 'bg-[#F1EFFA] text-[#6857DF]'
                      }`}
                    >
                      {projects.length}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        {/* Account Profile & Sign Out Footer */}
        <div className="p-3 border-t border-[#E8E7ED] space-y-2">
          {user && (
            <button
              type="button"
              onClick={() => {
                onNavigate('profile');
                setMobileMenuOpen(false);
              }}
              title={isCollapsed ? user.name : undefined}
              className={`w-full flex items-center ${
                isCollapsed ? 'justify-center p-2' : 'gap-2.5 px-2.5 py-2'
              } rounded-xl bg-[#F8F7F4] hover:bg-[#F1EFFA] border border-[#E8E7ED] transition text-left`}
            >
              <div className="w-7 h-7 rounded-lg bg-[#8B7CF6]/15 text-[#6857DF] flex items-center justify-center shrink-0">
                <UserIcon className="w-3.5 h-3.5" />
              </div>
              {!isCollapsed && (
                <div className="min-w-0 flex-1">
                  <div className="text-xs font-semibold text-[#182238] truncate">{user.name}</div>
                  <div className="text-[10px] text-[#657087] truncate">{user.email}</div>
                </div>
              )}
            </button>
          )}

          <button
            type="button"
            onClick={async () => {
              await logout();
              setMobileMenuOpen(false);
              onNavigate('landing', { signedOut: true });
            }}
            title={isCollapsed ? 'Sign Out' : undefined}
            className={`w-full flex items-center ${
              isCollapsed ? 'justify-center p-2' : 'justify-center gap-2 px-3 py-2'
            } rounded-xl border border-[#E8E7ED] bg-white hover:bg-[#FCEEEF] hover:border-[#F7C6CB] hover:text-[#9B2934] text-[#657087] text-xs font-semibold transition`}
          >
            <LogOut className="w-3.5 h-3.5 shrink-0" />
            {!isCollapsed && <span>Sign Out</span>}
          </button>

          {!isCollapsed && (
            <div className="flex items-center justify-between px-1 text-[10px] text-[#8A93A6]">
              <button type="button" onClick={() => onNavigate('privacy-policy')} className="hover:text-[#182238]">
                Privacy
              </button>
              <button type="button" onClick={() => onNavigate('terms')} className="hover:text-[#182238]">
                Terms
              </button>
              <button type="button" onClick={() => onNavigate('cookie-policy')} className="hover:text-[#182238]">
                Cookies
              </button>
            </div>
          )}
        </div>
      </div>
    );
  };

  return (
    <div className="min-h-screen flex flex-col lg:flex-row buildex-ambient-bg text-[#182238]">
      {/* Mobile Header */}
      <header className="hidden max-lg:flex h-14 px-4 bg-white/90 backdrop-blur-md border-b border-[#E8E7ED] items-center justify-between sticky top-0 z-40">
        <button type="button" onClick={() => onNavigate('home')}>
          <BuildexLogo size={24} />
        </button>
        <div className="flex items-center gap-2">
          {activeProject && (
            <span className="text-[11px] font-semibold px-2.5 py-1 rounded-full bg-[#F1EFFA] text-[#5B4BC4] max-w-[140px] truncate">
              {activeProject.name}
            </span>
          )}
          <button
            type="button"
            onClick={() => setMobileMenuOpen(true)}
            aria-label="Open navigation menu"
            className="p-2 rounded-xl border border-[#E8E7ED] bg-white text-[#182238]"
          >
            <Menu className="w-4 h-4" />
          </button>
        </div>
      </header>

      {/* Desktop Collapsible Sidebar */}
      <aside
        className={`hidden lg:flex flex-col shrink-0 bg-white/88 backdrop-blur-md border-r border-[#E8E7ED] transition-all duration-200 h-screen sticky top-0 ${
          collapsed ? 'w-[74px]' : 'w-64'
        }`}
      >
        {renderSidebarContent(false)}
      </aside>

      {/* Mobile Drawer */}
      <AnimatePresence>
        {mobileMenuOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 lg:hidden bg-[#182238]/35 backdrop-blur-xs flex"
            onClick={() => setMobileMenuOpen(false)}
          >
            <motion.aside
              initial={{ x: -280 }}
              animate={{ x: 0 }}
              exit={{ x: -280 }}
              transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
              onClick={(e) => e.stopPropagation()}
              className="w-72 max-w-[85vw] bg-white h-full border-r border-[#E8E7ED] relative"
            >
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                aria-label="Close navigation menu"
                className="absolute top-4 right-3 p-1.5 rounded-lg text-[#657087] hover:bg-[#F1EFFA] z-20"
              >
                <X className="w-4 h-4" />
              </button>
              {renderSidebarContent(true)}
            </motion.aside>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Main Content Workspace */}
      <main className="flex-1 min-w-0 flex flex-col min-h-[calc(100vh-3.5rem)] lg:min-h-screen">
        {children}
      </main>

      {/* Create Blank Project Modal */}
      <Modal
        open={newModalOpen}
        onClose={() => setNewModalOpen(false)}
        title="Start a New BUILDEX Project"
        subtitle="Initialize a workspace and jump straight into Website Creator."
      >
        <form onSubmit={handleCreate} className="space-y-4">
          <Input
            label="Project Name"
            required
            placeholder="e.g. Luma Dental Studio"
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
          />
          <div className="space-y-1.5">
            <label className="block text-xs font-semibold text-[#182238]">Category</label>
            <select
              value={newCat}
              onChange={(e) => setNewCat(e.target.value as WebsiteCategory)}
              className="w-full bg-[#F8F7F4] border border-[#E8E7ED] rounded-xl px-3.5 py-2.5 text-xs sm:text-sm text-[#182238] focus:outline-none focus:border-[#8B7CF6]"
            >
              {(['Ecommerce', 'Portfolio', 'SaaS', 'Education', 'Business', 'Blog', 'Custom'] as WebsiteCategory[]).map(cat => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>
          <Textarea
            label="Short Description (Optional)"
            rows={3}
            placeholder="What are you creating?"
            value={newDesc}
            onChange={(e) => setNewDesc(e.target.value)}
          />
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => setNewModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" loading={creating}>
              Create &amp; Open Creator
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
