'use client';

import React, { useState, useEffect, useRef, useCallback } from 'react';
import { createPortal } from 'react-dom';
import Link from 'next/link';
import {
  ArrowRight,
  Shield,
  Sparkles,
  CheckCircle2,
  Users,
  Bot,
  FileText,
  Check,
  X,
  Lock,
  TrendingUp,
  Brain,
  MessageSquare,
  Zap,
  Play,
  History,
  Eye,
  Timer,
  BarChart3,
  UsersRound,
  ShieldCheck,
  AlertTriangle,
  Building2,
  Github,
} from 'lucide-react';

const FEATURES = [
  {
    category: 'AI & Automation',
    icon: Brain,
    features: [
      { icon: Bot, title: 'AI Workspace Copilot', desc: 'Predictive task creation, auto-summarization, and smart priority assignment.' },
      { icon: Zap, title: 'Smart Workflows', desc: 'Set up automated handoffs and conditional status changes without coding.' },
      { icon: Brain, title: 'Contextual Search', desc: 'Find tasks, files, and discussion threads semantically based on intent.' },
    ],
  },
  {
    category: 'Task & Workspace',
    icon: FileText,
    features: [
      { icon: FileText, title: 'Multi-View Boards', desc: 'Switch seamlessly between Kanban, List, Timeline, and Calendar views.' },
      { icon: History, title: 'Backlog & Sprints', desc: 'Organize project backlogs, run sprints, and allocate story points.' },
      { icon: Eye, title: 'File Hub', desc: 'Store attachments in matter-linked folders with inline PDF and image previews.' },
    ],
  },
  {
    category: 'Team & Collaboration',
    icon: Users,
    features: [
      { icon: UsersRound, title: 'Real-Time Sync', desc: 'See updates, edits, and live cursors from teammates as they happen.' },
      { icon: MessageSquare, title: 'Threaded Comments', desc: 'Discuss tasks inline with markdown comments and mention alerts.' },
      { icon: ShieldCheck, title: 'External Portals', desc: 'Share secure task pipelines and progress boards with clients.' },
    ],
  },
];

const TRUST_BADGES = [
  { icon: Shield, title: 'SOC 2 Type II', desc: 'Certified security controls' },
  { icon: ShieldCheck, title: 'End-to-End Encryption', desc: 'AES-256 state-of-the-art security' },
  { icon: Lock, title: 'RBAC', desc: 'Granular role-based permissions' },
  { icon: Bot, title: 'Privacy First', desc: 'Your workspace data is never used for training' },
];

type MemoryRecallId = 'episodic' | 'semantic' | 'procedural' | 'shared';

const MEMORY_RECALL_LEFT: { id: MemoryRecallId; label: string }[] = [
  { id: 'episodic', label: 'Sprint Analysis' },
  { id: 'semantic', label: 'Workspace Insights' },
];

const MEMORY_RECALL_RIGHT: { id: MemoryRecallId; label: string }[] = [
  { id: 'procedural', label: 'Workflow Triggers' },
  { id: 'shared', label: 'Client Sync' },
];

const MEMORY_RECALL_CONTENT: Record<
  MemoryRecallId,
  { badge: string; quote: string; code: string; logs: string[] }
> = {
  episodic: {
    badge: 'SPRINT ANALYSIS',
    quote: 'Last sprint, your team resolved 42 tickets with high velocity. The bottleneck was client sign-off on step four. AuraTask auto-flagged the delay.',
    code: 'TSK-SP01',
    logs: [
      '[TSK-SP01] Velocity: 42 tickets completed · Peak on Thu',
      '[TSK-SP01] Blocked detected: Client approval stage > 72h',
      '[TSK-SP01] Auto-reallocated resources to QA team',
      '[TSK-SP01] Updated sprint burndown chart'
    ],
  },
  semantic: {
    badge: 'WORKSPACE INSIGHTS',
    quote: 'High priority tasks involving API integrations take 40% longer to resolve. AuraTask suggests assigning senior engineers to upcoming endpoints.',
    code: 'TSK-SE02',
    logs: [
      '[TSK-SE02] Scanned: 180 legacy integration tickets',
      '[TSK-SE02] Avg cycle time: 5.4 days vs 3.1 days standard',
      '[TSK-SE02] Suggested assignees: Sarah L., Marcus K.',
      '[TSK-SE02] Precedence rule loaded: API Gateway Refactor'
    ],
  },
  procedural: {
    badge: 'WORKFLOW TRIGGERS',
    quote: 'When the front-end team completes a review, AuraTask automatically routes the ticket to QA, updates the client portal, and logs active hours.',
    code: 'TSK-PR03',
    logs: [
      '[TSK-PR03] Action: Front-End branch merged to main',
      '[TSK-PR03] Triggered: Task #408 status → Awaiting QA',
      '[TSK-PR03] Notified: QA team slack channel & email',
      '[TSK-PR03] Portal status: Synced in 1.4s'
    ],
  },
  shared: {
    badge: 'CLIENT SYNC',
    quote: 'Keep your clients aligned with real-time progress boards. They see milestones, approved subtasks, and files—without access to your internal logs.',
    code: 'TSK-SH04',
    logs: [
      '[TSK-SH04] Client view generated: Project Alpha Board',
      '[TSK-SH04] Restricted: internal comments and dev tasks',
      '[TSK-SH04] Active guest sessions: 2',
      '[TSK-SH04] Sync completed successfully'
    ],
  },
};

export function LandingPage() {
  const [sandboxTab, setSandboxTab] = useState<'board' | 'chat'>('board');
  const [activeMemoryRecall, setActiveMemoryRecall] = useState<MemoryRecallId>('episodic');
  const [displayedQuote, setDisplayedQuote] = useState('');
  const [displayedLogs, setDisplayedLogs] = useState<string[]>([]);
  const [isRecalling, setIsRecalling] = useState(false);
  const [recallConfidence, setRecallConfidence] = useState(99.4);
  const [scrolled, setScrolled] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);

  const heroRef = useRef<HTMLElement | null>(null);
  const mockupRef = useRef<HTMLDivElement | null>(null);

  // Typewriter effect simulator for cortex section
  useEffect(() => {
    setIsRecalling(true);
    setDisplayedQuote('');
    setDisplayedLogs([]);

    const targetQuote = MEMORY_RECALL_CONTENT[activeMemoryRecall].quote;
    const logs = MEMORY_RECALL_CONTENT[activeMemoryRecall].logs;

    setRecallConfidence(parseFloat((97.8 + Math.random() * 2.1).toFixed(2)));

    let qIdx = 0;
    const quoteTimer = setInterval(() => {
      if (qIdx < targetQuote.length) {
        setDisplayedQuote(targetQuote.slice(0, qIdx + 2));
        qIdx += 2;
      } else {
        clearInterval(quoteTimer);
        setIsRecalling(false);
      }
    }, 12);

    let lIdx = 0;
    const currentLogs: string[] = [];
    const logTimer = setInterval(() => {
      if (lIdx < logs.length) {
        currentLogs.push(logs[lIdx]);
        setDisplayedLogs([...currentLogs]);
        lIdx++;
      } else {
        clearInterval(logTimer);
      }
    }, 100);

    return () => {
      clearInterval(quoteTimer);
      clearInterval(logTimer);
    };
  }, [activeMemoryRecall]);

  // Scroll listener for nav glass shadow
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 50);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  // IntersectionObserver-based scroll reveal
  useEffect(() => {
    const revealElements = document.querySelectorAll('.landingReveal');
    if (revealElements.length === 0) return;

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('revealed');
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.15 }
    );

    revealElements.forEach((el) => observer.observe(el));

    return () => observer.disconnect();
  }, []);

  const handleHeroPointerMove = (e: React.MouseEvent<HTMLElement>) => {
    const hero = heroRef.current;
    if (!hero) return;
    const rect = hero.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * 100;
    const y = ((e.clientY - rect.top) / rect.height) * 100;
    hero.style.setProperty('--hero-x', `${x}%`);
    hero.style.setProperty('--hero-y', `${y}%`);

    if (mockupRef.current) {
      const tiltX = (50 - y) / 20;
      const tiltY = (x - 50) / 24;
      mockupRef.current.style.setProperty('--tilt-x', `${tiltX}deg`);
      mockupRef.current.style.setProperty('--tilt-y', `${tiltY}deg`);
    }
  };

  const resetHeroTilt = () => {
    if (!mockupRef.current) return;
    mockupRef.current.style.setProperty('--tilt-x', '0deg');
    mockupRef.current.style.setProperty('--tilt-y', '0deg');
  };

  return (
    <div className="landingPage marketing-root">
      {/* ── Navigation Header ── */}
      <header className={`landingNav ${scrolled ? 'scrolled' : ''}`}>
        <div className="landingNavContent">
          <Link href="/" className="landingLogo">
            AuraTask
          </Link>
          <nav className="landingNavLinks">
            <a href="#features">Features</a>
            <a href="#onboarding">Workflow</a>
            <a href="#cortex">AI Engine</a>
            <a href="#pricing">Pricing</a>
          </nav>
          <div className="landingNavActions">
            <Link href="/login" className="hero-v2-btn-secondary" style={{ padding: '8px 16px', minHeight: 'unset' }}>
              Sign In
            </Link>
            <Link href="/login" className="hero-v2-btn-primary" style={{ padding: '8px 18px', minHeight: 'unset' }}>
              Get Started <ArrowRight size={14} />
            </Link>
          </div>
        </div>
      </header>

      {/* ── Hero Section (Premium Layout) ── */}
      <section
        ref={heroRef}
        className="hero-v2"
        onMouseMove={handleHeroPointerMove}
        onMouseLeave={resetHeroTilt}
      >
        <div className="hero-v2-bg-gradient" aria-hidden />
        <div className="hero-v2-bg-mesh" aria-hidden />
        <div className="hero-v2-bg-orb hero-v2-bg-orb--1" aria-hidden />
        <div className="hero-v2-bg-orb hero-v2-bg-orb--2" aria-hidden />

        <div className="hero-v2-layout">
          {/* Left Column: Headline */}
          <div className="hero-v2-text">
            <div className="hero-v2-pill">
              <span className="hero-v2-pill-dot" />
              Next-generation real-time task management
            </div>
            <h1 className="hero-v2-headline">
              Work flow at the speed of<br />
              <span className="hero-v2-headline-accent hero-v2-shimmer">thought.</span>
            </h1>
            <p className="hero-v2-sub">
              AuraTask coordinates your projects, teams, and automation pipelines. It structures the backlog, handles handoffs, and uses AI context to keep focus where it matters.
            </p>
            <div className="hero-v2-actions">
              <Link href="/login" className="hero-v2-btn-primary">
                <Sparkles size={16} /> Get Started Free <ArrowRight size={16} />
              </Link>
              <a href="#onboarding" className="hero-v2-btn-secondary">
                <Play size={14} /> View Interactive Sandbox
              </a>
            </div>
            <div className="hero-v2-trust-row">
              <span>Trusted by teams at forward-thinking agencies, engineering groups, and operations teams worldwide.</span>
            </div>
          </div>

          {/* Right Column: Dynamic Mockup */}
          <div className="hero-v2-visual">
            <div ref={mockupRef} className="hero-v2-mockup" aria-label="AuraTask Workspace Preview">
              <div className="hero-v2-mockup-chrome">
                <span className="hero-v2-dot hero-v2-dot--red" />
                <span className="hero-v2-dot hero-v2-dot--yellow" />
                <span className="hero-v2-dot hero-v2-dot--green" />
                <div className="hero-v2-chrome-tabs">
                  <button className="active">AuraTask Board</button>
                  <button>Automations</button>
                </div>
              </div>
              <div className="hero-v2-mockup-body">
                <div className="hero-v2-prompt">
                  <Bot size={14} />
                  Optimize our sprint backlog based on team capacity.
                </div>
                <div className="hero-v2-response">
                  <p>Analyzed active capacity. Reallocated 3 backlog items, scheduled sprint reviews, and drafted daily updates for the product release.</p>
                </div>
                <div className="hero-v2-tasklist">
                  <div className="hero-v2-task hero-v2-task--done">
                    <CheckCircle2 size={15} />
                    <span>API gateway deployment successfully verified</span>
                    <small>#dev</small>
                  </div>
                  <div className="hero-v2-task hero-v2-task--done">
                    <CheckCircle2 size={15} />
                    <span>Sprint Burndown graph updated</span>
                    <small>#sprint</small>
                  </div>
                  <div className="hero-v2-task hero-v2-task--warn">
                    <AlertTriangle size={15} />
                    <span>Resource overload: Sarah has 8 active tickets</span>
                    <small>#urgent</small>
                  </div>
                  <div className="hero-v2-task hero-v2-task--time">
                    <Timer size={15} />
                    <span>Smart automation triggers set to active</span>
                    <small>#pipeline</small>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ── Features Section ── */}
      <section id="features" style={{ padding: '80px 24px', background: 'var(--bg-soft)' }}>
        <div style={{ maxWidth: '1200px', margin: '0 auto' }}>
          <div className="landingReveal" style={{ textAlign: 'center', marginBottom: '60px' }}>
            <h2 style={{ fontSize: '2.4rem', marginBottom: '16px' }}>Built for high-velocity teams</h2>
            <p style={{ color: 'var(--muted)', maxWidth: '600px', margin: '0 auto', fontSize: '1.05rem' }}>
              Say goodbye to manual ticket updates and broken syncs. AuraTask connects your roadmap directly to action.
            </p>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '32px' }}>
            {FEATURES.map((cat, i) => {
              const Icon = cat.icon;
              return (
                <div key={i} className={`glass-panel landingReveal delay-${i + 1}`} style={{ padding: '32px', display: 'flex', flexDirection: 'column', gap: '24px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                    <div style={{ padding: '10px', borderRadius: '8px', background: 'var(--brand-soft)', color: 'var(--brand-dark)' }}>
                      <Icon size={24} />
                    </div>
                    <h3 style={{ fontSize: '1.4rem' }}>{cat.category}</h3>
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                    {cat.features.map((feat, fi) => {
                      const FeatIcon = feat.icon;
                      return (
                        <div key={fi} style={{ display: 'flex', gap: '12px' }}>
                          <FeatIcon size={16} style={{ color: 'var(--accent)', marginTop: '3px', flexShrink: 0 }} />
                          <div>
                            <strong style={{ display: 'block', fontSize: '0.95rem', marginBottom: '2px' }}>{feat.title}</strong>
                            <span style={{ fontSize: '0.88rem', color: 'var(--muted)', lineHeight: 1.4 }}>{feat.desc}</span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* ── Cortex Cognitive AI Engine ── */}
      <section id="cortex" style={{ padding: '100px 24px', position: 'relative', overflow: 'hidden' }}>
        <div style={{ maxWidth: '1200px', margin: '0 auto' }}>
          <div className="landingReveal" style={{ textAlign: 'center', marginBottom: '60px' }}>
            <h2 style={{ fontSize: '2.4rem', marginBottom: '16px' }}>The Context Engine</h2>
            <p style={{ color: 'var(--muted)', maxWidth: '600px', margin: '0 auto', fontSize: '1.05rem' }}>
              Unlike generic boards, AuraTask indexes your team history, velocity metrics, comment threads, and files to predict friction before it stalls development.
            </p>
          </div>

          <div className="cortexGrid">
            {/* Left Controls */}
            <div className="cortexNav">
              {MEMORY_RECALL_LEFT.map(item => (
                <button
                  key={item.id}
                  type="button"
                  className={activeMemoryRecall === item.id ? 'active' : ''}
                  onClick={() => setActiveMemoryRecall(item.id)}
                >
                  {item.label}
                </button>
              ))}
            </div>

            {/* Central Recall Visual Display */}
            <div className="cortexDisplay glass-panel">
              <div className="cortexDisplayHeader">
                <span className="cortexDisplayBadge">{MEMORY_RECALL_CONTENT[activeMemoryRecall].badge}</span>
                <span className="cortexDisplayConfidence">CONFIDENCE {recallConfidence}%</span>
              </div>
              <div className="cortexDisplayQuote">
                <p>{displayedQuote}</p>
                {isRecalling && <span className="typewriterCursor" />}
              </div>
              <div className="cortexDisplayLogs">
                {displayedLogs.map((log, li) => (
                  <div key={li} className="cortexDisplayLogLine">{log}</div>
                ))}
              </div>
            </div>

            {/* Right Controls */}
            <div className="cortexNav">
              {MEMORY_RECALL_RIGHT.map(item => (
                <button
                  key={item.id}
                  type="button"
                  className={activeMemoryRecall === item.id ? 'active' : ''}
                  onClick={() => setActiveMemoryRecall(item.id)}
                >
                  {item.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* ── Interactive Demo Sandbox ── */}
      <section id="onboarding" style={{ padding: '80px 24px', background: 'var(--bg-soft)' }}>
        <div style={{ maxWidth: '1000px', margin: '0 auto' }}>
          <div className="landingReveal" style={{ textAlign: 'center', marginBottom: '50px' }}>
            <h2 style={{ fontSize: '2.4rem', marginBottom: '16px' }}>Interactive Sandbox</h2>
            <p style={{ color: 'var(--muted)' }}>Try the AuraTask views below.</p>
          </div>

          <div className="glass-panel landingReveal" style={{ overflow: 'hidden' }}>
            <div className="sandboxTabs">
              <button className={sandboxTab === 'board' ? 'active' : ''} onClick={() => setSandboxTab('board')}>
                Kanban View
              </button>
              <button className={sandboxTab === 'chat' ? 'active' : ''} onClick={() => setSandboxTab('chat')}>
                AI Copilot Chat
              </button>
            </div>

            <div style={{ padding: '24px', background: '#1a1614' }}>
              {sandboxTab === 'board' ? (
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '16px', minHeight: '280px' }}>
                  {/* To Do */}
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                    <div style={{ fontSize: '12px', fontWeight: 700, color: 'var(--muted)', textTransform: 'uppercase', letterSpacing: '0.5px' }}>To Do</div>
                    <div className="glass-panel" style={{ padding: '14px', background: 'rgba(255,255,255,0.02)' }}>
                      <strong style={{ display: 'block', fontSize: '13px', marginBottom: '6px' }}>Implement SSO Authentication</strong>
                      <span className="badge badge-high">High Priority</span>
                    </div>
                  </div>
                  {/* In Progress */}
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                    <div style={{ fontSize: '12px', fontWeight: 700, color: 'var(--muted)', textTransform: 'uppercase', letterSpacing: '0.5px' }}>In Progress</div>
                    <div className="glass-panel" style={{ padding: '14px', background: 'rgba(255,255,255,0.02)' }}>
                      <strong style={{ display: 'block', fontSize: '13px', marginBottom: '6px' }}>Refactor Database Indexes</strong>
                      <span className="badge badge-medium">Medium</span>
                    </div>
                  </div>
                  {/* Completed */}
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                    <div style={{ fontSize: '12px', fontWeight: 700, color: 'var(--muted)', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Completed</div>
                    <div className="glass-panel" style={{ padding: '14px', background: 'rgba(255,255,255,0.02)' }}>
                      <strong style={{ display: 'block', fontSize: '13px', marginBottom: '6px' }}>Setup CI/CD pipeline</strong>
                      <span className="badge badge-low">Low</span>
                    </div>
                  </div>
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', minHeight: '280px' }}>
                  <div style={{ alignSelf: 'flex-start', background: 'rgba(255,255,255,0.04)', padding: '10px 14px', borderRadius: '8px 8px 8px 0', fontSize: '13px', maxWidth: '80%' }}>
                    👋 Hi! I can help you draft tickets, analyze project metrics, or summarize slack/comment threads. What should we do next?
                  </div>
                  <div style={{ alignSelf: 'flex-end', background: 'var(--brand)', padding: '10px 14px', borderRadius: '8px 8px 0 8px', fontSize: '13px', maxWidth: '80%', color: '#fff' }}>
                    Draft a ticket to refactor the landing page styles.
                  </div>
                  <div style={{ alignSelf: 'flex-start', background: 'rgba(255,255,255,0.04)', padding: '10px 14px', borderRadius: '8px 8px 8px 0', fontSize: '13px', maxWidth: '80%' }}>
                    Done! Here is a drafted ticket:
                    <div className="glass-panel" style={{ padding: '10px', marginTop: '8px', background: 'rgba(0,0,0,0.2)', fontSize: '12px' }}>
                      <strong>Title:</strong> Refactor Landing Page Styles<br />
                      <strong>Description:</strong> Migrate local CSS classes to global design system tokens to ensure theme consistency across client screens.<br />
                      <strong>Priority:</strong> Medium
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* ── Security Trust Section ── */}
      <section id="trust" style={{ padding: '80px 24px', borderTop: '1px solid var(--line)' }}>
        <div style={{ maxWidth: '1200px', margin: '0 auto' }}>
          <div className="landingReveal" style={{ textAlign: 'center', marginBottom: '50px' }}>
            <h2 style={{ fontSize: '2.4rem', marginBottom: '16px' }}>Enterprise-Grade Security</h2>
            <p style={{ color: 'var(--muted)' }}>Rest assured that your data is safe and fully isolated.</p>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '24px' }}>
            {TRUST_BADGES.map((badge, bi) => {
              const BadgeIcon = badge.icon;
              return (
                <div key={bi} className="glass-panel landingReveal" style={{ padding: '24px', textAlign: 'center', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '12px' }}>
                  <div style={{ color: 'var(--brand-dark)', padding: '10px', background: 'var(--brand-soft)', borderRadius: '50%' }}>
                    <BadgeIcon size={24} />
                  </div>
                  <strong style={{ fontSize: '1.1rem' }}>{badge.title}</strong>
                  <span style={{ fontSize: '0.88rem', color: 'var(--muted)', lineHeight: 1.4 }}>{badge.desc}</span>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* ── Pricing Section ── */}
      <section id="pricing" style={{ padding: '80px 24px', background: 'var(--bg-soft)', borderTop: '1px solid var(--line)' }}>
        <div style={{ maxWidth: '1000px', margin: '0 auto' }}>
          <div className="landingReveal" style={{ textAlign: 'center', marginBottom: '50px' }}>
            <h2 style={{ fontSize: '2.4rem', marginBottom: '16px' }}>Simple, transparent pricing</h2>
            <p style={{ color: 'var(--muted)' }}>Plans scaled to match your team growth.</p>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '32px' }}>
            {/* Free Tier */}
            <div className="glass-panel landingReveal delay-1" style={{ padding: '32px', display: 'flex', flexDirection: 'column', gap: '20px' }}>
              <div>
                <strong style={{ fontSize: '1.4rem' }}>Starter</strong>
                <div style={{ fontSize: '2rem', fontWeight: 700, margin: '12px 0 4px' }}>$0</div>
                <span style={{ fontSize: '12px', color: 'var(--muted)' }}>Free forever for up to 3 users</span>
              </div>
              <ul style={{ listStyle: 'none', display: 'flex', flexDirection: 'column', gap: '10px', fontSize: '13px', color: 'var(--muted)' }}>
                <li><Check size={14} style={{ color: 'var(--brand-dark)', marginRight: '6px' }} /> Kanban and List views</li>
                <li><Check size={14} style={{ color: 'var(--brand-dark)', marginRight: '6px' }} /> Basic Task automation</li>
                <li><Check size={14} style={{ color: 'var(--brand-dark)', marginRight: '6px' }} /> 1 GB storage limit</li>
              </ul>
              <Link href="/login" className="hero-v2-btn-secondary" style={{ marginTop: 'auto', textAlign: 'center' }}>
                Sign Up Free
              </Link>
            </div>

            {/* Pro Tier */}
            <div className="glass-panel landingReveal delay-2" style={{ padding: '32px', display: 'flex', flexDirection: 'column', gap: '20px', borderColor: 'var(--brand)', boxShadow: '0 0 20px var(--brand-glow)' }}>
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <strong style={{ fontSize: '1.4rem' }}>Team Pro</strong>
                  <span className="badge badge-medium" style={{ textTransform: 'uppercase' }}>Popular</span>
                </div>
                <div style={{ fontSize: '2rem', fontWeight: 700, margin: '12px 0 4px' }}>$12<span style={{ fontSize: '14px', fontWeight: 400 }}>/user/mo</span></div>
                <span style={{ fontSize: '12px', color: 'var(--muted)' }}>Billed annually ($10 billed monthly)</span>
              </div>
              <ul style={{ listStyle: 'none', display: 'flex', flexDirection: 'column', gap: '10px', fontSize: '13px', color: 'var(--muted)' }}>
                <li><Check size={14} style={{ color: 'var(--brand-dark)', marginRight: '6px' }} /> Unlimited tasks and Views</li>
                <li><Check size={14} style={{ color: 'var(--brand-dark)', marginRight: '6px' }} /> Full Workspace AI Copilot</li>
                <li><Check size={14} style={{ color: 'var(--brand-dark)', marginRight: '6px' }} /> Custom triggers and webhooks</li>
                <li><Check size={14} style={{ color: 'var(--brand-dark)', marginRight: '6px' }} /> 50 GB storage capacity</li>
              </ul>
              <Link href="/login" className="hero-v2-btn-primary" style={{ marginTop: 'auto', textAlign: 'center' }}>
                Get Started Pro
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* ── Footer ── */}
      <footer style={{ padding: '40px 24px', borderTop: '1px solid var(--line)', background: '#0f0d0b', fontSize: '13px', color: 'var(--muted)' }}>
        <div style={{ maxWidth: '1200px', margin: '0 auto', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '20px' }}>
          <span>&copy; {new Date().getFullYear()} AuraTask. All rights reserved.</span>
          <div style={{ display: 'flex', gap: '20px' }}>
            <a href="https://github.com" target="_blank" rel="noopener noreferrer" style={{ color: 'inherit' }}>
              <Github size={18} />
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}
