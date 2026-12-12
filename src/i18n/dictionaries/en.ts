import type { Dictionary } from "./tr";

const en: Dictionary = {
  meta: {
    title: "Late Breaker — Web Services",
    description:
      "Websites, e-commerce, APIs and cloud infrastructure: end-to-end web services from idea to launch.",
  },
  nav: {
    home: "Home",
    services: "Services",
    about: "About",
    contact: "Contact",
    projects: "Projects",
    cta: "Get a Quote",
    switchLanguage: "Türkçe",
    menu: "Menu",
  },
  hero: {
    eyebrow: "Web services studio",
    title: "We turn your idea into a fast, secure and scalable web product.",
    subtitle:
      "From corporate sites to e-commerce, custom APIs to cloud infrastructure, one team handles the whole journey.",
    primary: "Let's talk about your project",
    secondary: "Explore services",
  },
  services: {
    title: "Our Services",
    subtitle: "A single service or an end-to-end package, depending on what you need.",
    more: "All services",
    empty: "No services to show right now.",
  },
  process: {
    title: "How we work",
    steps: [
      { title: "Discovery", text: "We clarify your goals, users and technical requirements together." },
      { title: "Design", text: "We design the interface and architecture and present them for approval." },
      { title: "Development", text: "We build in short sprints and test at every step." },
      { title: "Launch & Support", text: "We go live, monitor, and keep improving as you grow." },
    ],
  },
  why: {
    title: "Why us?",
    items: [
      { title: "One team, end to end", text: "Design, software and infrastructure in one team, so nothing gets lost." },
      { title: "Transparent process", text: "Weekly demos and an open roadmap: you always know where things stand." },
      { title: "Modern stack", text: "We use long-lived, maintainable and secure technologies." },
    ],
  },
  cta: {
    title: "Planning a new project?",
    text: "Tell us about it in a few sentences and we'll get back to you within 1 business day.",
    button: "Request a quote",
  },
  about: {
    title: "About Us",
    lead: "Late Breaker is a web services team that helps businesses move fast and solid in digital.",
    body: [
      "We start every project by understanding its purpose: who is it for, what does it solve, and how will we measure it?",
      "Then we pick the right technology and grow the product in small steps, guided by your feedback.",
    ],
    valuesTitle: "Our values",
    values: ["Openness", "Quality", "Sustainability", "User focus"],
  },
  contact: {
    title: "Contact",
    subtitle: "Tell us about your project and let's find the best solution together.",
    form: {
      name: "Full name",
      email: "Email",
      company: "Company (optional)",
      service: "Service you're interested in",
      other: "Other",
      servicePlaceholder: "Select",
      budget: "Estimated budget",
      budgets: ["Not sure", "< $2,000", "$2,000 – $5,000", "$5,000 +"],
      message: "Your message",
      consent: "I have read the {link} and agree that my details are processed for this request.",
      consentLink: "Privacy Notice",
      submit: "Send",
      sending: "Sending…",
      success: "Thank you! We received your message and will get back to you soon.",
      error: "Something went wrong. Please check your details and try again.",
      rateLimited: "Too many attempts. Please try again in a little while.",
    },
    errors: {
      name: "Please enter your name (2–100 characters).",
      email: "Please enter a valid email address.",
      service: "Please select a service.",
      message: "Message must be 10–5000 characters.",
      consent: "You need to give consent to continue.",
    },
    infoTitle: "Other channels",
    emailLabel: "Email",
    phoneLabel: "Phone",
    addressLabel: "Address",
    whatsapp: "Message us on WhatsApp",
    hoursLabel: "Working hours",
    hours: "Weekdays 09:00 – 18:00 (GMT+3)",
  },
  footer: {
    tagline: "Websites, e-commerce, APIs and cloud infrastructure: end-to-end web services from idea to launch.",
    pages: "Pages",
    legal: "Legal",
    contactTitle: "Contact",
    privacy: "Privacy Notice",
    cookies: "Cookie Policy",
    rights: "All rights reserved.",
    api: "API",
  },
  projects: {
    title: "Projects",
    subtitle: "A selection of work we've built for clients across different industries.",
    featuredTitle: "Featured projects",
    all: "All projects",
    empty: "We'll be sharing our projects here soon.",
    client: "Client",
    year: "Year",
    visit: "Visit site",
    back: "All projects",
  },
  notFound: {
    title: "Page not found",
    text: "The page you're looking for may have moved or never existed.",
    back: "Back to home",
  },
};

export default en;
