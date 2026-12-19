import React, { useMemo, useState } from 'react';
import {
  FolderKanban,
  Plus,
  Search,
  Eye,
  Edit3,
  Copy,
  Download,
  Trash2,
  Wand2,
  Clock,
  SlidersHorizontal
} from 'lucide-react';
import { useProject } from '../context/ProjectContext';
import { useToast } from '../context/ToastContext';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { Badge } from '../components/ui/Badge';
import { Input, Textarea } from '../components/ui/Input';
import { Modal } from '../components/ui/Modal';
import { EmptyState, PageTransition, StaggerGrid, StaggerItem } from '../components/ui/MotionPrimitives';
import { BuildexApi } from '../services/api';
import { ExportDeployModal, type ExportModalTab } from '../components/workspace/ExportDeployModal';
import { WorkflowTestingModal } from '../components/workspace/WorkflowTestingModal';
import type { AppRoute } from '../components/layout/AppShell';
import type { Project, ProjectFile, WebsiteCategory } from '../types/buildex';

interface MyProjectsPageProps {
  onNavigate: (route: AppRoute) => void;
}

export const MyProjectsPage: React.FC<MyProjectsPageProps> = ({ onNavigate }) => {
  const { projects, activeProject, selectProject, createProject, renameProject, duplicateProject, deleteProject } =
    useProject();
  const { notify } = useToast();

  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<string>('All');
  const [statusFilter, setStatusFilter] = useState<string>('All');
  const [sortBy, setSortBy] = useState<'updated' | 'created' | 'name'>('updated');

  const [createOpen, setCreateOpen] = useState(false);
  const [createName, setCreateName] = useState('');
  const [createDesc, setCreateDesc] = useState('');
  const [createCat, setCreateCat] = useState<WebsiteCategory>('Custom');
  const [busy, setBusy] = useState(false);

  const [renameTarget, setRenameTarget] = useState<Project | null>(null);
  const [renameValue, setRenameValue] = useState('');
  const [deleteTarget, setDeleteTarget] = useState<Project | null>(null);
  const [previewProject, setPreviewProject] = useState<Project | null>(null);
  const [testingProject, setTestingProject] = useState<Project | null>(null);
  const [testingFiles, setTestingFiles] = useState<ProjectFile[]>([]);
  const [exportProject, setExportProject] = useState<Project | null>(null);
  const [exportTab, setExportTab] = useState<ExportModalTab>('export');
  const [exportAutoZip, setExportAutoZip] = useState(false);

  const filteredProjects = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return projects
      .filter(p => {
        const matchesSearch =
          !q ||
          p.name.toLowerCase().includes(q) ||
          (p.description || '').toLowerCase().includes(q) ||
          (p.tech_stack || '').toLowerCase().includes(q);
        const matchesCat = categoryFilter === 'All' || p.category === categoryFilter;
        const matchesStatus = statusFilter === 'All' || p.status === statusFilter;
        return matchesSearch && matchesCat && matchesStatus;
      })
      .sort((a, b) => {
        if (sortBy === 'name') return a.name.localeCompare(b.name);
        if (sortBy === 'created') return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
        return new Date(b.updated_at).getTime() - new Date(a.updated_at).getTime();
      });
  }, [projects, searchQuery, categoryFilter, statusFilter, sortBy]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!createName.trim()) return;
    setBusy(true);
    try {
      await createProject({
        name: createName.trim(),
        description: createDesc.trim(),
        category: createCat
      });
      setCreateName('');
      setCreateDesc('');
      setCreateOpen(false);
      notify('Project workspace created.', 'success');
    } finally {
      setBusy(false);
    }
  };

  const handleRenameSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!renameTarget || !renameValue.trim()) return;
    setBusy(true);
    try {
      await renameProject(renameTarget.id, renameValue.trim());
      setRenameTarget(null);
      notify('Project renamed.', 'success');
    } finally {
      setBusy(false);
    }
  };

  const handleDuplicate = async (project: Project) => {
    setBusy(true);
    try {
      await duplicateProject(project.id);
      notify(`Duplicated "${project.name}".`, 'success');
    } finally {
      setBusy(false);
    }
  };

  const handleDeleteConfirm = async () => {
    if (!deleteTarget) return;
    setBusy(true);
    try {
      await deleteProject(deleteTarget.id);
      notify(`Deleted "${deleteTarget.name}".`, 'info');
      setDeleteTarget(null);
    } finally {
      setBusy(false);
    }
  };

  const getPalettePreview = (project: Project) => {
    try {
      const cfg = JSON.parse(project.config_json || '{}');
      const col = cfg?.customization?.colours;
      return {
        bg: col?.background || '#F8F7F4',
        primary: col?.primary || '#182238',
        accent: col?.accent || '#8B7CF6'
      };
    } catch {
      return { bg: '#F8F7F4', primary: '#182238', accent: '#8B7CF6' };
    }
  };

  return (
    <PageTransition className="p-5 sm:p-8 lg:p-10 max-w-7xl mx-auto w-full space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-bold text-[#182238]">My Projects</h1>
          <p className="text-xs sm:text-sm text-[#657087] mt-1">
            Manage your websites, generated codebases, exports, and versions isolated to your account.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <Button variant="secondary" onClick={() => onNavigate('creator')} leftIcon={<Wand2 className="w-4 h-4" />}>
            AI Website Creator
          </Button>
          <Button onClick={() => setCreateOpen(true)} leftIcon={<Plus className="w-4 h-4" />}>
            New Project
          </Button>
        </div>
      </div>

      {/* Search, Filters & Sorting */}
      {projects.length > 0 && (
        <Card padding="sm" className="flex flex-col lg:flex-row lg:items-center gap-3 justify-between">
          <div className="flex-1 max-w-md">
            <Input
              placeholder="Search projects by name, description, or tech stack..."
              leftIcon={<Search className="w-4 h-4" />}
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>

          <div className="flex flex-wrap items-center gap-2.5 text-xs">
            <div className="flex items-center gap-1.5 text-[#657087]">
              <SlidersHorizontal className="w-3.5 h-3.5" />
              <span>Filter:</span>
            </div>

            <select
              aria-label="Filter by category"
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="bg-[#F8F7F4] border border-[#E8E7ED] rounded-xl px-3 py-2 text-xs font-semibold text-[#182238]"
            >
              <option value="All">All Categories</option>
              {(['Ecommerce', 'Portfolio', 'SaaS', 'Education', 'Business', 'Blog', 'Custom'] as WebsiteCategory[]).map(c => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>

            <select
              aria-label="Filter by status"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="bg-[#F8F7F4] border border-[#E8E7ED] rounded-xl px-3 py-2 text-xs font-semibold text-[#182238]"
            >
              <option value="All">All Statuses</option>
              <option value="draft">Draft</option>
              <option value="analyzed">Analyzed</option>
              <option value="configured">Configured</option>
              <option value="generated">Generated</option>
            </select>

            <select
              aria-label="Sort projects"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as any)}
              className="bg-[#F8F7F4] border border-[#E8E7ED] rounded-xl px-3 py-2 text-xs font-semibold text-[#182238]"
            >
              <option value="updated">Last Updated</option>
              <option value="created">Newest Created</option>
              <option value="name">Name (A-Z)</option>
            </select>
          </div>
        </Card>
      )}

      {/* Projects Grid or Empty States */}
      {projects.length === 0 ? (
        <EmptyState
          icon={<FolderKanban className="w-7 h-7" />}
          title="No projects yet"
          description="Start your first project using Website Creator to describe an idea, customize the design system, and generate real code."
          actions={
            <>
              <Button onClick={() => onNavigate('creator')} leftIcon={<Wand2 className="w-4 h-4" />}>
                Launch Website Creator
              </Button>
              <Button variant="outline" onClick={() => setCreateOpen(true)} leftIcon={<Plus className="w-4 h-4" />}>
                Create Blank Workspace
              </Button>
            </>
          }
        />
      ) : filteredProjects.length === 0 ? (
        <EmptyState
          icon={<Search className="w-6 h-6" />}
          title="No matching projects"
          description="Try clearing your search filter or switching category selection."
          actions={
            <Button
              variant="outline"
              onClick={() => {
                setSearchQuery('');
                setCategoryFilter('All');
                setStatusFilter('All');
              }}
            >
              Reset Filters
            </Button>
          }
        />
      ) : (
        <StaggerGrid className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {filteredProjects.map(project => {
            const selected = activeProject?.id === project.id;
            const pal = getPalettePreview(project);
            return (
              <StaggerItem key={project.id}>
                <Card
                  interactive
                  padding="none"
                  className={`overflow-hidden flex flex-col h-full ${selected ? 'ring-2 ring-[#8B7CF6]/40 border-[#8B7CF6]' : ''}`}
                >
                  {/* Thumbnail */}
                  <div
                    className="h-28 p-4 border-b border-[#E8E7ED] flex flex-col justify-between"
                    style={{ backgroundColor: pal.bg }}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <Badge tone="copper">{project.category || 'Custom'}</Badge>
                      <Badge tone={project.status === 'generated' ? 'success' : 'lavender'}>{project.status}</Badge>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="h-2.5 w-10 rounded-full" style={{ backgroundColor: pal.primary }} />
                      <span className="h-2.5 w-6 rounded-full" style={{ backgroundColor: pal.accent }} />
                    </div>
                  </div>

                  {/* Body */}
                  <div className="p-5 flex-1 flex flex-col justify-between gap-4">
                    <div className="space-y-2">
                      <h3 className="font-display text-xl font-bold text-[#182238] truncate">{project.name}</h3>
                      <p className="text-xs text-[#657087] line-clamp-2 min-h-[2rem]">
                        {project.description || 'No description provided yet.'}
                      </p>

                      <div className="flex flex-wrap gap-1 pt-1">
                        {project.tech_stack
                          .split(',')
                          .slice(0, 4)
                          .map(tech => (
                            <span
                              key={tech}
                              className="px-2 py-0.5 rounded-md bg-[#F8F7F4] border border-[#E8E7ED] text-[10px] font-medium text-[#657087]"
                            >
                              {tech.trim()}
                            </span>
                          ))}
                      </div>
                    </div>

                    <div className="space-y-3 pt-3 border-t border-[#E8E7ED]">
                      <div className="flex items-center justify-between text-[11px] text-[#8A93A6]">
                        <span className="flex items-center gap-1">
                          <Clock className="w-3 h-3" />
                          Updated {new Date(project.updated_at).toLocaleDateString()}
                        </span>
                        <span>Created {new Date(project.created_at).toLocaleDateString()}</span>
                      </div>

                      <div className="flex flex-wrap items-center gap-1.5">
                        <Button
                          size="xs"
                          variant="primary"
                          className="flex-1"
                          onClick={async () => {
                            await selectProject(project.id);
                            onNavigate('creator');
                          }}
                          leftIcon={<Wand2 className="w-3.5 h-3.5" />}
                        >
                          Edit Website
                        </Button>

                        <Button
                          size="xs"
                          variant="outline"
                          onClick={() => setPreviewProject(project)}
                          title="Preview & Test Live App"
                        >
                          <Eye className="w-3.5 h-3.5" />
                        </Button>

                        <Button
                          size="xs"
                          variant="outline"
                          onClick={() => {
                            setRenameTarget(project);
                            setRenameValue(project.name);
                          }}
                          title="Rename Project"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                        </Button>

                        <Button
                          size="xs"
                          variant="outline"
                          onClick={() => handleDuplicate(project)}
                          title="Duplicate Project"
                        >
                          <Copy className="w-3.5 h-3.5" />
                        </Button>

                        <Button
                          size="xs"
                          variant="outline"
                          onClick={() => {
                            setExportTab('export');
                            setExportAutoZip(false);
                            setExportProject(project);
                          }}
                          title="Export Complete Project ZIP"
                          aria-label="Export Complete Project ZIP"
                        >
                          <Download className="w-3.5 h-3.5" />
                        </Button>

                        <Button
                          size="xs"
                          variant="ghost"
                          className="text-[#D85C67] hover:bg-[#FCEEEF]"
                          onClick={() => setDeleteTarget(project)}
                          title="Delete Project"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </Button>
                      </div>
                    </div>
                  </div>
                </Card>
              </StaggerItem>
            );
          })}
        </StaggerGrid>
      )}

      {/* Create Modal */}
      <Modal open={createOpen} onClose={() => setCreateOpen(false)} title="Create New Project">
        <form onSubmit={handleCreate} className="space-y-4">
          <Input label="Project Name" required value={createName} onChange={(e) => setCreateName(e.target.value)} placeholder="My Project" />
          <div className="space-y-1.5">
            <label className="block text-xs font-semibold text-[#182238]">Category</label>
            <select
              value={createCat}
              onChange={(e) => setCreateCat(e.target.value as WebsiteCategory)}
              className="w-full bg-[#F8F7F4] border border-[#E8E7ED] rounded-xl px-3.5 py-2.5 text-xs sm:text-sm text-[#182238]"
            >
              {(['Ecommerce', 'Portfolio', 'SaaS', 'Education', 'Business', 'Blog', 'Custom'] as WebsiteCategory[]).map(c => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>
          <Textarea label="Description" rows={3} value={createDesc} onChange={(e) => setCreateDesc(e.target.value)} placeholder="Describe your site..." />
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setCreateOpen(false)}>Cancel</Button>
            <Button type="submit" loading={busy}>Create Project</Button>
          </div>
        </form>
      </Modal>

      {/* Rename Modal */}
      <Modal open={Boolean(renameTarget)} onClose={() => setRenameTarget(null)} title="Rename Project">
        <form onSubmit={handleRenameSubmit} className="space-y-4">
          <Input label="New Project Name" required value={renameValue} onChange={(e) => setRenameValue(e.target.value)} />
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setRenameTarget(null)}>Cancel</Button>
            <Button type="submit" loading={busy}>Save Name</Button>
          </div>
        </form>
      </Modal>

      {/* Delete Confirmation Modal */}
      <Modal
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        title="Delete Project"
        subtitle={`This permanently removes "${deleteTarget?.name}" and all generated files from your account.`}
      >
        <div className="flex justify-end gap-2 pt-2">
          <Button variant="outline" onClick={() => setDeleteTarget(null)}>Cancel</Button>
          <Button variant="danger" loading={busy} onClick={handleDeleteConfirm}>Delete Permanently</Button>
        </div>
      </Modal>

      {/* Quick Preview Modal */}
      <Modal
        open={Boolean(previewProject)}
        onClose={() => setPreviewProject(null)}
        title={previewProject ? `${previewProject.name} — Live Preview` : 'Preview'}
        maxWidth="max-w-5xl"
      >
        {previewProject && (
          <div className="space-y-3">
            <div className="h-[65vh] rounded-2xl overflow-hidden border border-[#E8E7ED] bg-white">
              <iframe
                src={`/api/projects/${previewProject.id}/preview`}
                title="Project Preview"
                className="w-full h-full border-none"
              />
            </div>
            <div className="flex flex-wrap justify-end gap-2">
              <Button
                variant="accent"
                onClick={() => {
                  const target = previewProject;
                  setPreviewProject(null);
                  setExportTab('export');
                  setExportAutoZip(true);
                  setExportProject(target);
                }}
                leftIcon={<Download className="w-4 h-4" />}
              >
                Download Complete Project
              </Button>
              <Button
                variant="secondary"
                onClick={async () => {
                  const target = previewProject;
                  setPreviewProject(null);
                  try {
                    const res = await BuildexApi.getFiles(target.id);
                    setTestingFiles(res.files || []);
                  } catch {
                    setTestingFiles([]);
                  }
                  setTestingProject(target);
                }}
              >
                Test Website &amp; Workflows
              </Button>
              <Button
                variant="primary"
                onClick={async () => {
                  const id = previewProject.id;
                  setPreviewProject(null);
                  await selectProject(id);
                  onNavigate('creator');
                }}
                leftIcon={<Wand2 className="w-4 h-4" />}
              >
                Customize in Creator
              </Button>
            </div>
          </div>
        )}
      </Modal>

      {testingProject && (() => {
        let testPages: Array<{ id?: string; slug: string; name: string; purpose?: string }> = [];
        try {
          const parsed = JSON.parse(testingProject.config_json || '{}');
          testPages = (parsed?.customization?.pages || []).filter((p: any) => p.enabled);
        } catch {
          testPages = [];
        }
        if (testPages.length === 0) testPages = [{ slug: '/', name: 'Home', purpose: 'Homepage' }];
        return (
          <WorkflowTestingModal
            open={Boolean(testingProject)}
            onClose={() => setTestingProject(null)}
            project={testingProject}
            files={testingFiles}
            pages={testPages}
            previewUrl={`/api/projects/${testingProject.id}/preview`}
            onOpenPreviewPage={() => {
              setPreviewProject(testingProject);
            }}
            onPageStatusUpdate={() => {}}
          />
        );
      })()}

      {exportProject && (
        <ExportDeployModal
          open={Boolean(exportProject)}
          projectId={exportProject.id}
          projectName={exportProject.name}
          initialTab={exportTab}
          autoStartZip={exportAutoZip}
          onClose={() => setExportProject(null)}
        />
      )}
    </PageTransition>
  );
};
