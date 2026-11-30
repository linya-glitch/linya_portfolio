export const DEFAULT_CONTENT = {
  profile: {
    name: 'Your Name',
    title: 'Computer Engineering Student',
    headline: 'I build thoughtful solutions at the intersection of hardware and software.',
    introduction: 'I am a Computer Engineering student interested in turning ideas into practical technology. This portfolio documents the projects, experiments, and skills I continue to develop.',
    location: 'Philippines',
    email: 'hello@example.com',
    avatar_url: '',
    resume_url: '',
    education: 'Bachelor of Science in Computer Engineering',
    institution: 'Your University',
    year_level: 'Your year level',
    interests: 'Embedded systems, software development, IoT, and human-centered technology.',
    career_goal: 'To contribute to useful, reliable, and well-designed technology.',
    github: '', linkedin: '', facebook: '', website: '',
  },
  home: {
    eyebrow: 'COMPUTER ENGINEERING PORTFOLIO',
    title_line_1: 'Engineering ideas.',
    title_line_2: 'Building what’s next.',
    subtitle: 'A collection of projects, experiments, and technical work across software and hardware.',
  },
  categories: ['Software Development', 'Hardware Development', 'Embedded Systems', 'Internet of Things (IoT)', 'Robotics and Automation', 'Web Development', 'Mobile Application Development', 'Networking and Computer Systems', 'Database Systems', 'Artificial Intelligence and Machine Learning', 'Research and Capstone Projects', 'Other Projects'],
  skills: [],
  experiences: [],
  certifications: [],
  achievements: [],
  timeline: [],
  sections: { about: true, projects: true, skills: true, experience: true, certifications: true, achievements: true, contact: true },
  theme: 'light',
};

export const EMPTY_PROJECT = {
  id: null, title: '', slug: '', summary: '', description: '', category: 'Software Development',
  technologies: [], cover_url: '', gallery_urls: [], status: 'draft', featured: false,
  completed_at: '', github_url: '', demo_url: '', documentation_url: '', sort_order: 0,
  details: { problem: '', objectives: '', features: '', hardware: '', software: '', role: '', process: '', challenges: '', results: '' },
};

export function slugify(value = '') {
  return value.toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || `project-${Date.now()}`;
}
