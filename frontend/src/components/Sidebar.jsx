import React from 'react';
import {
  Sparkles,
  LayoutDashboard,
  FilePlus2,
  ListChecks,
  FileEdit,
  CheckSquare,
  HelpCircle,
  History,
  Settings,
  Info,
  Home,
} from 'lucide-react';

export default function Sidebar({
  activePage,
  onNavigate,
  isOpen,
  onClose,
  currentBrief,
  serverStatus,
  projectCount,
}) {
  const confirmedCount = currentBrief?.confirmed?.length || 0;
  const questionsCount = currentBrief?.clarificationQuestions?.length || 0;
  const checklistDone = currentBrief?.confirmed?.filter((c) => c.completed).length || 0;

  const groups = [
    {
      label: 'Workspace',
      items: [
        { id: 'landing', label: 'Home / Landing', icon: Home },
        { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
        { id: 'new-analysis', label: 'New Analysis', icon: FilePlus2 },
      ],
    },
    {
      label: 'Active Project Brief',
      items: [
        {
          id: 'results',
          label: 'Analysis Results',
          icon: ListChecks,
          badge: currentBrief ? `${confirmedCount}` : null,
          badgeTone: 'green',
        },
        { id: 'editor', label: 'Brief Editor', icon: FileEdit },
        {
          id: 'checklist',
          label: 'Requirements Checklist',
          icon: CheckSquare,
          badge: currentBrief && confirmedCount > 0 ? `${checklistDone}/${confirmedCount}` : null,
          badgeTone: checklistDone === confirmedCount && confirmedCount > 0 ? 'green' : '',
        },
        {
          id: 'questions',
          label: 'Clarification Questions',
          icon: HelpCircle,
          badge: currentBrief && questionsCount > 0 ? `${questionsCount}` : null,
          badgeTone: 'orange',
        },
      ],
    },
    {
      label: 'Management',
      items: [
        {
          id: 'history',
          label: 'Project History',
          icon: History,
          badge: projectCount > 0 ? `${projectCount}` : null,
        },
        { id: 'settings', label: 'Settings', icon: Settings },
        { id: 'about', label: 'About BriefReady', icon: Info },
      ],
    },
  ];

  const handleSelect = (id) => {
    onNavigate(id);
    onClose();
  };

  const statusDot = !serverStatus
    ? 'off'
    : serverStatus.aiConfigured
      ? 'live'
      : 'demo';
  const statusText = !serverStatus
    ? 'Backend offline'
    : serverStatus.aiConfigured
      ? `Live AI (${serverStatus.aiModel})`
      : 'Demo Mode (no AI key)';

  return (
    <>
      <div className={`sidebar-overlay ${isOpen ? 'open' : ''}`} onClick={onClose} />
      <aside className={`sidebar ${isOpen ? 'open' : ''}`} aria-label="Main navigation">
        <div className="sidebar-brand" onClick={() => handleSelect('landing')}>
          <div className="brand-mark">
            <Sparkles size={20} />
          </div>
          <div className="brand-text">
            <strong>BriefReady</strong>
            <span>Requirement Clarifier</span>
          </div>
        </div>

        <nav className="sidebar-nav">
          {groups.map((group) => (
            <div key={group.label}>
              <div className="nav-group-label">{group.label}</div>
              <div className="nav-list">
                {group.items.map((item) => {
                  const Icon = item.icon;
                  const active = activePage === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      className={`nav-item ${active ? 'active' : ''}`}
                      onClick={() => handleSelect(item.id)}
                      aria-current={active ? 'page' : undefined}
                    >
                      <Icon size={18} />
                      <span>{item.label}</span>
                      {item.badge && (
                        <span className={`nav-badge ${item.badgeTone || ''}`}>
                          {item.badge}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </nav>

        <div className="sidebar-footer">
          <div className="ai-status-pill" title="Backend AI connection status">
            <span className={`status-dot ${statusDot}`} />
            <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
              {statusText}
            </span>
          </div>
        </div>
      </aside>
    </>
  );
}
