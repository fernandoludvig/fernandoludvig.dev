export const profile = {
  name: "Fernando Ludvig",
  role: "AI Automation Engineer",

  // The line above the fold. It has one job: make a recruiter who has never
  // heard of you understand what you do before they scroll.
  pitch:
    "I build AI agents that work on real systems and real data — CRMs, support desks, public records — and the guardrails, evals and tracing that keep them honest once real people start using them.",

  // Eligibility is the first objection an international recruiter has about a
  // candidate based in Brazil. It is answered here, above the fold, not in a
  // footnote.
  eligibility: {
    headline: "Luxembourg (EU) citizen — no sponsorship required",
    detail:
      "Full right to work across the European Union. Based in Brazil (UTC−3), with a working-hours overlap of 4–5h with the EU and near-full overlap with US Eastern.",
  },

  availability: "Open to remote roles from Brazil, or on-site in Florianópolis",
  availabilityShort: "Remote · Floripa on-site",

  // Fatos curtos para o painel do herói. A prosa completa segue em
  // `eligibility.detail`; estes são os mesmos fatos em formato de tabela.
  base: "Florianópolis, Brazil · UTC−3",
  overlap: "EU 4–5h · US Eastern near-full",

  links: {
    email: "fernandoludvig0804@gmail.com",
    github: "https://github.com/fernandoludvig",
    linkedin: "https://www.linkedin.com/in/fernandoludvig/",
  },

  stack: [
    {
      group: "AI / LLM",
      items: ["Anthropic Claude", "OpenAI", "LangGraph", "LangChain", "MCP", "RAG (pgvector / Supabase)", "Text-to-SQL agents"],
    },
    {
      group: "Evals & observability",
      items: ["Execution-accuracy evals", "LLM-as-judge", "CI eval gates", "Langfuse"],
    },
    {
      group: "Automation",
      items: ["n8n", "Zapier", "Albato", "Make", "REST APIs", "Webhooks", "Google Apps Script"],
    },
    {
      group: "Backend & data",
      items: ["Python", "FastAPI", "DuckDB", "sqlglot", "PostgreSQL", "Supabase", "SQL"],
    },
    {
      group: "Frontend",
      items: ["TypeScript", "React", "Next.js", "Tailwind"],
    },
    {
      group: "Infra",
      items: ["AWS (Lambda, Step Functions, S3, DynamoDB, Bedrock)", "Terraform", "Vercel", "Render", "Docker", "GitHub Actions"],
    },
    {
      group: "Business systems",
      items: ["HubSpot", "Salesforce", "Pipedrive", "GoHighLevel", "Zendesk"],
    },
  ],

  latest: {
    company: "Darwin AI",
    period: "Dec 2025 – Nov 2026",
    what: "Integrated AI agents with customer CRMs, built n8n/Zapier/Albato automations, and tuned agent prompts against real conversation failures.",
  },

  before:
    "Web development (PHP/JS/MySQL) and technical support (Zendesk). The support years are why I design automations around what actually breaks in an operation, not around the happy path.",
} as const;
