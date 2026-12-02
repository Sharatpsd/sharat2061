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
  tagline: "Give me a messy business problem and I will turn it into software that just works. ERP is my day job, but I am happy in any stack.",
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
  { id: "experience", label: "Experience" },
  { id: "work", label: "Work" },
  { id: "contact", label: "Contact" },
] as const;

export const about = {
  statement: "Give me a problem and I will find a way to turn it into working software.",
  paragraphs: [
    "I am a software engineer from Dhaka. My day job is Odoo ERP: I look after HR for a whole company and work across accounting, sales, purchase and more, with real people relying on it every day.",
    "I started out writing Python and Django APIs and small web apps. ERP taught me to be careful, because when something breaks, somebody's salary or invoice is wrong.",
    "I don't think of myself as an ERP-only person. If a problem needs a web app, an API, a dashboard or a small script, I will build it. I also use AI coding agents a lot, because they make me faster, and I read every line before it ships.",
    "B.Sc. in Computer Science & Engineering, Green University of Bangladesh, 2026.",
  ],
  principles: [
    {
      title: "Understand the problem first",
      body: "I talk to the people who use it before I write anything.",
    },
    {
      title: "Keep it simple",
      body: "Clear data, clear logic, and code that is easy to change later.",
    },
    {
      title: "Build it to last",
      body: "Software that still works well long after launch.",
    },
  ],
};

export const erp = {
  modules: [
    { name: "HRMS", short: "HRMS", body: "HR for the whole company: employees, attendance, leave and payroll." },
    { name: "Accounting & Invoicing", short: "Accounting", body: "Accounts, invoices, payments and financial reports." },
    { name: "Sales & CRM", short: "Sales & CRM", body: "Leads, quotations, orders and customers." },
    { name: "Inventory & Purchase", short: "Inventory", body: "Stock, warehouses, vendors and purchase orders." },
    { name: "Manufacturing (MRP)", short: "MRP", body: "Bills of materials, work orders and production." },
    { name: "Procurement", short: "Procurement", body: "Requisitions, approvals and procurement KPIs." },
  ],
  customization: "Need something Odoo does not do out of the box? I build that too: new screens, reports, workflows and integrations.",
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
    summary: "Promoted to Junior Software Engineer. I look after HR for the whole company and work across the other core Odoo modules.",
    points: [
      "Company-wide HRMS on Odoo",
      "Accounting & Invoicing",
      "Sales & CRM",
      "Inventory & Purchase",
      "Manufacturing (MRP)",
      "Procurement",
      "Custom modules and features",
      "Dashboards and reports",
    ],
    tags: ["Odoo", "Python", "XML", "OWL", "PostgreSQL"],
  },
  {
    company: "In-house ERP team",
    role: "Odoo ERP Trainee",
    unit: "Dhaka",
    period: "15 July 2026 – 14 October 2026",
    summary: "Joined the ERP team and started building Odoo modules for everyday company use.",
    tags: ["Odoo", "Python", "PostgreSQL"],
  },
  {
    company: "Robo Tech Valley",
    companyUrl: "https://www.robotechvalley.com/",
    role: "Python & Django",
    unit: "Full-time",
    period: "January 2026 – June 2026",
    summary: "Built web projects and REST APIs with Python and Django.",
    tags: ["Python", "Django", "Django REST Framework", "PostgreSQL"],
  },
  {
    company: "Robo Tech Valley",
    companyUrl: "https://www.robotechvalley.com/",
    role: "Internship",
    period: "November 2025 – December 2025",
    summary: "Where it started: backend work in Python and Django.",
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
    note: "My main work: all core Odoo modules, plus custom ones.",
    items: ["Odoo 19", "HRMS", "Accounting", "Sales & CRM", "Inventory", "Purchase", "MRP", "Procurement", "Customization", "Python ORM", "XML Views", "OWL"],
  },
  {
    key: "backend",
    title: "Backend",
    note: "APIs and server code with clean structure and secure login.",
    items: ["Django", "Django REST Framework", "REST API", "Node.js"],
  },
  {
    key: "frontend",
    title: "Frontend",
    note: "Clean, responsive screens that connect to the backend.",
    items: ["React.js", "Vite", "HTML5", "CSS3", "Tailwind CSS"],
  },
  {
    key: "languages",
    title: "Languages",
    note: "Python every day, JavaScript for the frontend.",
    items: ["Python", "JavaScript"],
  },
  {
    key: "ai",
    title: "AI Agents",
    note: "I use AI coding agents to plan, build and test faster, and I review every change.",
    items: ["Claude", "Codex"],
  },
  {
    key: "database",
    title: "Database",
    note: "Data models and queries that business logic depends on.",
    items: ["PostgreSQL"],
  },
  {
    key: "tools",
    title: "Tools",
    note: "My daily tools to build, test and ship.",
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
  links: { label: string; href: string }[];
  note?: string;
};

export const projects: Project[] = [
  {
    id: "erp",
    index: "01",
    kind: "Production work",
    title: "ERP automation people actually use",
    description:
      "Things I built for a real company's ERP to replace spreadsheets and manual steps. The code is private, so here is what it does instead.",
    stack: ["Odoo 19", "Python", "OWL", "XML", "PostgreSQL"],
    contributions: [
      "Final settlement for people who leave: calculated automatically, with a printable bill. It used to be Excel.",
      "Cheque register with a visual print designer and amount in words",
      "Salary and tax certificates that employees request themselves",
      "Birthday and anniversary greetings that send themselves",
      "Leave, attendance and payroll reports, plus supervisor dashboards",
      "A full procurement flow and management dashboards for a client ERP",
    ],
    links: [{ label: "See the full work list", href: profile.links.workList }],
    note: "Source code, screenshots and business data stay private.",
  },
  {
    id: "bite",
    index: "02",
    kind: "Full-stack web app",
    title: "Bite — Food Delivery App",
    description:
      "A food delivery app built with Django REST Framework and React, made for the Bangladesh market.",
    stack: ["Django", "Django REST Framework", "React", "Vite", "PostgreSQL", "REST API"],
    contributions: [
      "REST API with JWT login",
      "Restaurants, menus, cart and checkout",
      "Separate dashboards for customers, restaurant owners and delivery staff",
      "Restaurant partner sign-up",
    ],
    links: [
      { label: "Live site", href: "https://bite-bd.onrender.com/" },
      { label: "Source code", href: "https://github.com/Sharatpsd/Food-Delivery-App-" },
    ],
  },
  {
    id: "dairy",
    index: "03",
    kind: "Full-stack web app",
    title: "Daily Dairy Shop",
    description:
      "An online dairy shop with a product catalog, a cart, orders and its own admin panel, built with Django.",
    stack: ["Django", "Python", "Cloudinary", "Google sign-in", "Render"],
    contributions: [
      "Product catalog, search and cart",
      "Order workflow that starts at checkout",
      "Custom admin panel to manage products and orders",
      "Image uploads through Cloudinary and Google sign-in",
    ],
    links: [
      { label: "Live site", href: "https://dailydairyshop-3.onrender.com/" },
      { label: "Source code", href: "https://github.com/Sharatpsd/DailyDairyShop" },
    ],
  },
  {
    id: "odoo",
    index: "04",
    kind: "ERP module",
    title: "Odoo Employee Management",
    description:
      "A custom Odoo 19 module for employees, with ORM operations and custom business workflows.",
    stack: ["Odoo 19", "Python", "XML", "PostgreSQL", "Odoo ORM"],
    contributions: [
      "Employee, department and designation models",
      "Attendance, leave, documents and assets",
      "Multi-step approval workflows",
      "Kanban, list and form views, plus dashboards",
    ],
    links: [{ label: "Source code", href: "https://github.com/Sharatpsd/odoo-employee-management" }],
  },
  {
    id: "research",
    index: "05",
    kind: "Research · Thesis",
    title: "Explainable Deep Learning for Eye Disease Classification",
    description:
      "An explainable deep learning framework that classifies several eye diseases and estimates myopia severity, using eye images from the ODIR-5K dataset.",
    stack: ["Python", "ResNet50", "Transfer learning", "Grad-CAM", "SHAP"],
    contributions: [
      "Finds several eye diseases from one image",
      "ResNet50 model with a custom output layer",
      "Estimates how severe myopia is",
      "Shows why the model decided, with Grad-CAM and SHAP",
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

export const services = [
  { title: "ERP & Odoo", body: "Custom modules, screens and business rules that fit how your company really works." },
  { title: "Backend & APIs", body: "Python and Django code that is clean, secure and easy to build on." },
  { title: "Full-stack web apps", body: "Django on the back, React on the front, working end to end." },
  { title: "Dashboards & reports", body: "Numbers your team can read at a glance." },
  { title: "Workflow automation", body: "Approvals, alerts and reports that replace manual work." },
  { title: "Something else?", body: "Got a strange problem? Tell me. I will figure out the right stack." },
];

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
  "odoo-employee-management":
    "Custom Odoo 19 module for employees, departments, attendance, leave, documents, assets and approval workflows.",
};

// Repositories highlighted in the development activity section.
export const featuredRepos = [
  "Food-Delivery-App-",
  "odoo-employee-management",
  "Explainable-Ocular-Disease-Classification-",
  "django-realtime-chat-api",
  "DailyDairyShop",
  "chai-order-system",
];
