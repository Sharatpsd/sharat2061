// Single source of truth for every fact shown on the site.
// Everything here is verified by Sharat; do not add metrics, titles or claims
// that are not confirmed. No employer or client names for ERP work.

export const profile = {
  name: "Sharat Acharja Mugdho",
  firstName: "Sharat",
  title: "Software Engineer",
  specialty: "ERP",
  location: "Gulshan 1, Dhaka",
  country: "Bangladesh",
  tagline: "Give me a messy problem. I'll ship software that works. ERP by day, any stack by choice.",
  email: "sharatacharjee6@gmail.com",
  links: {
    github: "https://github.com/Sharatpsd",
    linkedin: "https://www.linkedin.com/in/sharat-acharjya/",
    resume: "/Sharat_Acharja_Mugdho_Resume.pdf",
    workList: "https://drive.google.com/file/d/1Hyg3vGnoQ21SS6z1cKgoTUoz00z2T0vW/view?usp=sharing",
  },
} as const;

export const nav = [
  { id: "about", label: "About" },
  { id: "erp", label: "ERP" },
  { id: "activity", label: "GitHub" },
  { id: "work", label: "Work" },
  { id: "contact", label: "Contact" },
] as const;

export const about = {
  statement: "Give me a problem. I'll find a way to ship it.",
  paragraphs: [
    "Software engineer from Dhaka. My day job is Odoo ERP: HR for a whole company, plus accounting, sales and purchase, with real people relying on it daily.",
    "I started with Python and Django. ERP taught me to be careful: when it breaks, somebody's salary is wrong.",
    "Not ERP-only. If it needs a web app, an API or a dashboard, I build it. I use AI coding agents to move faster, and read every line before it ships.",
  ],
  principles: [
    { title: "Understand first", body: "Talk to the people who use it before writing code." },
    { title: "Keep it simple", body: "Clear data, clear logic, easy to change." },
    { title: "Build to last", body: "Still working well long after launch." },
  ],
};

export const erp = {
  modules: [
    { name: "HRMS", icon: "hrms" as const, short: "HRMS", body: "Employees, attendance, leave, payroll." },
    { name: "Accounting & Invoicing", icon: "accounting" as const, short: "Accounting", body: "Accounts, invoices, payments, reports." },
    { name: "Sales & CRM", icon: "crm" as const, short: "Sales & CRM", body: "Leads, quotes, orders, customers." },
    { name: "Inventory & Purchase", icon: "inventory" as const, short: "Inventory", body: "Stock, vendors, purchase orders." },
    { name: "Manufacturing (MRP)", icon: "mrp" as const, short: "MRP", body: "BoMs, work orders, production." },
    { name: "Procurement", icon: "purchase" as const, short: "Procurement", body: "Requisitions, approvals, KPIs." },
  ],
};

export type Role = {
  company: string;
  companyUrl?: string;
  role: string;
  unit?: string;
  period: string;
  current?: boolean;
  summary: string;
  points?: string[];
  tags?: string[];
  link?: { label: string; href: string };
};

export const experience: Role[] = [
  {
    company: "In-house ERP team",
    role: "Junior Software Engineer",
    unit: "Dhaka",
    period: "15 October 2026 – Present",
    current: true,
    summary: "Promoted. I own HR for the whole company and work across the core Odoo modules.",
    points: ["Company-wide HRMS", "Accounting, Sales, Purchase", "MRP and Procurement", "Custom modules, dashboards, reports"],
    tags: ["Odoo", "Python", "XML", "OWL", "PostgreSQL"],
  },
  {
    company: "In-house ERP team",
    role: "Odoo ERP Trainee",
    unit: "Dhaka",
    period: "15 July 2026 – 14 October 2026",
    summary: "Joined the ERP team and built Odoo modules for daily company use.",
    tags: ["Odoo", "Python", "PostgreSQL"],
  },
  {
    company: "Robo Tech Valley",
    companyUrl: "https://www.robotechvalley.com/",
    role: "Python & Django",
    unit: "Full-time",
    period: "January 2026 – June 2026",
    summary: "Web projects and REST APIs in Python and Django.",
    tags: ["Python", "Django", "Django REST Framework", "PostgreSQL"],
  },
  {
    company: "Robo Tech Valley",
    companyUrl: "https://www.robotechvalley.com/",
    role: "Internship",
    period: "November 2025 – December 2025",
    summary: "Where it started: backend work in Django.",
    tags: ["Python", "Django", "DRF"],
    link: {
      label: "Internship certificate",
      href: "https://drive.google.com/file/d/1Jw82jFGXPvliJHYxBPOUh6oIlpm-j8mE/view?usp=sharing",
    },
  },
];

export type SkillGroup = { key: string; title: string; note: string; items: string[] };

export const skills: SkillGroup[] = [
  {
    key: "erp",
    title: "ERP",
    note: "Main work: core Odoo modules and custom ones.",
    items: ["Odoo 19", "HRMS", "Accounting", "Sales & CRM", "Inventory", "Purchase", "MRP", "Procurement", "Customization", "Python ORM", "XML Views", "OWL"],
  },
  {
    key: "backend",
    title: "Backend",
    note: "Clean APIs with secure login.",
    items: ["Django", "Django REST Framework", "REST API", "Node.js"],
  },
  {
    key: "frontend",
    title: "Frontend",
    note: "Responsive screens on top of the API.",
    items: ["React.js", "Vite", "HTML5", "CSS3", "Tailwind CSS"],
  },
  {
    key: "languages",
    title: "Languages",
    note: "Python daily, JavaScript for the front.",
    items: ["Python", "JavaScript"],
  },
  {
    key: "ai",
    title: "AI Agents",
    note: "To plan, build and test faster. I review every change.",
    items: ["Claude", "Codex"],
  },
  {
    key: "database",
    title: "Database",
    note: "Data models business logic depends on.",
    items: ["PostgreSQL"],
  },
  {
    key: "tools",
    title: "Tools",
    note: "What I build, test and ship with.",
    items: ["Git", "GitHub", "PyCharm", "Postman", "Figma"],
  },
];

export type Project = {
  id: string;
  index: string;
  kind: string;
  title: string;
  description: string;
  stack: string[];
  contributions: string[];
  /** Odoo app icon per contribution, same order (production work only). */
  icons?: ("hrms" | "accounting" | "crm" | "inventory" | "mrp" | "purchase")[];
  links: { label: string; href: string }[];
  note?: string;
};

export const projects: Project[] = [
  {
    id: "erp",
    index: "01",
    kind: "Production work list",
    title: "ERP automation people use",
    description:
      "Built for a real company's ERP to replace spreadsheets and manual steps.",
    stack: ["Odoo 19", "Python", "OWL", "XML", "PostgreSQL"],
    contributions: [
      "Final settlement for leavers, auto-calculated with a printable bill",
      "Cheque register with print designer and amount in words",
      "Self-service salary and tax certificates",
      "Leave, attendance and payroll reports, plus dashboards",
      "Full procurement flow for a client ERP",
    ],
    icons: ["hrms", "accounting", "hrms", "hrms", "purchase"],
    links: [{ label: "See the full work list", href: profile.links.workList }],
  },
  {
    id: "bite",
    index: "01",
    kind: "Full-stack web app",
    title: "Bite — Food Delivery App",
    description:
      "Food delivery app on Django REST Framework and React, made for Bangladesh.",
    stack: ["Django", "Django REST Framework", "React", "Vite", "PostgreSQL", "REST API"],
    contributions: [
      "REST API with JWT login",
      "Menus, cart and checkout",
      "Dashboards for customers, owners and riders",
    ],
    links: [
      { label: "Live site", href: "https://bite-bd.onrender.com/" },
      { label: "Source code", href: "https://github.com/Sharatpsd/Food-Delivery-App-" },
    ],
  },
  {
    id: "dairy",
    index: "02",
    kind: "Full-stack web app",
    title: "Daily Dairy Shop",
    description:
      "Online dairy shop with catalog, cart, orders and its own admin panel.",
    stack: ["Django", "Python", "Cloudinary", "Google sign-in", "Render"],
    contributions: [
      "Catalog, search and cart",
      "Checkout-to-order workflow",
      "Custom admin for products and orders",
    ],
    links: [
      { label: "Live site", href: "https://dailydairyshop-3.onrender.com/" },
      { label: "Source code", href: "https://github.com/Sharatpsd/DailyDairyShop" },
    ],
  },
  {
    id: "research",
    index: "03",
    kind: "Research · Thesis",
    title: "Explainable Deep Learning for Eye Disease Classification",
    description:
      "Deep learning that classifies eye diseases and estimates myopia severity from ODIR-5K images.",
    stack: ["Python", "ResNet50", "Transfer learning", "Grad-CAM", "SHAP"],
    contributions: [
      "Several eye diseases from one image",
      "ResNet50 with a custom output layer",
      "Explains its decisions with Grad-CAM and SHAP",
    ],
    links: [
      { label: "IEEE paper", href: "https://drive.google.com/file/d/1zRsJSd0g26G2rFPZczKIwirbUUbGGWT_/view?usp=sharing" },
      { label: "Source code", href: "https://github.com/Sharatpsd/Explainable-Ocular-Disease-Classification-" },
    ],
  },
];

export const research = {
  auc: 0.8066,
  accuracy: 84.95,
  classes: ["Normal", "Diabetes", "Glaucoma", "Cataract", "AMD", "Hypertension", "Myopia", "Other"],
};

export const education = [
  {
    school: "Green University of Bangladesh",
    degree: "Bachelor's Degree in Computer Science & Engineering",
    detail: "Graduated",
    year: "2026",
  },
  {
    school: "Bajitpur Government College",
    degree: "Higher Secondary Certificate · Science",
    detail: "",
    year: "2020",
  },
  {
    school: "Bajitpur Hafez Abdur Razzak Pilot High School",
    degree: "Secondary School Certificate · Science",
    detail: "",
    year: "2018",
  },
];

// Clearer one-line descriptions (from each repo's README) where the GitHub
// description is missing or informal. Others use GitHub's own description.
export const repoNotes: Record<string, string> = {
  "Food-Delivery-App-":
    "Bite — full-stack food delivery platform with Django REST Framework, React, JWT authentication and role-based dashboards.",
};

// Repositories highlighted in the development activity section.
export const featuredRepos = [
  "Food-Delivery-App-",
  "Explainable-Ocular-Disease-Classification-",
  "django-realtime-chat-api",
  "DailyDairyShop",
  "chai-order-system",
];

// Career path shown as a rising chart: short labels only.
export const journey = [
  { when: "Nov 2025", role: "Backend Developer", where: "Python, Django", level: 1 },
  { when: "Jan 2026", role: "Full Stack Developer", where: "Django + React", level: 2 },
  { when: "Jul 2026", role: "ERP Developer", where: "Odoo", level: 3 },
  { when: "Oct 2026", role: "Junior Software Engineer", where: "ERP, whole company", level: 4, now: true },
] as const;

/** Top production automation, shown as decks above the ERP panel. All slides use demo data. */
export type TopWork = {
  id: string;
  index: string;
  area: string;
  icon: "hrms" | "accounting";
  title: string;
  line: string;
  stat: { value: string; label: string };
  slides: number;
  points: string[];
  stack: string[];
};

export const topWork: TopWork[] = [
  {
    id: "final-settlement",
    index: "01",
    area: "HR automation",
    icon: "hrms",
    title: "Final settlement",
    line: "From a leaver's exit to a closed, signed and paid case in one flow. Excel is gone.",
    stat: { value: "20 → 2", label: "minutes per settlement" },
    slides: 7,
    points: [
      "Clearance, payroll check and calculation run in one flow",
      "Every amount on the bill shows the formula behind it",
      "Bill is generated automatically, as PDF or Excel",
      "Five people e-sign in order, and each signature lands on the bill",
      "Batch review: many bills approved in one click",
      "Case closes itself once finance posts the payment",
      "Live dashboard for every case, company and approval stage",
    ],
    stack: ["Odoo 19", "Python", "OWL", "QWeb PDF", "PostgreSQL"],
  },
  {
    id: "onboarding-offboarding",
    index: "02",
    area: "HR automation",
    icon: "hrms",
    title: "Onboarding & offboarding",
    line: "Joining to leaving as one connected employee lifecycle, with clearance and HR letters.",
    stat: { value: "15", label: "HR letters, auto-filled" },
    slides: 6,
    points: [
      "Joining request with tasks for HR, Admin and IT, in order",
      "Joining documents built as PDFs in the background, so saving stays fast",
      "Laptop, mobile and SIM handover tracked until done",
      "One worklist for everyone leaving, by period, company and department",
      "Notice date fills itself from the approved resignation and policy",
      "Four departments clear their own items; the last signature completes it",
      "Finance recoveries flow straight into the final settlement",
      "15 letters from offer to experience letter, e-signed or printed",
    ],
    stack: ["Odoo 19", "Python", "OWL", "Queue jobs", "E-sign"],
  },
  {
    id: "cheque-management",
    index: "03",
    area: "Finance automation",
    icon: "accounting",
    title: "Cheque management",
    line: "Every cheque tracked from the book to the printed leaf, printed on the bank's own cheque.",
    stat: { value: "0.1 mm", label: "print positioning" },
    slides: 6,
    points: [
      "Add cheque books by number range, one row per book",
      "Printed leading zeros kept, overlapping numbers rejected",
      "Every book shows total, issued, available and cancelled",
      "Register with one row per cheque, linked to its payment and journal entry",
      "Preview any cheque before printing",
      "Print designer: every field positioned in millimetres, amount in words fills itself",
      "Alignment test on plain paper first; bank printing unlocks only after it matches",
    ],
    stack: ["Odoo 19", "Python", "Accounting", "QWeb PDF", "PostgreSQL"],
  },
];
