import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, Route, Routes, useNavigate } from 'react-router-dom';
import {
  ArrowDown, ArrowLeft, ArrowRight, ArrowUp, ArrowUpRight, Award, BookOpen, BriefcaseBusiness,
  Check, ChevronDown, ChevronRight, Code2, Cpu, ExternalLink, FileText, Github, Globe,
  Instagram, LayoutDashboard, Linkedin, LoaderCircle, LockKeyhole, Mail, Menu, Moon,
  Pencil, Plus, Search, Send, Settings, ShieldCheck, Sparkles, Sun, Trash2, Upload,
  X, Zap, Download, FolderKanban, MessageSquare, GraduationCap, UserRound, Wrench,
} from 'lucide-react';
import { DEFAULT_CONTENT, EMPTY_PROJECT, slugify } from './lib/defaults';
import { isSupabaseConfigured, supabase, uploadPublicFile } from './lib/supabase';

const cx = (...values) => values.filter(Boolean).join(' ');
const asArray = (value) => Array.isArray(value) ? value : [];
const formatDate = (value) => {
  if (!value) return '';
  const date = new Date(`${value}T00:00:00`);
  return Number.isNaN(date.getTime()) ? value : date.toLocaleDateString(undefined, { month: 'short', year: 'numeric' });
};

function IconButton({ children, className = '', ...props }) {
  return <button className={cx('icon-button', className)} {...props}>{children}</button>;
}
function PrimaryButton({ children, className = '', ...props }) {
  return <button className={cx('button button-primary', className)} {...props}>{children}</button>;
}
function SecondaryButton({ children, className = '', ...props }) {
  return <button className={cx('button button-secondary', className)} {...props}>{children}</button>;
}
function SectionHeading({ eyebrow, title, description, action }) {
  return <div className="section-heading">
    <div><span className="eyebrow">{eyebrow}</span><h2>{title}</h2>{description && <p>{description}</p>}</div>
    {action}
  </div>;
}
function EmptyState({ icon: Icon = FolderKanban, title, description, compact = false }) {
  return <div className={cx('empty-state', compact && 'empty-state-compact')}><span className="empty-icon"><Icon size={21} /></span><strong>{title}</strong><p>{description}</p></div>;
}
function Notice({ children, type = 'info' }) { return <div className={`notice notice-${type}`}>{children}</div>; }

export default function App() {
  const [content, setContent] = useState(DEFAULT_CONTENT);
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState(null);

  const notify = useCallback((message, type = 'success') => {
    setToast({ message, type });
    window.clearTimeout(window.__portfolioToastTimer);
    window.__portfolioToastTimer = window.setTimeout(() => setToast(null), 3200);
  }, []);

  const refresh = useCallback(async () => {
    if (!supabase) { setLoading(false); return; }
    setLoading(true);
    try {
      const [{ data: contentRow, error: contentError }, { data: projectRows, error: projectError }] = await Promise.all([
        supabase.from('portfolio_content').select('data').eq('id', 1).maybeSingle(),
        supabase.from('projects').select('*').order('sort_order', { ascending: true }).order('created_at', { ascending: false }),
      ]);
      if (contentError) throw contentError;
      if (projectError) throw projectError;
      setContent(contentRow?.data ? { ...DEFAULT_CONTENT, ...contentRow.data, profile: { ...DEFAULT_CONTENT.profile, ...(contentRow.data.profile || {}) }, home: { ...DEFAULT_CONTENT.home, ...(contentRow.data.home || {}) }, sections: { ...DEFAULT_CONTENT.sections, ...(contentRow.data.sections || {}) } } : DEFAULT_CONTENT);
      setProjects(projectRows || []);
    } catch (error) {
      console.error('Portfolio data could not be loaded:', error);
      notify('Could not load saved content. Check your Supabase setup.', 'error');
    } finally { setLoading(false); }
  }, [notify]);

  useEffect(() => { refresh(); }, [refresh]);
  useEffect(() => {
    document.documentElement.dataset.theme = content.theme === 'dark' ? 'dark' : 'light';
    document.documentElement.style.colorScheme = content.theme === 'dark' ? 'dark' : 'light';
  }, [content.theme]);

  return <>
    <Routes>
      <Route path="/" element={<Portfolio content={content} projects={projects.filter((p) => p.status === 'published')} loading={loading} onNotify={notify} />} />
      <Route path="/admin/login" element={<AdminLogin onNotify={notify} />} />
      <Route path="/admin/*" element={<AdminDashboard content={content} setContent={setContent} projects={projects} refresh={refresh} onNotify={notify} />} />
      <Route path="*" element={<Portfolio content={content} projects={projects.filter((p) => p.status === 'published')} loading={loading} onNotify={notify} />} />
    </Routes>
    {toast && <div className={`toast toast-${toast.type}`} role="status"><span>{toast.type === 'success' ? <Check size={16} /> : <X size={16} />}</span>{toast.message}</div>}
  </>;
}

function Portfolio({ content, projects, loading, onNotify }) {
  const [theme, setTheme] = useState(content.theme || 'light');
  useEffect(() => setTheme(content.theme || 'light'), [content.theme]);
  const [mobileMenu, setMobileMenu] = useState(false);
  const [selectedProject, setSelectedProject] = useState(null);
  const profile = content.profile || DEFAULT_CONTENT.profile;
  const sections = content.sections || DEFAULT_CONTENT.sections;
  const featured = projects.filter((p) => p.featured).slice(0, 3);
  const showcase = featured.length ? featured : projects.slice(0, 3);
  const nav = [
    ['About', 'about', sections.about], ['Projects', 'projects', sections.projects], ['Skills', 'skills', sections.skills],
    ['Experience', 'experience', sections.experience || sections.achievements], ['Certifications', 'certifications', sections.certifications], ['Contact', 'contact', sections.contact],
  ].filter((item) => item[2]);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    document.documentElement.style.colorScheme = theme;
  }, [theme]);

  const toggleTheme = () => {
    const next = theme === 'dark' ? 'light' : 'dark';
    setTheme(next);
    // The visitor toggle is local; administrators can set the default in Settings.
    onNotify(`Switched to ${next} mode`);
  };

  return <div className="site-shell">
    <header className="site-header">
      <a className="brand" href="#home" aria-label="Go to homepage"><span className="brand-mark">
  <img src="/logo.png" alt="logo" />
</span><span>{profile.name || 'Portfolio'}<small>COMPUTER ENGINEERING</small></span></a>
      <nav className={cx('main-nav', mobileMenu && 'main-nav-open')} aria-label="Main navigation">
        {nav.map(([label, id]) => <a key={id} href={`#${id}`} onClick={() => setMobileMenu(false)}>{label}</a>)}
        <button className="nav-theme-mobile" onClick={toggleTheme}>{theme === 'dark' ? <Sun size={16} /> : <Moon size={16} />} Theme</button>
      </nav>
      <div className="header-actions">
        <button className="theme-toggle" onClick={toggleTheme} aria-label="Toggle color theme">{theme === 'dark' ? <Sun size={17} /> : <Moon size={17} />}</button>
        {profile.resume_url && <a className="header-resume" href={profile.resume_url} target="_blank" rel="noreferrer">Resume <ArrowUpRight size={14} /></a>}
        <button className="mobile-menu-button" onClick={() => setMobileMenu((value) => !value)} aria-label="Toggle navigation">{mobileMenu ? <X /> : <Menu />}</button>
      </div>
    </header>

    <main>
      <section className="hero-section" id="home">
        <div className="hero-grid-mark" aria-hidden="true"></div>
        <div className="hero-copy">
          <div className="hero-kicker"><span className="status-dot"></span>{content.home?.eyebrow || DEFAULT_CONTENT.home.eyebrow}</div>
          <h1>{content.home?.title_line_1 || 'Engineering ideas.'}<br /><em>{content.home?.title_line_2 || 'Building what’s next.'}</em></h1>
          <p className="hero-description">{content.home?.subtitle || DEFAULT_CONTENT.home.subtitle}</p>
          <div className="hero-actions"><a className="button button-primary" href="#projects">Explore my work <ArrowRight size={16} /></a><a className="button button-text" href="#contact">Let’s connect <ArrowUpRight size={16} /></a></div>
          <div className="hero-meta"><span><span className="meta-line"></span>{profile.location || 'Based in the Philippines'}</span><span>OPEN TO LEARNING & COLLABORATION</span></div>
        </div>
        <div className="hero-visual">
          <div className="hero-orbit orbit-one"></div><div className="hero-orbit orbit-two"></div>
          <div className="hero-visual-core">{profile.avatar_url ? <img src={profile.avatar_url} alt={`${profile.name} profile`} /> : <div className="avatar-placeholder"><Cpu size={62} strokeWidth={1.1} /><span>BUILD · TEST · ITERATE</span></div>}</div>
          <div className="floating-chip chip-code"><Code2 size={15} /><span>SOFTWARE</span></div>
          <div className="floating-chip chip-circuit"><Cpu size={15} /><span>HARDWARE</span></div>
          <div className="visual-index">01 <span>/</span> 04</div>
          <div className="visual-caption">CURIOSITY<br />INTO CREATION</div>
        </div>
        <a className="scroll-cue" href="#about"><span>SCROLL TO EXPLORE</span><ArrowDown size={15} /></a>
      </section>

      <section className="intro-strip"><div className="strip-label">A LITTLE ABOUT MY WORK</div><p>{profile.headline || DEFAULT_CONTENT.profile.headline}</p><span className="strip-spark"><Sparkles size={19} /></span></section>

      {sections.projects && <section className="content-section projects-section" id="projects">
        <SectionHeading eyebrow="SELECTED WORK" title="Projects that make ideas tangible." description="A look at the systems, applications, and experiments I have worked on." action={<a href="#all-projects" className="text-link">Browse projects <ArrowUpRight size={15} /></a>} />
        {loading ? <div className="loading-inline"><LoaderCircle className="spin" size={19} /> Loading projects</div> : showcase.length ? <div className="featured-grid">
          {showcase.map((project, index) => <ProjectCard key={project.id} project={project} index={index} onClick={() => setSelectedProject(project)} />)}
        </div> : <EmptyState title="Your projects will live here." description="Publish your first project from the admin dashboard to start building your portfolio." />}
        {projects.length > 0 && <div id="all-projects"><ProjectBrowser projects={projects} categories={content.categories || []} onOpen={setSelectedProject} /></div>}
      </section>}

      {sections.about && <section className="content-section about-section" id="about">
        <div className="about-visual"><div className="about-photo-frame">{profile.avatar_url ? <img src={profile.avatar_url} alt={profile.name} /> : <div className="about-placeholder"><Cpu size={54} /><span>ENGINEERING<br />MINDSET</span></div>}<div className="frame-corner frame-corner-a"></div><div className="frame-corner frame-corner-b"></div></div><div className="about-side-note">{profile.institution || 'Curiosity-led learning'}<span>— CURRENT CHAPTER</span></div></div>
        <div className="about-copy"><span className="eyebrow">BEHIND THE BUILDS</span><h2>Hi, I’m <em>{profile.name || 'Your Name'}.</em></h2><p className="about-title">{profile.title || 'Computer Engineering Student'}</p><p>{profile.introduction || DEFAULT_CONTENT.profile.introduction}</p><div className="about-facts"><div><span>EDUCATION</span><strong>{profile.education || 'Computer Engineering'}</strong></div><div><span>INSTITUTION</span><strong>{profile.institution || 'Add your university'}{profile.year_level ? ` · ${profile.year_level}` : ''}</strong></div><div><span>FOCUS AREAS</span><strong>{profile.interests || 'Software · Hardware · Systems'}</strong></div></div>{profile.career_goal && <p className="career-goal">{profile.career_goal}</p>}{profile.resume_url && <a href={profile.resume_url} target="_blank" rel="noreferrer" className="text-link">View résumé <ArrowUpRight size={15} /></a>}</div>
      </section>}

      {sections.skills && <section className="content-section skills-section" id="skills">
        <SectionHeading eyebrow="TOOLS & TECHNOLOGIES" title="A growing technical toolkit." description="Technologies and tools I use, explore, and continue to learn." />
        {asArray(content.skills).length ? <div className="skills-grid">{groupSkills(content.skills).map(([category, items]) => <div className="skill-card" key={category}><div className="skill-card-head"><span className="skill-card-icon"><Code2 size={17} /></span><span>{category}</span><small>{String(items.length).padStart(2, '0')}</small></div><div className="skill-tags">{items.map((item) => <span className="skill-tag" key={item.id || item.name}>{item.name}{item.level && item.level !== '—' && <small>{item.level}</small>}</span>)}</div></div>)}</div> : <EmptyState icon={Wrench} title="Skills are on the way." description="Add technologies and tools through the dashboard." />}
      </section>}

      {(sections.experience || sections.achievements) && <section className="content-section journey-section" id="experience">
        <SectionHeading eyebrow="THE JOURNEY SO FAR" title="Learning by doing." description="Experiences, milestones, and moments that continue to shape my work." />
        <div className="journey-columns">
          <div><h3 className="subsection-title"><BriefcaseBusiness size={17} /> Experience</h3>{asArray(content.experiences).length ? <div className="timeline">{content.experiences.map((item) => <TimelineItem key={item.id || item.role} item={item} />)}</div> : <p className="muted-note">Experience entries can be added from the admin dashboard.</p>}</div>
          {sections.achievements && <div><h3 className="subsection-title"><Award size={17} /> Milestones</h3>{asArray(content.achievements).length ? <div className="milestone-list">{content.achievements.map((item) => <div className="milestone" key={item.id || item.title}><span className="milestone-icon"><Award size={17} /></span><div><strong>{item.title}</strong><span>{item.organization}{item.date ? ` · ${formatDate(item.date)}` : ''}</span>{item.description && <p>{item.description}</p>}</div></div>)}</div> : <p className="muted-note">Add awards, research presentations, and other milestones when you are ready.</p>}</div>}
        </div>
      </section>}

      {sections.certifications && <section className="content-section certification-section" id="certifications"><SectionHeading eyebrow="CONTINUOUS LEARNING" title="Certifications & credentials." description="Courses, certificates, and learning milestones." />{asArray(content.certifications).length ? <div className="cert-grid">{content.certifications.map((cert) => <div className="cert-card" key={cert.id || cert.title}><span className="cert-icon"><Award size={19} /></span><div><strong>{cert.title}</strong><span>{cert.issuer}{cert.date ? ` · ${formatDate(cert.date)}` : ''}</span></div>{(cert.file_url || cert.url) && <a href={cert.file_url || cert.url} target="_blank" rel="noreferrer" aria-label={`View ${cert.title}`}><ArrowUpRight size={16} /></a>}</div>)}</div> : <EmptyState icon={Award} title="Credentials coming soon." description="Showcase certificates and verified training here." compact />}</section>}

      {sections.contact && <section className="contact-section" id="contact"><div className="contact-decoration"><span>LET’S MAKE</span><span>THINGS</span><span>HAPPEN<span className="pink-dot">.</span></span></div><div className="contact-content"><span className="eyebrow">HAVE A PROJECT OR AN IDEA?</span><h2>Let’s build<br /><em>something useful.</em></h2><p>Have a question, collaboration in mind, or simply want to connect? Send a message.</p><ContactForm email={profile.email} onNotify={onNotify} /><div className="social-links">{profile.github && <a href={profile.github} target="_blank" rel="noreferrer"><Github size={16} /> GitHub <ArrowUpRight size={13} /></a>}{profile.linkedin && <a href={profile.linkedin} target="_blank" rel="noreferrer"><Linkedin size={16} /> LinkedIn <ArrowUpRight size={13} /></a>}{profile.facebook && <a href={profile.facebook} target="_blank" rel="noreferrer"><Globe size={16} /> Facebook <ArrowUpRight size={13} /></a>}{profile.website && <a href={profile.website} target="_blank" rel="noreferrer"><ExternalLink size={16} /> Website <ArrowUpRight size={13} /></a>}</div></div></section>}
    </main>

    <footer className="site-footer"><a className="brand footer-brand" href="#home"><span className="brand-mark">{(profile.name || 'C').trim().slice(0, 1).toUpperCase()}</span><span>{profile.name || 'Portfolio'}<small>COMPUTER ENGINEERING</small></span></a><span>Designed to document curiosity, process, and progress.</span><span>© {new Date().getFullYear()} {profile.name || 'Portfolio'}</span></footer>
    {selectedProject && <ProjectModal project={selectedProject} onClose={() => setSelectedProject(null)} />}
  </div>;
}

function ProjectBrowser({ projects, categories, onOpen }) {
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('All');
  const [sort, setSort] = useState('custom');
  const allCategories = ['All', ...new Set([...categories, ...projects.map((p) => p.category).filter(Boolean)])];
  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    const filtered = projects.filter((project) => {
      const matchesCategory = category === 'All' || project.category === category;
      const searchable = `${project.title || ''} ${project.summary || ''} ${project.description || ''} ${project.category || ''} ${(project.technologies || []).join(' ')}`.toLowerCase();
      return matchesCategory && (!q || searchable.includes(q));
    });
    return filtered.sort((a, b) => {
      if (sort === 'featured') return Number(b.featured) - Number(a.featured);
      if (sort === 'custom') return (a.sort_order ?? 0) - (b.sort_order ?? 0);
      const aDate = new Date(a.completed_at || a.created_at || 0).getTime();
      const bDate = new Date(b.completed_at || b.created_at || 0).getTime();
      return sort === 'oldest' ? aDate - bDate : bDate - aDate;
    });
  }, [projects, category, query, sort]);
  return <div className="project-browser">
    <div className="browser-heading"><div><span className="eyebrow">THE PROJECT ARCHIVE</span><h3>Explore the full library.</h3><p>Filter by category or search for a specific tool, technology, or project.</p></div><span className="browser-count"><strong>{visible.length.toString().padStart(2, '0')}</strong> / {projects.length.toString().padStart(2, '0')} PROJECTS</span></div>
    <div className="browser-controls"><div className="browser-search"><Search size={15} /><input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search projects or technologies" aria-label="Search projects" /></div><label className="browser-sort"><span>SORT BY</span><select value={sort} onChange={(e) => setSort(e.target.value)}><option value="custom">Custom order</option><option value="newest">Newest first</option><option value="oldest">Oldest first</option><option value="featured">Featured first</option></select><ChevronDown size={13} /></label></div>
    <div className="browser-categories">{allCategories.map((item) => <button key={item} className={category === item ? 'active' : ''} onClick={() => setCategory(item)}>{item}</button>)}</div>
    {visible.length ? <div className="project-browser-grid">{visible.map((project, index) => <button className="archive-project-card" key={project.id} onClick={() => onOpen(project)}><div className="archive-project-image">{project.cover_url ? <img src={project.cover_url} alt={project.title} loading="lazy" /> : <div><Cpu size={27} /><span>{project.category}</span></div>}<span><ArrowUpRight size={17} /></span></div><div className="project-card-meta"><span>{project.category}</span><span>{formatDate(project.completed_at) || (project.featured ? 'FEATURED' : 'PROJECT')}</span></div><h4>{project.title}</h4><p>{project.summary || project.description || 'Open to explore the details of this project.'}</p><div className="project-technologies">{asArray(project.technologies).slice(0, 3).map((tag) => <span key={tag}>{tag}</span>)}</div></button>)}</div> : <EmptyState title="No projects found." description="Try a different search term or choose another category." compact />}
  </div>;
}

function ProjectCard({ project, index, onClick }) {
  return <button className={`project-card project-card-${index + 1}`} onClick={onClick}>
    <div className="project-image">{project.cover_url ? <img src={project.cover_url} alt={project.title} loading="lazy" /> : <div className="project-image-placeholder"><Cpu size={36} /><span>{project.category || 'PROJECT'}</span></div>}<span className="project-open"><ArrowUpRight size={18} /></span><span className="project-number">{String(index + 1).padStart(2, '0')}</span></div>
    <div className="project-card-meta"><span>{project.category || 'PROJECT'}</span><span>{formatDate(project.completed_at) || 'SELECTED WORK'}</span></div><h3>{project.title}</h3><p>{project.summary || project.description || 'Explore the process and outcomes behind this project.'}</p><div className="project-technologies">{asArray(project.technologies).slice(0, 4).map((tag) => <span key={tag}>{tag}</span>)}</div>
  </button>;
}

function ProjectModal({ project, onClose }) {
  useEffect(() => {
    const onKey = (event) => { if (event.key === 'Escape') onClose(); };
    window.addEventListener('keydown', onKey); document.body.classList.add('modal-open');
    return () => { window.removeEventListener('keydown', onKey); document.body.classList.remove('modal-open'); };
  }, [onClose]);
  const details = project.details || {};
  const detailSections = [['Problem', details.problem], ['Objectives', details.objectives], ['Features', details.features], ['Hardware', details.hardware], ['Software', details.software], ['My role', details.role], ['Development process', details.process], ['Challenges', details.challenges], ['Results', details.results]].filter(([, value]) => value);
  return <div className="modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}><article className="project-modal" role="dialog" aria-modal="true" aria-label={`${project.title} details`}><div className="modal-topline"><span className="eyebrow">PROJECT DETAILS</span><IconButton onClick={onClose} aria-label="Close project details"><X size={19} /></IconButton></div>{project.cover_url && <img className="modal-cover" src={project.cover_url} alt={project.title} />}<div className="modal-body"><div className="project-card-meta"><span>{project.category}</span><span>{formatDate(project.completed_at)}</span></div><h2>{project.title}</h2><p className="modal-description">{project.description || project.summary}</p>{asArray(project.technologies).length > 0 && <div className="project-technologies modal-tags">{project.technologies.map((tag) => <span key={tag}>{tag}</span>)}</div>}{detailSections.map(([label, value]) => <div className="detail-block" key={label}><h4>{label}</h4><p>{value}</p></div>)}{asArray(project.gallery_urls).length > 0 && <div className="modal-gallery">{project.gallery_urls.map((url, index) => <img src={url} alt={`${project.title} screenshot ${index + 1}`} key={url} loading="lazy" />)}</div>}<div className="modal-links">{project.github_url && <a href={project.github_url} target="_blank" rel="noreferrer"><Github size={16} /> Repository <ArrowUpRight size={13} /></a>}{project.demo_url && <a href={project.demo_url} target="_blank" rel="noreferrer"><Globe size={16} /> Live demo <ArrowUpRight size={13} /></a>}{project.documentation_url && <a href={project.documentation_url} target="_blank" rel="noreferrer"><FileText size={16} /> Documentation <ArrowUpRight size={13} /></a>}</div></div></article></div>;
}

function TimelineItem({ item }) {
  return <div className="timeline-item"><span className="timeline-dot"></span><div className="timeline-date">{formatDate(item.start_date) || item.period || ''}{item.end_date ? ` — ${formatDate(item.end_date)}` : item.current ? ' — PRESENT' : ''}</div><strong>{item.role || item.title}</strong><span className="timeline-org">{item.organization || item.company}</span>{item.description && <p>{item.description}</p>}</div>;
}

function groupSkills(skills) {
  const grouped = new Map();
  skills.forEach((skill) => {
    const category = skill.category || 'Other Skills';
    if (!grouped.has(category)) grouped.set(category, []);
    grouped.get(category).push(skill);
  });
  return [...grouped.entries()];
}

function ContactForm({ email, onNotify }) {
  const [form, setForm] = useState({ name: '', email: '', subject: '', message: '', company: '' });
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);
  const update = (key, value) => setForm((old) => ({ ...old, [key]: value }));
  const submit = async (event) => {
    event.preventDefault();
    if (form.company) return; // honeypot field
    if (!form.name.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email) || !form.message.trim()) {
      onNotify('Please complete your name, valid email, and message.', 'error'); return;
    }
    if (!supabase) { onNotify('Contact form needs a Supabase connection. Please use the email link instead.', 'error'); return; }
    setSending(true);
    try {
      const { error } = await supabase.from('contact_messages').insert({ name: form.name.trim(), email: form.email.trim(), subject: form.subject.trim(), message: form.message.trim() });
      if (error) throw error;
      setSent(true); setForm({ name: '', email: '', subject: '', message: '', company: '' });
      onNotify('Your message has been sent. Thank you!');
    } catch (error) { onNotify(error.message || 'Could not send your message. Please try again.', 'error'); }
    finally { setSending(false); }
  };
  return <form className="contact-form" onSubmit={submit}>
    {sent ? <div className="form-success"><span><Check size={19} /></span><strong>Message sent successfully.</strong><p>Thanks for reaching out. I’ll get back to you soon.</p><button type="button" className="text-link" onClick={() => setSent(false)}>Send another message</button></div> : <>
      <div className="form-row"><label>Your name<input value={form.name} onChange={(e) => update('name', e.target.value)} placeholder="Marygrace Piattos" required /></label><label>Email address<input type="email" value={form.email} onChange={(e) => update('email', e.target.value)} placeholder="marygracepiattos@email.com" required /></label></div>
      <label>Subject <span className="optional-label">OPTIONAL</span><input value={form.subject} onChange={(e) => update('subject', e.target.value)} placeholder="What would you like to discuss?" /></label>
      <label>Message<textarea value={form.message} onChange={(e) => update('message', e.target.value)} placeholder="Tell me a little about it..." rows="4" required /></label>
      <input className="honeypot" tabIndex="-1" autoComplete="off" aria-hidden="true" value={form.company} onChange={(e) => update('company', e.target.value)} />
      <div className="contact-submit-row"><button type="submit" className="button button-primary" disabled={sending}>{sending ? <LoaderCircle className="spin" size={16} /> : <Send size={15} />} Send message</button>{email && <a href={`mailto:${email}`} className="email-fallback">or email me directly <ArrowUpRight size={13} /></a>}</div>
    </>}</form>;
}

function AdminLogin({ onNotify }) {
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const submit = async (event) => {
    event.preventDefault();
    if (!supabase) { onNotify('Add your Supabase URL and anon key to .env before signing in.', 'error'); return; }
    setBusy(true);
    try {
      const { data, error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) throw error;
      const { data: adminRow, error: adminError } = await supabase.from('admin_users').select('user_id').eq('user_id', data.user.id).maybeSingle();
      if (adminError || !adminRow) { await supabase.auth.signOut(); throw new Error('This account is not authorized as a portfolio administrator.'); }
      navigate('/admin');
    } catch (error) { onNotify(error.message || 'Unable to sign in.', 'error'); }
    finally { setBusy(false); }
  };
  return <div className="admin-login-page"><div className="login-decoration"><div className="login-orb"></div><span>PRIVATE AREA / 01</span></div><div className="login-card"><Link to="/" className="login-back"><ArrowLeft size={15} /> Back to portfolio</Link><div className="login-icon"><LockKeyhole size={22} /></div><span className="eyebrow">PORTFOLIO MANAGEMENT</span><h1>Welcome<br /><em>back.</em></h1><p>Sign in to manage your projects, profile, and portfolio content.</p>{!isSupabaseConfigured && <Notice type="warning">Supabase is not connected yet. Add the environment variables from <code>.env.example</code> to enable admin login.</Notice>}<form onSubmit={submit} className="admin-login-form"><label>Email address<input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required autoComplete="username" placeholder="you@example.com" /></label><label>Password<div className="password-field"><input type={showPassword ? 'text' : 'password'} value={password} onChange={(e) => setPassword(e.target.value)} required autoComplete="current-password" placeholder="Enter your password" /><button type="button" onClick={() => setShowPassword((v) => !v)}>{showPassword ? 'Hide' : 'Show'}</button></div></label><PrimaryButton type="submit" disabled={busy}>{busy ? <LoaderCircle className="spin" size={16} /> : <LockKeyhole size={16} />} Sign in securely</PrimaryButton></form><div className="login-foot"><ShieldCheck size={14} /> Administrator access only</div></div></div>;
}

function AdminDashboard({ content, setContent, projects, refresh, onNotify }) {
  const navigate = useNavigate();
  const [authState, setAuthState] = useState('checking');
  const [activeTab, setActiveTab] = useState('overview');
  const [messages, setMessages] = useState([]);
  const [messageLoading, setMessageLoading] = useState(false);
  const [savingContent, setSavingContent] = useState(false);
  const [editingProject, setEditingProject] = useState(null);
  const [showMobileNav, setShowMobileNav] = useState(false);

  useEffect(() => {
    let mounted = true;
    async function checkAdmin() {
      if (!supabase) { if (mounted) setAuthState('not-configured'); return; }
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) { if (mounted) { setAuthState('signed-out'); navigate('/admin/login'); } return; }
      const { data: adminRow, error } = await supabase.from('admin_users').select('user_id').eq('user_id', session.user.id).maybeSingle();
      if (error || !adminRow) { await supabase.auth.signOut(); if (mounted) { setAuthState('signed-out'); navigate('/admin/login'); } return; }
      if (mounted) setAuthState('authorized');
    }
    checkAdmin();
    const { data: authListener } = supabase?.auth.onAuthStateChange((_event, session) => {
      if (!session) { setAuthState('signed-out'); navigate('/admin/login'); }
    }) || { data: { subscription: null } };
    return () => { mounted = false; authListener?.subscription?.unsubscribe(); };
  }, [navigate]);

  const loadMessages = useCallback(async () => {
    if (!supabase) return;
    setMessageLoading(true);
    const { data, error } = await supabase.from('contact_messages').select('*').order('created_at', { ascending: false }).limit(100);
    if (error) onNotify(error.message, 'error'); else setMessages(data || []);
    setMessageLoading(false);
  }, [onNotify]);
  useEffect(() => { if (authState === 'authorized' && activeTab === 'messages') loadMessages(); }, [authState, activeTab, loadMessages]);

  const saveContent = async (nextContent) => {
    if (!supabase) { onNotify('Connect Supabase before saving changes.', 'error'); return; }
    setSavingContent(true);
    try {
      const { error } = await supabase.from('portfolio_content').upsert({ id: 1, data: nextContent }, { onConflict: 'id' });
      if (error) throw error;
      setContent(nextContent); onNotify('Portfolio content saved.');
    } catch (error) { onNotify(error.message || 'Could not save content.', 'error'); }
    finally { setSavingContent(false); }
  };
  const signOut = async () => { await supabase?.auth.signOut(); navigate('/'); onNotify('You have been signed out.'); };
  const tabs = [
    { id: 'overview', label: 'Overview', icon: LayoutDashboard },
    { id: 'projects', label: 'Projects', icon: FolderKanban },
    { id: 'profile', label: 'Profile & Home', icon: UserRound },
    { id: 'skills', label: 'Skills', icon: Code2 },
    { id: 'journey', label: 'Experience', icon: BriefcaseBusiness },
    { id: 'credentials', label: 'Credentials', icon: Award },
    { id: 'messages', label: 'Messages', icon: MessageSquare },
    { id: 'settings', label: 'Settings', icon: Settings },
  ];
  if (authState === 'checking') return <div className="admin-loading"><LoaderCircle className="spin" /> Verifying administrator access…</div>;
  if (authState === 'not-configured') return <div className="admin-loading"><Notice type="warning">Connect Supabase to use the admin dashboard. Review the project README for setup instructions.</Notice><Link to="/" className="text-link">Return to portfolio <ArrowUpRight size={15} /></Link></div>;
  if (authState !== 'authorized') return null;

  return <div className="admin-shell">
    <aside className={cx('admin-sidebar', showMobileNav && 'admin-sidebar-open')}>
      <div className="admin-brand">
  <span className="brand-mark">
    <img src="/logo.png" alt="logo.png" />
  </span><span>STUDIO / ADMIN<small>PORTFOLIO CONTROL</small></span><IconButton className="admin-close-mobile" onClick={() => setShowMobileNav(false)}><X size={18} /></IconButton></div>
      <div className="admin-sidebar-label">WORKSPACE</div>
      <nav className="admin-side-nav">{tabs.map(({ id, label, icon: Icon }) => <button key={id} className={cx(activeTab === id && 'active')} onClick={() => { setActiveTab(id); setEditingProject(null); setShowMobileNav(false); }}><Icon size={17} /><span>{label}</span>{id === 'messages' && messages.length > 0 && <small>{messages.length}</small>}</button>)}</nav>
      <div className="sidebar-bottom"><div className="admin-secure"><ShieldCheck size={16} /><span><strong>Private workspace</strong><small>Authenticated session</small><span className="admin-avatar">
  <img src="/logo.png" alt="logo" />
</span></span></div><button className="admin-logout" onClick={signOut}><ArrowLeft size={16} /> Sign out</button></div>
    </aside>
    <div className="admin-main"><header className="admin-topbar"><div className="admin-topbar-left"><IconButton className="admin-menu-mobile" onClick={() => setShowMobileNav(true)}><Menu size={19} /></IconButton><div><span className="eyebrow">PORTFOLIO MANAGER</span><strong>{tabs.find((t) => t.id === activeTab)?.label || 'Dashboard'}</strong></div></div><div className="admin-top-actions"><a href="/" target="_blank" rel="noreferrer" className="admin-view-site">View live site <ArrowUpRight size={14} /></a></div></header>
      <div className="admin-content">
        {activeTab === 'overview' && <AdminOverview projects={projects} content={content} onChangeTab={setActiveTab} />}
        {activeTab === 'projects' && <AdminProjects projects={projects} content={content} editingProject={editingProject} setEditingProject={setEditingProject} onRefresh={refresh} onNotify={onNotify} />}
        {activeTab === 'profile' && <AdminProfile content={content} onSave={saveContent} saving={savingContent} onNotify={onNotify} />}
        {activeTab === 'skills' && <AdminSkills content={content} onSave={saveContent} saving={savingContent} />}
        {activeTab === 'journey' && <AdminJourney content={content} onSave={saveContent} saving={savingContent} />}
        {activeTab === 'credentials' && <AdminCredentials content={content} onSave={saveContent} saving={savingContent} onNotify={onNotify} />}
        {activeTab === 'messages' && <AdminMessages messages={messages} loading={messageLoading} onRefresh={loadMessages} onNotify={onNotify} />}
        {activeTab === 'settings' && <AdminSettings content={content} onSave={saveContent} saving={savingContent} onNotify={onNotify} />}
      </div>
    </div>
  </div>;
}

function AdminOverview({ projects, content, onChangeTab }) {
  const published = projects.filter((p) => p.status === 'published').length;
  const drafts = projects.filter((p) => p.status === 'draft').length;
  const stats = [
    { label: 'Total projects', value: projects.length, icon: FolderKanban, note: `${published} published` },
    { label: 'Draft projects', value: drafts, icon: Pencil, note: 'Not visible publicly' },
    { label: 'Technical skills', value: asArray(content.skills).length, icon: Code2, note: 'Across skill groups' },
    { label: 'Credentials', value: asArray(content.certifications).length, icon: Award, note: 'Certifications added' },
  ];
  return <><div className="admin-page-intro"><div><span className="eyebrow">YOUR WORK, AT A GLANCE</span><h1>Good to see you.</h1><p>Here’s what is happening across your portfolio today.</p></div><button className="button button-primary" onClick={() => onChangeTab('projects')}><Plus size={16} /> Add a project</button></div><div className="stats-grid">{stats.map(({ label, value, icon: Icon, note }) => <div className="stat-card" key={label}><div className="stat-top"><span>{label}</span><Icon size={17} /></div><strong>{value}</strong><small>{note}</small></div>)}</div><div className="admin-overview-grid"><div className="admin-panel"><div className="panel-heading"><div><span className="eyebrow">CONTENT</span><h3>Recent projects</h3></div><button className="text-link" onClick={() => onChangeTab('projects')}>Manage all <ArrowRight size={14} /></button></div>{projects.length ? projects.slice(0, 5).map((p) => <div className="recent-project" key={p.id}><div className="recent-project-thumb">{p.cover_url ? <img src={p.cover_url} alt="" /> : <Cpu size={16} />}</div><div><strong>{p.title}</strong><span>{p.category || 'Uncategorized'}</span></div><span className={`status-pill ${p.status}`}>{p.status}</span></div>) : <EmptyState title="No projects yet" description="Create your first project to start showcasing your work." compact />}</div><div className="admin-panel quick-panel"><span className="eyebrow">QUICK ACTIONS</span><h3>Keep your portfolio fresh.</h3><button onClick={() => onChangeTab('profile')}><UserRound size={17} /><span><strong>Update your profile</strong><small>Bio, contact details, résumé</small></span><ChevronRight size={16} /></button><button onClick={() => onChangeTab('skills')}><Code2 size={17} /><span><strong>Manage technical skills</strong><small>Showcase your growing toolkit</small></span><ChevronRight size={16} /></button><button onClick={() => onChangeTab('journey')}><BriefcaseBusiness size={17} /><span><strong>Add experience</strong><small>Document your journey</small></span><ChevronRight size={16} /></button><button onClick={() => onChangeTab('settings')}><Settings size={17} /><span><strong>Customize your site</strong><small>Sections and theme preferences</small></span><ChevronRight size={16} /></button></div></div><div className="admin-tip"><Sparkles size={17} /><p><strong>Portfolio tip</strong> — Feature your strongest projects and keep each project description focused on the problem, your contribution, and the outcome.</p></div></>;
}

function AdminProjects({ projects, content, editingProject, setEditingProject, onRefresh, onNotify }) {
  const [filter, setFilter] = useState('all');
  const [search, setSearch] = useState('');
  const visible = useMemo(() => projects.filter((p) => (filter === 'all' || p.status === filter) && `${p.title} ${p.category} ${(p.technologies || []).join(' ')}`.toLowerCase().includes(search.toLowerCase())), [projects, filter, search]);
  const startNew = () => setEditingProject({ ...EMPTY_PROJECT, category: content.categories?.[0] || 'Other Projects' });
  const moveProject = async (projectId, direction) => {
    const ordered = [...projects];
    const index = ordered.findIndex((item) => item.id === projectId);
    const target = index + direction;
    if (index < 0 || target < 0 || target >= ordered.length) return;
    [ordered[index], ordered[target]] = [ordered[target], ordered[index]];
    try {
      const results = await Promise.all(ordered.map((item, position) => supabase.from('projects').update({ sort_order: position }).eq('id', item.id)));
      const failure = results.find((result) => result.error);
      if (failure?.error) throw failure.error;
      onNotify('Project order updated.'); onRefresh();
    } catch (error) { onNotify(error.message || 'Could not reorder projects.', 'error'); }
  };
  return <><div className="admin-page-intro"><div><span className="eyebrow">PROJECT LIBRARY</span><h1>Manage projects.</h1><p>Create, edit, organize, and publish your work.</p></div><button className="button button-primary" onClick={startNew}><Plus size={16} /> New project</button></div>{editingProject ? <ProjectEditor project={editingProject} categories={content.categories || DEFAULT_CONTENT.categories} onCancel={() => setEditingProject(null)} onSaved={() => { setEditingProject(null); onRefresh(); }} onNotify={onNotify} /> : <><div className="admin-list-toolbar"><div className="admin-search"><Search size={16} /><input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search projects or technologies" /></div><div className="filter-tabs">{['all', 'published', 'draft'].map((value) => <button key={value} className={filter === value ? 'active' : ''} onClick={() => setFilter(value)}>{value[0].toUpperCase() + value.slice(1)}</button>)}</div></div>{visible.length ? <div className="admin-project-list">{visible.map((project) => <AdminProjectRow key={project.id} project={project} onEdit={() => setEditingProject(project)} onDeleted={onRefresh} onNotify={onNotify} onMove={moveProject} />)}</div> : <EmptyState title="No matching projects" description="Try another search or create a new project." />}</>}</>;
}

function AdminProjectRow({ project, onEdit, onDeleted, onNotify, onMove }) {
  const [busy, setBusy] = useState(false);
  const remove = async () => {
    if (!window.confirm(`Delete “${project.title}”? This cannot be undone.`)) return;
    setBusy(true);
    try { const { error } = await supabase.from('projects').delete().eq('id', project.id); if (error) throw error; onNotify('Project deleted.'); onDeleted(); }
    catch (error) { onNotify(error.message || 'Could not delete project.', 'error'); }
    finally { setBusy(false); }
  };
  const togglePublish = async () => {
    setBusy(true);
    try { const { error } = await supabase.from('projects').update({ status: project.status === 'published' ? 'draft' : 'published' }).eq('id', project.id); if (error) throw error; onNotify(project.status === 'published' ? 'Project moved to drafts.' : 'Project published.'); onDeleted(); }
    catch (error) { onNotify(error.message || 'Could not update project.', 'error'); }
    finally { setBusy(false); }
  };
  return <div className="admin-project-row"><div className="admin-project-image">{project.cover_url ? <img src={project.cover_url} alt="" /> : <Cpu size={20} />}</div><div className="admin-project-info"><strong>{project.title}</strong><span>{project.category} · {(project.technologies || []).slice(0, 3).join(', ')}</span></div><span className={`status-pill ${project.status}`}>{project.status}</span>{project.featured && <span className="featured-label"><Sparkles size={12} /> Featured</span>}<div className="row-actions"><IconButton onClick={() => onMove(project.id, -1)} title="Move project earlier" disabled={busy}><ArrowUp size={14} /></IconButton><IconButton onClick={() => onMove(project.id, 1)} title="Move project later" disabled={busy}><ArrowDown size={14} /></IconButton><button title={project.status === 'published' ? 'Unpublish project' : 'Publish project'} onClick={togglePublish} disabled={busy}>{project.status === 'published' ? 'Unpublish' : 'Publish'}</button><IconButton onClick={onEdit} title="Edit project"><Pencil size={16} /></IconButton><IconButton onClick={remove} title="Delete project" disabled={busy}><Trash2 size={16} /></IconButton></div></div>;
}

function ProjectEditor({ project, categories, onCancel, onSaved, onNotify }) {
  const [form, setForm] = useState({ ...EMPTY_PROJECT, ...project, details: { ...EMPTY_PROJECT.details, ...(project.details || {}) }, technologies: asArray(project.technologies), gallery_urls: asArray(project.gallery_urls) });
  const [techInput, setTechInput] = useState('');
  const [busy, setBusy] = useState(false);
  const [uploading, setUploading] = useState(false);
  const update = (key, value) => setForm((old) => ({ ...old, [key]: value }));
  const updateDetail = (key, value) => setForm((old) => ({ ...old, details: { ...old.details, [key]: value } }));
  const upload = async (file, kind) => {
    if (!file) return;
    setUploading(true);
    try {
      const url = await uploadPublicFile(kind === 'document' ? 'project-documents' : 'project-images', file, kind === 'document' ? 'documents' : 'projects');
      if (kind === 'cover') update('cover_url', url);
      if (kind === 'gallery') update('gallery_urls', [...form.gallery_urls, url]);
      if (kind === 'document') update('documentation_url', url);
      onNotify('File uploaded.');
    } catch (error) { onNotify(error.message || 'Upload failed.', 'error'); }
    finally { setUploading(false); }
  };
  const addTech = () => { const value = techInput.trim(); if (value && !form.technologies.includes(value)) update('technologies', [...form.technologies, value]); setTechInput(''); };
  const submit = async (event) => {
    event.preventDefault();
    if (!form.title.trim()) { onNotify('Project title is required.', 'error'); return; }
    if (!supabase) { onNotify('Connect Supabase before saving.', 'error'); return; }
    setBusy(true);
    const payload = {
      title: form.title.trim(), slug: slugify(form.slug || form.title), summary: form.summary, description: form.description,
      category: form.category, technologies: form.technologies, cover_url: form.cover_url, gallery_urls: form.gallery_urls,
      status: form.status, featured: form.featured, completed_at: form.completed_at || null,
      github_url: form.github_url, demo_url: form.demo_url, documentation_url: form.documentation_url, details: form.details,
    };
    try {
      const query = form.id ? supabase.from('projects').update(payload).eq('id', form.id) : supabase.from('projects').insert(payload);
      const { error } = await query;
      if (error) throw error;
      onNotify(form.id ? 'Project updated successfully.' : 'Project created successfully.'); onSaved();
    } catch (error) { onNotify(error.message || 'Could not save project.', 'error'); }
    finally { setBusy(false); }
  };
  const detailsLabels = [['problem', 'Problem statement'], ['objectives', 'Objectives'], ['features', 'Features & functionality'], ['hardware', 'Hardware components'], ['software', 'Software tools'], ['role', 'My role & contribution'], ['process', 'Development process'], ['challenges', 'Challenges encountered'], ['results', 'Results & outcomes']];
  return <form className="project-editor admin-panel" onSubmit={submit}><div className="editor-heading"><div><span className="eyebrow">{form.id ? 'UPDATE EXISTING WORK' : 'ADD TO YOUR PORTFOLIO'}</span><h2>{form.id ? 'Edit project' : 'New project'}</h2></div><IconButton onClick={onCancel} type="button"><X size={18} /></IconButton></div>
    <div className="editor-grid"><label className="field-wide">Project title<input value={form.title} onChange={(e) => update('title', e.target.value)} placeholder="e.g. Smart Plant Monitoring System" required /></label><label>Category<select value={form.category} onChange={(e) => update('category', e.target.value)}>{[...new Set([...categories, form.category])].filter(Boolean).map((cat) => <option key={cat}>{cat}</option>)}</select></label><label>Completion date<input type="date" value={form.completed_at || ''} onChange={(e) => update('completed_at', e.target.value)} /></label><label className="field-wide">Short summary<input value={form.summary} onChange={(e) => update('summary', e.target.value)} placeholder="A concise one-line overview" /></label><label className="field-wide">Project overview<textarea rows="4" value={form.description} onChange={(e) => update('description', e.target.value)} placeholder="What does the project do and why does it matter?" /></label>
      <div className="field-wide"><span className="field-label">Technologies used</span><div className="tag-input"><input value={techInput} onChange={(e) => setTechInput(e.target.value)} placeholder="Add a language, framework, or tool" onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); addTech(); } }} /><button type="button" onClick={addTech}><Plus size={15} /> Add</button></div><div className="editor-tags">{form.technologies.map((tag) => <span key={tag}>{tag}<button type="button" onClick={() => update('technologies', form.technologies.filter((item) => item !== tag))}><X size={12} /></button></span>)}</div></div>
      <div className="field-wide upload-grid"><div className="upload-field"><span className="field-label">Cover image</span>{form.cover_url && <img src={form.cover_url} alt="Project cover preview" />}<label className="upload-button"><Upload size={15} /> {form.cover_url ? 'Replace image' : 'Upload cover'}<input type="file" accept="image/*" onChange={(e) => upload(e.target.files?.[0], 'cover')} /></label></div><div className="upload-field"><span className="field-label">Gallery images</span><div className="gallery-previews">{form.gallery_urls.map((url) => <div key={url}><img src={url} alt="Project gallery" /><button type="button" onClick={() => update('gallery_urls', form.gallery_urls.filter((item) => item !== url))}><X size={12} /></button></div>)}</div><label className="upload-button"><Plus size={15} /> Add gallery image<input type="file" accept="image/*" onChange={(e) => upload(e.target.files?.[0], 'gallery')} /></label></div></div>
      <div className="field-wide detail-editor"><h3>Optional project details</h3><p>Add only the sections relevant to this project.</p><div className="editor-grid">{detailsLabels.map(([key, label]) => <label key={key}>{label}<textarea rows="2" value={form.details[key] || ''} onChange={(e) => updateDetail(key, e.target.value)} /></label>)}</div></div>
      <label>GitHub repository<input value={form.github_url} onChange={(e) => update('github_url', e.target.value)} placeholder="https://github.com/..." /></label><label>Live demonstration<input value={form.demo_url} onChange={(e) => update('demo_url', e.target.value)} placeholder="https://..." /></label><div className="field-wide"><span className="field-label">Documentation / PDF</span><div className="tag-input"><input value={form.documentation_url} onChange={(e) => update('documentation_url', e.target.value)} placeholder="Paste a public PDF link or upload below" /><label className="upload-inline"><Upload size={14} /> Upload<input type="file" accept="application/pdf" onChange={(e) => upload(e.target.files?.[0], 'document')} /></label></div></div>
      <label className="checkbox-field"><input type="checkbox" checked={form.featured} onChange={(e) => update('featured', e.target.checked)} /><span>Feature this project on the homepage</span></label><label>Status<select value={form.status} onChange={(e) => update('status', e.target.value)}><option value="draft">Draft</option><option value="published">Published</option></select></label>
    </div><div className="editor-actions"><span className="muted-note">{uploading ? 'Uploading file…' : 'Changes are saved to your portfolio database.'}</span><SecondaryButton type="button" onClick={onCancel}>Cancel</SecondaryButton><PrimaryButton type="submit" disabled={busy || uploading}>{busy ? <LoaderCircle className="spin" size={16} /> : <Check size={16} />} Save project</PrimaryButton></div></form>;
}

function AdminProfile({ content, onSave, saving, onNotify }) {
  const [form, setForm] = useState({ ...content.profile, ...content.home });
  const update = (key, value) => setForm((old) => ({ ...old, [key]: value }));
  const [uploading, setUploading] = useState(false);
  const upload = async (file, key, bucket) => { if (!file) return; setUploading(true); try { const url = await uploadPublicFile(bucket, file, 'profile'); update(key, url); onNotify('File uploaded.'); } catch (error) { onNotify(error.message || 'Upload failed.', 'error'); } finally { setUploading(false); } };
  const submit = (event) => { event.preventDefault(); onSave({ ...content, profile: { ...content.profile, ...Object.fromEntries(Object.entries(form).filter(([k]) => k in content.profile)) }, home: { ...content.home, ...Object.fromEntries(Object.entries(form).filter(([k]) => k in content.home)) } }); };
  const profileFields = [['name', 'Full name'], ['title', 'Professional title'], ['location', 'Location'], ['email', 'Contact email'], ['institution', 'University / institution'], ['education', 'Degree / course'], ['year_level', 'Year level or graduation date'], ['headline', 'Professional headline'], ['introduction', 'About me introduction', 'textarea'], ['interests', 'Technical interests', 'textarea'], ['career_goal', 'Career goals', 'textarea'], ['github', 'GitHub URL'], ['linkedin', 'LinkedIn URL'], ['facebook', 'Facebook URL'], ['website', 'Personal website URL']];
  return <form className="admin-panel content-form" onSubmit={submit}><div className="panel-heading"><div><span className="eyebrow">YOUR PERSONAL BRAND</span><h2>Profile & homepage</h2><p>Keep your introduction and contact details up to date.</p></div></div><div className="profile-upload-row"><div className="profile-preview">{form.avatar_url ? <img src={form.avatar_url} alt="Profile preview" /> : <UserRound size={29} />}</div><div><strong>Profile photo</strong><p>Square image works best. JPG, PNG, WEBP, or GIF · Max 12 MB.</p><label className="upload-button"><Upload size={15} /> {uploading ? 'Uploading…' : 'Upload photo'}<input type="file" accept="image/*" onChange={(e) => upload(e.target.files?.[0], 'avatar_url', 'profile-assets')} /></label></div></div><div className="editor-grid">{profileFields.map(([key, label, type]) => <label className={['introduction', 'interests', 'career_goal', 'headline'].includes(key) ? 'field-wide' : ''} key={key}>{label}{type === 'textarea' || ['introduction', 'interests', 'career_goal', 'headline'].includes(key) ? <textarea rows={key === 'introduction' ? 4 : 2} value={form[key] || ''} onChange={(e) => update(key, e.target.value)} /> : <input value={form[key] || ''} onChange={(e) => update(key, e.target.value)} />}</label>)}<div className="field-wide"><span className="field-label">Résumé / CV</span><div className="tag-input"><input value={form.resume_url || ''} onChange={(e) => update('resume_url', e.target.value)} placeholder="Paste a public résumé URL" /><label className="upload-inline"><Upload size={14} /> Upload PDF<input type="file" accept="application/pdf" onChange={(e) => upload(e.target.files?.[0], 'resume_url', 'profile-assets')} /></label></div></div><div className="field-wide form-divider"><span className="eyebrow">HOMEPAGE HERO</span></div><label>Top eyebrow<input value={form.eyebrow || ''} onChange={(e) => update('eyebrow', e.target.value)} /></label><label>Headline — first line<input value={form.title_line_1 || ''} onChange={(e) => update('title_line_1', e.target.value)} /></label><label>Headline — emphasized line<input value={form.title_line_2 || ''} onChange={(e) => update('title_line_2', e.target.value)} /></label><label className="field-wide">Hero subtitle<textarea rows="2" value={form.subtitle || ''} onChange={(e) => update('subtitle', e.target.value)} /></label></div><div className="editor-actions"><span className="muted-note">{uploading ? 'Uploading file…' : 'Public profile content updates after saving.'}</span><PrimaryButton type="submit" disabled={saving || uploading}>{saving ? <LoaderCircle className="spin" size={16} /> : <Check size={16} />} Save profile</PrimaryButton></div></form>;
}

function AdminSkills({ content, onSave, saving }) {
  const [skills, setSkills] = useState(asArray(content.skills));
  const [categories, setCategories] = useState(asArray(content.categories));
  const [newSkill, setNewSkill] = useState({ name: '', category: 'Programming Languages', level: 'Learning' });
  const [newCategory, setNewCategory] = useState('');
  const addSkill = () => { if (!newSkill.name.trim()) return; setSkills((old) => [...old, { ...newSkill, id: crypto.randomUUID() }]); setNewSkill({ ...newSkill, name: '' }); };
  const remove = (id) => setSkills((old) => old.filter((s) => s.id !== id));
  const editSkill = (id, key, value) => setSkills((old) => old.map((skill) => skill.id === id ? { ...skill, [key]: value } : skill));
  const moveSkill = (id, direction) => setSkills((old) => { const next = [...old]; const index = next.findIndex((skill) => skill.id === id); const target = index + direction; if (index < 0 || target < 0 || target >= next.length) return old; [next[index], next[target]] = [next[target], next[index]]; return next; });
  return <div className="admin-panel content-form"><div className="panel-heading"><div><span className="eyebrow">TECHNICAL TOOLKIT</span><h2>Manage skills</h2><p>Only add technologies and tools you are comfortable discussing.</p></div></div><div className="add-skill-box"><div className="editor-grid"><label>Skill name<input value={newSkill.name} onChange={(e) => setNewSkill({ ...newSkill, name: e.target.value })} placeholder="e.g. Python" onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); addSkill(); } }} /></label><label>Category<select value={newSkill.category} onChange={(e) => setNewSkill({ ...newSkill, category: e.target.value })}>{categories.map((cat) => <option key={cat}>{cat}</option>)}</select></label><label>Proficiency<select value={newSkill.level} onChange={(e) => setNewSkill({ ...newSkill, level: e.target.value })}>{['Learning', 'Beginner', 'Intermediate', 'Advanced', 'Experienced', '—'].map((level) => <option key={level}>{level}</option>)}</select></label></div><button className="button button-primary" onClick={addSkill}><Plus size={15} /> Add skill</button></div><div className="skill-admin-list">{groupSkills(skills).map(([category, items]) => <div className="skill-admin-group" key={category}><strong>{category}</strong>{items.map((skill) => <div className="skill-edit-row" key={skill.id}><input aria-label="Skill name" value={skill.name} onChange={(e) => editSkill(skill.id, 'name', e.target.value)} /><select aria-label="Skill category" value={skill.category} onChange={(e) => editSkill(skill.id, 'category', e.target.value)}>{categories.map((cat) => <option key={cat}>{cat}</option>)}</select><select aria-label="Skill proficiency" value={skill.level || '—'} onChange={(e) => editSkill(skill.id, 'level', e.target.value)}>{['Learning', 'Beginner', 'Intermediate', 'Advanced', 'Experienced', '—'].map((level) => <option key={level}>{level}</option>)}</select><div className="skill-order-actions"><IconButton onClick={() => moveSkill(skill.id, -1)} title="Move up"><ArrowUp size={13} /></IconButton><IconButton onClick={() => moveSkill(skill.id, 1)} title="Move down"><ArrowDown size={13} /></IconButton><IconButton onClick={() => remove(skill.id)} title="Remove skill"><Trash2 size={14} /></IconButton></div></div>)}</div>)}</div><div className="category-add-row"><input value={newCategory} onChange={(e) => setNewCategory(e.target.value)} placeholder="Create a custom skill category" /><button onClick={() => { const value = newCategory.trim(); if (value && !categories.includes(value)) setCategories([...categories, value]); setNewCategory(''); }}><Plus size={14} /> Add category</button></div><div className="editor-actions"><span className="muted-note">{skills.length} skills · {categories.length} categories</span><PrimaryButton disabled={saving} onClick={() => onSave({ ...content, skills, categories })}>{saving ? <LoaderCircle className="spin" size={16} /> : <Check size={16} />} Save skills</PrimaryButton></div></div>;
}

function AdminJourney({ content, onSave, saving }) {
  const [experiences, setExperiences] = useState(asArray(content.experiences));
  const [achievements, setAchievements] = useState(asArray(content.achievements));
  const [newExp, setNewExp] = useState({ role: '', organization: '', start_date: '', end_date: '', current: false, description: '' });
  const [newAchievement, setNewAchievement] = useState({ title: '', organization: '', date: '', description: '' });
  const addExp = () => { if (!newExp.role.trim()) return; setExperiences([...experiences, { ...newExp, id: crypto.randomUUID() }]); setNewExp({ role: '', organization: '', start_date: '', end_date: '', current: false, description: '' }); };
  const updateExp = (id, key, value) => setExperiences((old) => old.map((item) => item.id === id ? { ...item, [key]: value } : item));
  const addAchievement = () => { if (!newAchievement.title.trim()) return; setAchievements([...achievements, { ...newAchievement, id: crypto.randomUUID() }]); setNewAchievement({ title: '', organization: '', date: '', description: '' }); };
  const updateAchievement = (id, key, value) => setAchievements((old) => old.map((item) => item.id === id ? { ...item, [key]: value } : item));
  return <div className="admin-panel content-form"><div className="panel-heading"><div><span className="eyebrow">YOUR DEVELOPMENT</span><h2>Experience & milestones</h2><p>Academic work, internships, organizations, competitions, and meaningful milestones.</p></div></div><div className="admin-subsection"><h3><BriefcaseBusiness size={17} /> Experience entries</h3>{experiences.map((item) => <div className="editable-row journey-edit-row" key={item.id}><div className="inline-edit-grid"><input aria-label="Role or position" value={item.role || ''} onChange={(e) => updateExp(item.id, 'role', e.target.value)} placeholder="Role / position" /><input aria-label="Organization" value={item.organization || ''} onChange={(e) => updateExp(item.id, 'organization', e.target.value)} placeholder="Organization" /><input aria-label="Start date" type="date" value={item.start_date || ''} onChange={(e) => updateExp(item.id, 'start_date', e.target.value)} /><input aria-label="End date" type="date" value={item.end_date || ''} disabled={item.current} onChange={(e) => updateExp(item.id, 'end_date', e.target.value)} /><label className="checkbox-field"><input type="checkbox" checked={!!item.current} onChange={(e) => updateExp(item.id, 'current', e.target.checked)} /> Current</label><textarea aria-label="Experience description" rows="2" value={item.description || ''} onChange={(e) => updateExp(item.id, 'description', e.target.value)} placeholder="Description" /></div><IconButton onClick={() => setExperiences(experiences.filter((i) => i.id !== item.id))} title="Delete experience"><Trash2 size={15} /></IconButton></div>)}<div className="editor-grid add-entry-grid"><label>Role / position<input value={newExp.role} onChange={(e) => setNewExp({ ...newExp, role: e.target.value })} /></label><label>Organization<input value={newExp.organization} onChange={(e) => setNewExp({ ...newExp, organization: e.target.value })} /></label><label>Start date<input type="date" value={newExp.start_date} onChange={(e) => setNewExp({ ...newExp, start_date: e.target.value })} /></label><label>End date<input type="date" value={newExp.end_date} disabled={newExp.current} onChange={(e) => setNewExp({ ...newExp, end_date: e.target.value })} /></label><label className="checkbox-field"><input type="checkbox" checked={newExp.current} onChange={(e) => setNewExp({ ...newExp, current: e.target.checked, end_date: '' })} /> Current role</label><label className="field-wide">Description<textarea rows="2" value={newExp.description} onChange={(e) => setNewExp({ ...newExp, description: e.target.value })} /></label></div><button className="button button-secondary" onClick={addExp}><Plus size={15} /> Add experience</button></div><div className="admin-subsection"><h3><Award size={17} /> Achievements & milestones</h3>{achievements.map((item) => <div className="editable-row journey-edit-row" key={item.id}><div className="inline-edit-grid"><input aria-label="Milestone title" value={item.title || ''} onChange={(e) => updateAchievement(item.id, 'title', e.target.value)} placeholder="Milestone title" /><input aria-label="Organization" value={item.organization || ''} onChange={(e) => updateAchievement(item.id, 'organization', e.target.value)} placeholder="Organization" /><input aria-label="Date" type="date" value={item.date || ''} onChange={(e) => updateAchievement(item.id, 'date', e.target.value)} /><textarea aria-label="Milestone description" rows="2" value={item.description || ''} onChange={(e) => updateAchievement(item.id, 'description', e.target.value)} placeholder="Description" /></div><IconButton onClick={() => setAchievements(achievements.filter((i) => i.id !== item.id))} title="Delete milestone"><Trash2 size={15} /></IconButton></div>)}<div className="editor-grid add-entry-grid"><label>Achievement title<input value={newAchievement.title} onChange={(e) => setNewAchievement({ ...newAchievement, title: e.target.value })} /></label><label>Organization<input value={newAchievement.organization} onChange={(e) => setNewAchievement({ ...newAchievement, organization: e.target.value })} /></label><label>Date<input type="date" value={newAchievement.date} onChange={(e) => setNewAchievement({ ...newAchievement, date: e.target.value })} /></label><label className="field-wide">Description<textarea rows="2" value={newAchievement.description} onChange={(e) => setNewAchievement({ ...newAchievement, description: e.target.value })} /></label></div><button className="button button-secondary" onClick={addAchievement}><Plus size={15} /> Add milestone</button></div><div className="editor-actions"><span className="muted-note">{experiences.length} experiences · {achievements.length} milestones</span><PrimaryButton disabled={saving} onClick={() => onSave({ ...content, experiences, achievements })}>{saving ? <LoaderCircle className="spin" size={16} /> : <Check size={16} />} Save journey</PrimaryButton></div></div>;
}

function AdminCredentials({ content, onSave, saving, onNotify }) {
  const [certs, setCerts] = useState(asArray(content.certifications));
  const [newCert, setNewCert] = useState({ title: '', issuer: '', date: '', url: '', file_url: '' });
  const add = () => { if (!newCert.title.trim()) return; setCerts([...certs, { ...newCert, id: crypto.randomUUID() }]); setNewCert({ title: '', issuer: '', date: '', url: '', file_url: '' }); };
  const updateCert = (id, key, value) => setCerts((old) => old.map((item) => item.id === id ? { ...item, [key]: value } : item));
  const [uploading, setUploading] = useState(false);
  const uploadCredential = async (file) => { if (!file) return; setUploading(true); try { const url = await uploadPublicFile('profile-assets', file, 'certificates'); setNewCert((old) => ({ ...old, file_url: url })); onNotify('Certificate file uploaded.'); } catch (error) { onNotify(error.message || 'Upload failed.', 'error'); } finally { setUploading(false); } };
  return <div className="admin-panel content-form"><div className="panel-heading"><div><span className="eyebrow">PROOF OF LEARNING</span><h2>Certifications & credentials</h2><p>Add courses, verified certificates, training, and other credentials.</p></div></div>{certs.map((cert) => <div className="editable-row credential-edit-row" key={cert.id}><div className="inline-edit-grid"><input aria-label="Credential title" value={cert.title || ''} onChange={(e) => updateCert(cert.id, 'title', e.target.value)} placeholder="Certificate title" /><input aria-label="Issuing organization" value={cert.issuer || ''} onChange={(e) => updateCert(cert.id, 'issuer', e.target.value)} placeholder="Issuing organization" /><input aria-label="Date received" type="date" value={cert.date || ''} onChange={(e) => updateCert(cert.id, 'date', e.target.value)} /><input aria-label="Verification URL" value={cert.url || ''} onChange={(e) => updateCert(cert.id, 'url', e.target.value)} placeholder="Verification link" /><input aria-label="Certificate file URL" value={cert.file_url || ''} onChange={(e) => updateCert(cert.id, 'file_url', e.target.value)} placeholder="Certificate image/PDF URL" /></div><IconButton onClick={() => setCerts(certs.filter((c) => c.id !== cert.id))} title="Delete credential"><Trash2 size={15} /></IconButton></div>)}<div className="add-skill-box"><div className="editor-grid"><label>Certificate title<input value={newCert.title} onChange={(e) => setNewCert({ ...newCert, title: e.target.value })} /></label><label>Issuing organization<input value={newCert.issuer} onChange={(e) => setNewCert({ ...newCert, issuer: e.target.value })} /></label><label>Date received<input type="date" value={newCert.date} onChange={(e) => setNewCert({ ...newCert, date: e.target.value })} /></label><label>Verification link<input value={newCert.url} onChange={(e) => setNewCert({ ...newCert, url: e.target.value })} placeholder="https://..." /></label><label>Certificate file URL<input value={newCert.file_url || ''} onChange={(e) => setNewCert({ ...newCert, file_url: e.target.value })} placeholder="Paste uploaded file URL" /></label><div className="field-wide"><label className="upload-button"><Upload size={15} /> {uploading ? 'Uploading…' : 'Upload certificate image / PDF'}<input type="file" accept="image/*,application/pdf" onChange={(e) => uploadCredential(e.target.files?.[0])} /></label></div></div><button className="button button-secondary" onClick={add} disabled={uploading}><Plus size={15} /> Add credential</button></div><div className="editor-actions"><span className="muted-note">{certs.length} credentials</span><PrimaryButton disabled={saving} onClick={() => onSave({ ...content, certifications: certs })}>{saving ? <LoaderCircle className="spin" size={16} /> : <Check size={16} />} Save credentials</PrimaryButton></div></div>;
}

function AdminMessages({ messages, loading, onRefresh, onNotify }) {
  const [opened, setOpened] = useState(null);
  const remove = async (id) => { if (!window.confirm('Delete this message?')) return; const { error } = await supabase.from('contact_messages').delete().eq('id', id); if (error) onNotify(error.message, 'error'); else { onNotify('Message deleted.'); onRefresh(); setOpened(null); } };
  return <><div className="admin-page-intro"><div><span className="eyebrow">INBOUND</span><h1>Messages.</h1><p>Contact form submissions from your portfolio.</p></div><SecondaryButton onClick={onRefresh}><ArrowRight size={15} /> Refresh</SecondaryButton></div>{loading ? <div className="loading-inline"><LoaderCircle className="spin" /> Loading messages…</div> : messages.length ? <div className="message-list">{messages.map((message) => <article key={message.id} className={cx('message-card', opened === message.id && 'message-open')}><button className="message-summary" onClick={() => setOpened(opened === message.id ? null : message.id)}><span className="message-avatar">{message.name?.slice(0, 1).toUpperCase()}</span><span className="message-sender"><strong>{message.name}</strong><small>{message.email}</small></span><span className="message-subject">{message.subject || 'No subject'}</span><span className="message-date">{new Date(message.created_at).toLocaleDateString()}</span><ChevronDown size={16} /></button>{opened === message.id && <div className="message-expanded"><p>{message.message}</p><div><a href={`mailto:${message.email}?subject=${encodeURIComponent(`Re: ${message.subject || 'Your message'}`)}`} className="button button-primary"><Mail size={15} /> Reply by email</a><button className="button button-danger" onClick={() => remove(message.id)}><Trash2 size={15} /> Delete</button></div></div>}</article>)}</div> : <EmptyState icon={Mail} title="Your inbox is clear." description="New contact form messages will appear here." />}</>;
}

function AdminSettings({ content, onSave, saving, onNotify }) {
  const [draft, setDraft] = useState({ ...content, sections: { ...content.sections } });
  const sectionNames = [['about', 'About'], ['projects', 'Projects'], ['skills', 'Skills'], ['experience', 'Experience'], ['certifications', 'Certifications'], ['achievements', 'Achievements'], ['contact', 'Contact']];
  const addCategory = () => { const value = window.prompt('Enter a new project category'); if (value?.trim() && !draft.categories.includes(value.trim())) setDraft({ ...draft, categories: [...draft.categories, value.trim()] }); };
  const removeCategory = (category) => { if (window.confirm(`Remove category “${category}”? Existing projects using it will keep their current label.`)) setDraft({ ...draft, categories: draft.categories.filter((c) => c !== category) }); };
  return <div className="admin-panel content-form"><div className="panel-heading"><div><span className="eyebrow">SITE CONFIGURATION</span><h2>Portfolio settings</h2><p>Control the sections visitors can see and your portfolio’s appearance.</p></div></div><div className="settings-group"><h3>Visible sections</h3><p>Hide sections that are not ready. You can turn them back on any time.</p><div className="section-toggle-grid">{sectionNames.map(([key, label]) => <label key={key} className="section-toggle"><span><strong>{label}</strong><small>Show on public site</small></span><input type="checkbox" checked={draft.sections?.[key] !== false} onChange={(e) => setDraft({ ...draft, sections: { ...draft.sections, [key]: e.target.checked } })} /></label>)}</div></div><div className="settings-group"><h3>Project categories</h3><p>Manage the categories available in the project editor.</p><div className="category-chips">{asArray(draft.categories).map((category) => <span key={category}>{category}<button onClick={() => removeCategory(category)} aria-label={`Remove ${category}`}><X size={12} /></button></span>)}</div><button className="button button-secondary" onClick={addCategory}><Plus size={15} /> Add custom category</button></div><div className="settings-group"><h3>Appearance</h3><p>Set the default appearance used when visitors open your portfolio.</p><div className="theme-options"><button className={draft.theme === 'light' ? 'selected' : ''} onClick={() => setDraft({ ...draft, theme: 'light' })}><Sun size={18} /><span>Light mode</span>{draft.theme === 'light' && <Check size={15} />}</button><button className={draft.theme === 'dark' ? 'selected' : ''} onClick={() => setDraft({ ...draft, theme: 'dark' })}><Moon size={18} /><span>Dark mode</span>{draft.theme === 'dark' && <Check size={15} />}</button></div></div><div className="editor-actions"><span className="muted-note">Changes apply to the public site after saving.</span><PrimaryButton disabled={saving} onClick={() => onSave(draft)}>{saving ? <LoaderCircle className="spin" size={16} /> : <Check size={16} />} Save settings</PrimaryButton></div></div>;
}
