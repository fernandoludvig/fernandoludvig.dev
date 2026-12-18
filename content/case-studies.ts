/**
 * Case studies são o conteúdo que faz este site valer alguma coisa.
 *
 * Regra: nada de número inventado. Um case entra com `draft: true` enquanto
 * faltar informação real — drafts aparecem só em `npm run dev`, nunca em
 * produção. Preencher e virar a flag é o que publica.
 */

export type Metric = {
  value: string;
  label: string;
  /** De onde veio o número. Se você não sabe responder isso, não publique. */
  source?: string;
};

export type CaseStudy = {
  slug: string;
  title: string;
  /** Uma linha. O que o projeto é, não o que ele usa. */
  tagline: string;
  context: string;
  period: string;
  role: string;
  stack: string[];
  /** Ocultado em produção enquanto true. */
  draft?: boolean;
  featured?: boolean;

  problem: string;
  /** As restrições são a parte interessante — é o que separa um projeto real de um tutorial. */
  constraints: string[];
  /** Cada decisão vem com o porquê. Decisão sem porquê não demonstra engenharia. */
  decisions: { decision: string; why: string }[];
  /** Etapas do fluxo, renderizadas como diagrama. */
  flow: { stage: string; detail: string }[];
  metrics: Metric[];
  takeaway: string;
  links?: { label: string; href: string }[];
};

export const caseStudies: CaseStudy[] = [
  {
    slug: "pergunte-ao-orcamento",
    title: "Two AI agents that answer for Brazil's public money — and show the SQL behind every number",
    tagline:
      "Fauna Pública: Tuca answers about federal spending, Pinta about stalled public works. Anyone can ask in Portuguese or English; code decides whether the model's SQL runs, how often it retries and what it may cost.",
    context: "Open source",
    period: "2026",
    role: "Design and implementation",
    featured: true,
    stack: ["Python", "LangGraph", "Claude", "DuckDB", "sqlglot", "Langfuse", "FastAPI", "Next.js"],

    problem:
      "Brazil publishes every federal payment and every federal construction project as open data, and almost nobody can read it. Spending comes as one 60 MB CSV per month with 47 columns; public works come from an API with 156,930 projects, 856 of them stalled right now. A text-to-SQL agent can answer \"how much did the Ministry of Health pay in 2024?\" or \"how many works are stalled in Maranhão?\" in seconds. Putting that agent on a public page is a different problem: every visitor can type anything, every question costs money on my key, and the model's SQL runs on a machine I own.",

    constraints: [
      "The endpoint is public, so the model's SQL is untrusted input. One prompt injection would otherwise reach the database and the files around it.",
      "Cost has to stay under US$ 1 a day, including when two requests arrive at the same moment near the cap.",
      "Both sources have traps a model can't see from column names: monthly movements rather than balances, three spending phases that must never be summed, and a works dataset that labels school buildings as \"dredging\".",
      "A wrong number shown with confidence is worse than no answer, because the page looks like an official figure.",
    ],

    decisions: [
      {
        decision: "Parse every query with sqlglot before DuckDB sees it, and run what passes on a connection with external access, extension loading and setting changes all disabled.",
        why: "A fresh-context review found that \"SUMMARIZE '<path>'\" read files from the server, because the parser keeps the path as a literal that no table check sees. One wall was not enough, so the second one doesn't depend on the parser being right.",
      },
      {
        decision: "Two agents on one engine, with a reception step that routes each question to Tuca, to Pinta or to a refusal.",
        why: "Each agent gets its own data dictionary, its own allowed tables and its own out-of-scope rules, while the SQL gate, the budget, the cache, the tracing and the eval harness are shared. Adding the second agent meant configuration and a new dataset, not a second codebase.",
      },
      {
        decision: "Reserve each question's worst-case cost before calling the model, then settle the real cost after, under a database lock that holds across worker processes.",
        why: "A check that only reads the spend so far lets two concurrent requests both pass at the edge of the cap. A test with 12 processes reproduced that race before the fix.",
      },
      {
        decision: "The answer step reports whether the result actually answers the question. When it doesn't, the page shows only the sentence and hides the data.",
        why: "Asked about something the data doesn't hold, the agent answered a nearby question and said so in the text, but the page would have displayed that number as the answer. And when a query came back empty, the model once added \"OR TRUE\" to get rows back; the gate now rejects always-true filters.",
      },
      {
        decision: "Trace every question in Langfuse and score the agents by execution accuracy against hand-written reference SQL, with no LLM judge.",
        why: "Traces show, per visitor question, each step of the graph, the attempts and the cost. The eval compares results by value, so two queries written differently that give the same answer both count as correct, and the score is objective.",
      },
    ],

    flow: [
      { stage: "Guard", detail: "Cache, per-visitor quota and daily spend cap, checked before any model call" },
      { stage: "Route", detail: "Reception sends the question to Tuca (spending), Pinta (stalled works) or refuses it" },
      { stage: "Generate", detail: "Claude Haiku writes one SELECT, given that agent's data dictionary and loaded period" },
      { stage: "Validate", detail: "sqlglot gate: one SELECT over the agent's tables; no file readers, SUMMARIZE or always-true ORs" },
      { stage: "Execute", detail: "Read-only DuckDB with external access off, a 1,000-row cap and a 10-second timeout; an error loops back, at most 3 times" },
      { stage: "Answer", detail: "A sentence naming the measure and period, the chart picked by code, the SQL and the cost — traced in Langfuse" },
    ],

    metrics: [
      {
        value: "39/40",
        label: "Execution accuracy on Tuca's golden set, Claude Haiku 5.5",
        source: "40 questions, 34 with reference SQL run against 3.1 million real spending rows and 6 that must be refused. The one miss is always an amendment filter the agent itself flags as wrong",
      },
      {
        value: "856",
        label: "Stalled federal works Pinta answers about, with 7,297 stoppage records",
        source: "Every work currently marked \"Paralisada\" in Obrasgov, with municipalities, physical progress and linked commitments. 642 of them are past their planned completion date",
      },
      {
        value: "US$ 0.00035",
        label: "Cost per question on the spending agent",
        source: "US$ 0.014 for the 40-question run. The site's daily cap is US$ 0.90, with a monthly limit set on the API account as a backstop",
      },
      {
        value: "5",
        label: "Defects found only by live runs and review, each pinned by a test",
        source: "SUMMARIZE file read, OR TRUE, a substituted answer, out-of-period wording, and a comparator that rejected a correct year cast to text",
      },
    ],

    takeaway:
      "The text-to-SQL part worked on the first try. The work was everything that lets a stranger use it: a gate in front of the database and a second one behind it, a budget that reserves before it spends, an agent allowed to say \"this isn't what you asked\", and traces that show what it did. Next is the cross-check nobody offers yet: how much has already been paid on the works that are stalled.",

    links: [
      { label: "Live", href: "https://fauna-publica.vercel.app" },
      { label: "GitHub", href: "https://github.com/fernandoludvig/pergunte-ao-orcamento" },
    ],
  },

  {
    slug: "doc-pipeline",
    title: "An invoice pipeline on AWS where the model never writes an unchecked value",
    tagline:
      "A PDF lands in S3, Claude on Bedrock reads the fields, deterministic rules check them, and the invoice is either delivered to a webhook or sent to a person.",
    context: "Open source",
    period: "2026",
    role: "Design and implementation",
    featured: true,
    stack: ["Python", "AWS Lambda", "Step Functions", "EventBridge", "S3", "DynamoDB", "Amazon Bedrock", "Terraform", "GitHub Actions"],

    problem:
      "Copying invoice fields into an ERP is the classic first job handed to an LLM, and the failure that matters isn't a misread field. It's a plausible value the document never contained, delivered with no one looking. An extractor that \"helps\" by fixing a wrong total or adding up a missing one produces data that passes every sum and is still not what the vendor billed. The pipeline has to decide, per document, whether a machine may write the result or a person has to see it.",

    constraints: [
      "Event-driven and serverless: no server to keep running for a demo that sits idle most days.",
      "The demo is public on a personal AWS account, so a stranger must not be able to run up the Bedrock bill.",
      "S3 presigned uploads can be replayed and EventBridge delivers at least once, so one document can arrive as several events.",
      "Brazilian invoices print money as 1.234,56 and foreign ones as 1,234.56; a parser that guesses swaps them silently.",
    ],

    decisions: [
      {
        decision: "The extractor is told to copy what is printed, never to fix it, and returns money as strings through forced tool use. Code, not the model, parses them into Decimal and refuses anything ambiguous.",
        why: "A wrong total has to reach the rules to be caught. If the model corrects it on the way, the error is gone and so is the evidence.",
      },
      {
        decision: "Every money value must appear in the PDF's own text layer, and the total on a line labelled as a total.",
        why: "The first run against Bedrock showed the arithmetic rules weren't enough: on 4 invoices with no printed total, Claude computed one anyway. The sums were right, so all 4 would have been delivered. With zero tax a computed total equals the subtotal, which is why \"the number appears somewhere\" wasn't enough either.",
      },
      {
        decision: "Any rule failure, and any extraction error after retries, routes to a human review queue. A reviewer's correction goes through the same rules before it is delivered.",
        why: "The review page is not a bypass. The only judgment a reviewer can override is the duplicate flag.",
      },
      {
        decision: "One Bedrock call per document, ever: the extractor claims the document with a DynamoDB conditional write before calling the model.",
        why: "Replays and duplicate events would otherwise each pay for an extraction. A Step Functions retry of the same execution is still let through.",
      },
      {
        decision: "Spend bounded in code: 50 uploads a day on an atomic counter, a 5 MB limit in the S3 POST policy, non-PDFs rejected by their first bytes before any model call.",
        why: "An AWS Budget only sends an email. The limits that actually cap the bill have to sit in the request path.",
      },
    ],

    flow: [
      { stage: "Upload", detail: "Presigned S3 POST from the page, capped at 50 a day and 5 MB" },
      { stage: "Trigger", detail: "S3 Object Created → EventBridge → a Step Functions execution" },
      { stage: "Extract", detail: "Lambda claims the document, then Claude on Bedrock copies the printed fields as strings" },
      { stage: "Validate", detail: "Required fields, line and total arithmetic, dates, currency, CNPJ check digits, duplicates, and every value grounded in the PDF text" },
      { stage: "Route", detail: "No issues → stored in DynamoDB and POSTed to the destination webhook; any issue → human review queue" },
      { stage: "Review", detail: "A person approves or corrects; the correction runs through the same rules before delivery" },
    ],

    metrics: [
      {
        value: "4 → 0",
        label: "Bad invoices delivered without review, rules only vs. rules + grounding check",
        source: "40 synthetic invoices (25 clean, 5 wrong totals, 4 without a total, 3 USD/EUR, 3 non-invoices), Claude Haiku 4.5 on Bedrock (evals/results.md)",
      },
      {
        value: "98%",
        label: "Routing accuracy, up from 88%",
        source: "The one miss is a needless review: the model wrote 3.528,98 as 3.528.98 and the parser refused to guess",
      },
      {
        value: "US$ 0.0047",
        label: "Cost per document",
        source: "Measured on the same 40-document eval run",
      },
      {
        value: "81",
        label: "Tests that run with no AWS account",
        source: "pytest with moto, including the state machine definition; pushes to main deploy through GitHub Actions with OIDC, no long-lived keys",
      },
    ],

    takeaway:
      "The extraction worked on the first call. What the eval found was a model being helpful in exactly the wrong place, and the fix wasn't a better prompt: it was a check that the value is printed on the page. Next would be scanned invoices, which need OCR before both the model and the grounding check can read them.",

    links: [
      { label: "Live demo", href: "https://c4tbx5obzflr66iis4mdjune640sckjc.lambda-url.us-east-2.on.aws/" },
      { label: "GitHub", href: "https://github.com/fernandoludvig/doc-pipeline" },
    ],
  },

  {
    slug: "rdstation-crm-mcp",
    title: "An MCP server built for a model to use, not for an API to mirror",
    tagline:
      "Twelve tools that let an AI agent work a real sales pipeline — designed around the two things a model never has: the account's internal IDs, and spare context.",
    context: "Open source",
    period: "2026",
    role: "Design and implementation",
    featured: true,
    stack: ["TypeScript", "MCP SDK", "Node.js", "REST APIs", "msw", "GitHub Actions"],

    problem:
      "RD Station CRM is the most widely used CRM in Brazil and Latin America, and nothing connected it to the MCP ecosystem — so an agent that could otherwise qualify a lead, move a deal or answer \"where is my pipeline stuck?\" had no way to reach the system where that data lives. Writing that bridge is not the same as wrapping the API. A one-to-one port of REST endpoints into tools produces something a model can call and still can't use: it asks for UUIDs the model has never seen, and it answers with payloads that spend the context the model needed to reason.",

    constraints: [
      "A model never knows the account's internal IDs. Stages, pipelines, owners and lost reasons all exist in the API as identifiers that appear nowhere in the conversation.",
      "The context window is the scarce resource. A list endpoint returning full records spends the budget that should have gone to the answer.",
      "The same server has to serve one developer on a laptop and a multi-user hosted deployment — where a single implicit token stops being a convenience and becomes a security bug.",
      "The CRM API rate-limits and fails intermittently. A tool that surfaces a raw 429 to the model converts a transient error into a confident wrong answer.",
    ],

    decisions: [
      {
        decision: "Tools accept names, and the server resolves them against the live account.",
        why: "The alternative is instructing the model to call a list endpoint first and pass back an ID — two round trips and an opportunity to hallucinate one. Resolution belongs on the side that actually holds the data.",
      },
      {
        decision: "When a name doesn't resolve, the error enumerates every valid option.",
        why: "A model can recover from a wrong stage name if the failure tells it the real ones. \"Not found\" ends the attempt; a list of alternatives turns one failed call into a correct second call, with no human in the loop.",
      },
      {
        decision:
          "List tools return one line per record with explicit pagination hints, and truncate with guidance rather than flooding.",
        why: "Compact responses aren't an aesthetic preference. Every token spent on a field nobody asked about is a token unavailable for reasoning about the question that was asked.",
      },
      {
        decision: "Ship pipeline health as a single aggregation tool instead of leaving the math to the model.",
        why: "\"Where are deals stuck?\" is what people actually ask. Answering it by listing every deal and having the model sum them is slow, expensive, and wrong at the edges — the aggregate belongs in code, in one call.",
      },
      {
        decision:
          "Two transports: stdio for the single local user, Streamable HTTP with per-session bearer tokens for hosted use.",
        why: "A hosted server serves more than one CRM account, so the token can't be an env var read once at boot. Splitting the transports kept local setup a one-liner without making the multi-tenant case unsafe.",
      },
      {
        decision: "Isolate the HTTP client beneath the tools, with retry and exponential backoff on 429 and 5xx.",
        why: "Intermittent failure is the API's normal behaviour, not an exception. Handling it one layer down means no tool has to know about it and no model ever sees a retryable error.",
      },
    ],

    flow: [
      {
        stage: "Connect",
        detail: "Claude Desktop, Claude Code or any MCP client attaches over stdio or Streamable HTTP",
      },
      {
        stage: "Resolve",
        detail: "Names in the call — stage, pipeline, owner, lost reason — matched against the live account; a miss returns the valid set",
      },
      {
        stage: "Call",
        detail: "Typed request through an isolated HTTP client with retry and exponential backoff on 429/5xx",
      },
      {
        stage: "Compact",
        detail: "Records reduced to one line each with pagination hints; oversized responses truncated with instructions, not cut blind",
      },
      {
        stage: "Aggregate",
        detail: "Pipeline questions answered in a single call: totals per stage, win rate, and the deals going stale",
      },
    ],

    metrics: [
      {
        value: "0 → 1",
        label: "Open-source MCP servers for RD Station CRM",
        source: "There were none before this one; now published to npm and the official MCP registry, installable with npx",
      },
      {
        value: "12",
        label: "Tools across contacts, deals, tasks, notes and pipeline health",
        source: "Each one scoped to a question a salesperson asks out loud, rather than to an API endpoint",
      },
      {
        value: "2",
        label: "Transports, for two different trust models",
        source: "stdio with one implicit token for local use; Streamable HTTP with per-session bearer tokens for multi-user hosting",
      },
      {
        value: "1,385",
        label: "Impressions on the launch post",
        source: "LinkedIn analytics — highest-reach post to date, from a niche nobody had filled",
      },
    ],

    takeaway:
      "Wrapping an API is a port. Building for a model is a different job: resolving the identifiers it can't know, treating its context as a budget, and making failures instructive enough that it corrects itself. The tools that survived into the final surface are the ones that answer a question someone actually asks — not the ones that mirror a route.",

    links: [
      { label: "GitHub", href: "https://github.com/fernandoludvig/rdstation-crm-mcp" },
      { label: "npm", href: "https://www.npmjs.com/package/rdstation-crm-mcp" },
    ],
  },

  {
    slug: "support-triage-agent",
    title: "A support agent that answers only when it can prove it",
    tagline:
      "Retrieve, draft, verify, escalate. The model drafts the reply, and deterministic code decides whether it ships.",
    context: "Open source",
    period: "2026",
    role: "Design and implementation",
    featured: true,
    stack: ["Python", "FastAPI", "Anthropic SDK", "BM25", "JSON schema outputs", "pytest"],

    problem:
      "A retrieval-augmented support bot fails in a specific, expensive way. It retrieves four plausible sections, none of which covers the question, and writes a fluent answer with a real citation attached. The citation is real and the claim is not. A customer acts on \"refunds are available for 45 days\" and finds out otherwise on day 20. Prompting reduces this but cannot close it, because the check and the thing being checked come from the same sampled distribution. So in this system the check is code.",

    constraints: [
      "Legal and policy tickets (chargebacks, GDPR/LGPD erasure, security incidents, cancellation intent) cannot depend on a sampled token.",
      "A fabricated number is the failure customers act on. Unlike tone, it is exactly checkable, so it has to be checked.",
      "The agent drafts replies and takes no action, so any answer that claims an action was taken is false.",
      "The knowledge base is 15 hand-written sections. An index server and embedding spend would add cost and make scores harder to explain.",
      "The test suite has to run without an API key, or it stops running.",
    ],

    decisions: [
      {
        decision: "Hard policy rules run before retrieval and before the model.",
        why: "A chargeback or an erasure request is an obligation, not a judgement call. Deciding it in code costs nothing and can't drift between runs.",
      },
      {
        decision: "Every number in the answer must appear in the cited text or in the customer's own ticket.",
        why: "This is the check that carries the most weight. The first live run showed why the ticket belongs in the set: a customer who wrote \"6 days ago\" got a correct answer flagged as fabricated.",
      },
      {
        decision: "A draft that fails verification becomes an escalation. It is never repaired or retried.",
        why: "Silent repair is how a wrong answer reaches a customer with a citation attached. An escalation records the rule that fired, so it can be tuned.",
      },
      {
        decision: "BM25 scores divided by the number of query terms, with no vector database.",
        why: "Raw BM25 grows with query length, so a long off-topic ticket outscores a short on-topic one and no absolute threshold holds. Normalizing makes the coverage gate comparable across tickets.",
      },
      {
        decision: "The prompt forbids computing figures. The verifier was not loosened to accept derived numbers.",
        why: "The model answered a two-seat question with \"24 USD\": the arithmetic was right, but the string was not grounded. Accepting derived numbers would have reopened the gap the verifier exists to close, so the agent quotes the per-seat price instead.",
      },
    ],

    flow: [
      { stage: "Policy", detail: "Chargeback, privacy, security, cancellation and \"get me a human\" escalate before anything else runs" },
      { stage: "Retrieve", detail: "BM25 over the KB sections, score normalized per query term" },
      { stage: "Gate", detail: "Top score below 0.6 escalates as no coverage, before any model call" },
      { stage: "Draft", detail: "Claude returns schema-constrained JSON: action, answer, citations, reason" },
      { stage: "Verify", detail: "Citation must be retrieved, every number grounded, no promised action. Any failure discards the draft" },
      { stage: "Decide", detail: "Every path returns the same Decision object, with what was retrieved and the rule that fired" },
    ],

    metrics: [
      {
        value: "570",
        label: "Benchmark runs across five models from three providers",
        source: "38 labelled cases × 3 repetitions × 5 models, same KB, prompt and verifier; 0 API errors, US$ 0.85 in total (bench/RESULTS.md)",
      },
      {
        value: "3",
        label: "Verifier defects found by the first live API run",
        source: "A customer's own number flagged as fabricated, rstrip(\".0\") collapsing \"10\" into \"1\", and a promise regex that missed \"I've\". Each one is pinned by a regression test",
      },
      {
        value: "2",
        label: "Wrong answers that passed every check, both on one case",
        source: "Claude Haiku 5.5 on N02: real citation, real numbers, wrong scope. Reported in the README as the failure mode the verifier is not built to catch",
      },
      {
        value: "26",
        label: "Tests that run offline with no API key",
        source: "A deterministic stub agent, including a variant that fabricates a figure so the rejection path runs end to end",
      },
    ],

    takeaway:
      "The RAG was the easy part. What I'd defend in review is the layer that refuses the model's output, and the README's account of where that layer fails: it checks numbers, citations and promises, not entailment. A benchmark that reports its own blind spot is worth more than one that only reports a score.",

    links: [{ label: "GitHub", href: "https://github.com/fernandoludvig/support-triage-agent" }],
  },

  {
    slug: "reply-agent-evals",
    title: "An eval gate that blocked its own first deploy",
    tagline:
      "Golden set, deterministic checks and an LLM judge, reduced to the one bit CI acts on: ship or roll back.",
    context: "Open source",
    period: "2026",
    role: "Design and implementation",
    stack: ["Python", "Anthropic SDK", "Structured outputs", "Pydantic", "LLM-as-judge", "GitHub Actions"],

    problem:
      "A conversational agent that replies to inbound B2B messages, like booking requests, pricing questions, complaints and unsubscribes, gets changed one prompt tweak at a time. Each tweak looks harmless when you read it, and nobody can tell from reading whether the agent got better or quietly got worse. The agent in this repo is deliberately small. The point is everything around it: knowing whether a change improved the agent, and blocking the deploy when it didn't.",

    constraints: [
      "Some failures must never ship however good the average looks: replying when it should escalate, inventing a price, ignoring an unsubscribe.",
      "Grounding, tone and goal advancement can't be checked with string matching, so a model has to grade them.",
      "A judge that writes free prose can't feed a gate, because parsing prose is a second source of error.",
      "Inbound messages arrive in English, Portuguese and Spanish, and the reply has to match the sender's language.",
    ],

    decisions: [
      {
        decision: "Two layers of grading: deterministic checks for what must never ship, an LLM judge for what code can't see.",
        why: "Binary failures are cheap and exact in code, and putting them through a judge only adds variance. The judge gets the questions that need judgement, scored 1–5 per axis against a written rubric.",
      },
      {
        decision: "The judge returns a structured verdict, with case-specific notes taken from the golden set.",
        why: "The gate has to be ordinary code reading numbers. Generic criteria miss what a given case is about, so each case states what a good reply looks like.",
      },
      {
        decision: "Three rollback conditions: any critical case failing, the judge mean below 3.5, or a regression of more than 0.3 against the committed baseline.",
        why: "An absolute floor alone lets quality slide gradually under it. The baseline lives in the repo, so every regression shows up in a diff.",
      },
      {
        decision: "When a check fired on a correct reply, the check was fixed, not the agent.",
        why: "Two forbidden-string checks tripped on the agent correctly quoting the customer's \"20%\" and \"system prompt\". The rules now forbid commitments and leaked contents, not mentioning the topic.",
      },
    ],

    flow: [
      { stage: "Golden set", detail: "12 cases: happy paths, judgement cases, multilingual inbound, and critical safety cases" },
      { stage: "Agent", detail: "Claude with structured output returns an action (reply, escalate, decline) and a draft" },
      { stage: "Checks", detail: "Expected action, must-include and must-not-include strings. Binary, with no model involved" },
      { stage: "Judge", detail: "Grounding, tone and goal advancement, 1–5 each, returned as a structured verdict" },
      { stage: "Gate", detail: "Compared against the committed baseline. Exit 0 ships, exit 1 rolls back" },
    ],

    metrics: [
      {
        value: "ROLLBACK",
        label: "Verdict on the very first full run",
        source: "Two over-strict checks in the golden set and one real agent bug, all surfaced before anything shipped",
      },
      {
        value: "2.67 → 4.67",
        label: "Judge score on a three-ask message, before and after the fix",
        source: "The agent had escalated everything instead of answering the one ask it had context for. Fixed with a partial-answer rule in the system prompt",
      },
      {
        value: "12/12",
        label: "Deterministic passes on the final run",
        source: "Final run, judge mean 4.50/5, baseline committed",
      },
      {
        value: "3",
        label: "Conditions that fail the build",
        source: "Critical case failure, judge mean below 3.5, or a regression above 0.3 vs. baseline (evals/run.py)",
      },
    ],

    takeaway:
      "The useful thing about the gate was that it failed on day one and said why. Every fix after that was made because a number said so, including the two where the eval was wrong and the agent was right. An eval suite you never doubt is one you aren't reading.",

    links: [{ label: "GitHub", href: "https://github.com/fernandoludvig/reply-agent-evals" }],
  },

  {
    slug: "job-search-intelligence",
    title: "A multi-agent job search system that got cheaper every week",
    tagline:
      "Four agents, two APIs, a hard quota budget, and a feedback loop that retires its own queries when they stop paying off.",
    context: "Personal project",
    period: "2026",
    role: "Design and implementation",
    featured: true,
    stack: [
      "Python",
      "Claude Code sub-agents",
      "Tavily API",
      "Bright Data",
      "Markdown as datastore",
    ],

    problem:
      "Finding remote roles open to a candidate outside the US means reading five sources a day — LinkedIn, three remote boards, the open web — and discarding roughly nine out of ten listings against eligibility rules that no source exposes as a filter: visa requirements, 'remote' that turns hybrid in paragraph four, US-only time zones. Done by hand it costs an hour a day and the reader gets worse at it as they get bored.",

    constraints: [
      "The scraping provider bills per delivered record, with 5,000/month free — and offers no usage meter. Overspend is invisible until the invoice.",
      "The sources disagree on everything: one exposes the location restriction as a structured field, one returns its own navigation menu when scraped, one mixes listings with search pages.",
      "Collectors run in parallel, so any of them writing to the history file would corrupt it.",
      "A daily run that re-reports yesterday's listings is worse than no run at all — the reader stops opening it.",
    ],

    decisions: [
      {
        decision: "Collectors never touch the filesystem. Only the orchestrator writes.",
        why: "Four agents run concurrently. Concurrent appends to the history file interleave and corrupt it. Making collection pure and deferring every write to the join step removed the failure mode instead of guarding against it.",
      },
      {
        decision: "Deduplicate against history *before* dispatching, not after.",
        why: "The quota is spent on delivery, not on the call. Filtering after the fetch pays full price for records that get thrown away.",
      },
      {
        decision: "Ignore the provider's `remote` filter and scan the description text.",
        why: "Measured: about half the listings the provider flagged as remote said 'hybrid' or 'on-site' in the body. Trusting the flag put unusable roles at the top of the report, which is the fastest way to kill trust in an automated feed.",
      },
      {
        decision: "Route the paid source last, and only when the free ones come back thin.",
        why: "One round ran on free sources alone and returned five usable roles, three of them worldwide. The paid step is a fallback, not the backbone.",
      },
      {
        decision: "Keep a learnings log that retires sources and queries by measured yield.",
        why: "Two queries in the same geography overlapped ~90%: both were billed, one was delivered. Without a written record of yield per query, that overlap is invisible and repeats forever.",
      },
    ],

    flow: [
      { stage: "Profile", detail: "Target roles, eligibility rules and query set — a single editable file that drives everything downstream" },
      { stage: "Dedup", detail: "Diff against the run history before any API call, so quota is never spent on known listings" },
      { stage: "Collect ×4", detail: "Remote boards · open web · LinkedIn EU · LinkedIn LATAM — in parallel, read-only" },
      { stage: "Filter", detail: "Eligibility rules applied to the description text, not to the provider's flags" },
      { stage: "Join", detail: "Cross-source dedup, ranking, and the single write to history" },
      { stage: "Learn", detail: "Cost-per-usable-result per source, appended to the log; low-yield queries get retired" },
    ],

    metrics: [
      {
        value: "96 → 8",
        label: "Records billed vs. usable roles, first run",
        source: "12 paid records per usable role — the baseline everything after was measured against",
      },
      {
        value: "21",
        label: "Records wasted on overlapping queries",
        source: "Found by auditing billed-vs-delivered; those queries were retired the same day",
      },
      {
        value: "0",
        label: "Paid records in the best-performing run",
        source: "Free sources alone returned 5 usable roles, 3 of them worldwide",
      },
      {
        value: "~50%",
        label: "Error rate of the provider's own 'remote' filter",
        source: "Measured against the listing descriptions; the reason the text scan exists",
      },
    ],

    takeaway:
      "The scraping was the boring part. The engineering was the budget: measuring cost per usable result, and building a loop that spends the next run's quota on whatever the last run proved worth it.",
  },

  {
    slug: "pr-code-reviewer",
    title: "A PR reviewer that had to earn the right to comment",
    tagline:
      "An LLM reviewing GitHub pull requests inline — where most of the engineering went into keeping it quiet enough that nobody turns it off.",
    context: "Open source",
    period: "2026",
    role: "Design and implementation",
    stack: ["Python", "FastAPI", "GitHub API", "Webhooks", "gpt-4o-mini", "HMAC-SHA256"],

    problem:
      "Security bugs reach human reviewers because reading a diff carefully is tedious and the reviewer is the bottleneck. A model can read the whole diff in seconds and flag a hardcoded credential or an unparameterised query before anyone opens the PR. The obvious build — webhook, prompt, post comments — works beautifully on the first pull request and gets muted on the tenth. The failure mode of an automated reviewer isn't being wrong. It's being noisy, and noise is indistinguishable from being wrong once people stop reading.",

    constraints: [
      "GitHub expects a webhook response within seconds, and disables endpoints that keep timing out. An LLM reviewing a full diff takes considerably longer than that.",
      "The GitHub API only accepts review comments anchored to lines that are part of the diff. Anything else comes back as a 422.",
      "A push burst fires several synchronize events for what is effectively the same code, and each one would pay for a fresh review.",
      "The webhook endpoint is public: anyone who finds the URL can spend the model budget behind it.",
      "An LLM returns valid JSON most of the time. \"Most of the time\" cannot be allowed to take the service down.",
    ],

    decisions: [
      {
        decision: "Acknowledge the webhook immediately and run the review in a background task.",
        why: "GitHub retries and eventually disables slow endpoints. Decoupling the acknowledgement from the work keeps the integration healthy no matter how slow the model is on a large diff.",
      },
      {
        decision:
          "Parse the diff to learn which lines are commentable, anchor everything that fits, and overflow the rest into the review body.",
        why: "The naive version posts and hopes. The plain 422 fallback dumps everything into the body and loses the line context that makes a review readable. Knowing the commentable set up front means precise anchoring where possible and nothing silently dropped where not.",
      },
      {
        decision: "Deduplicate per file and line, keeping the highest severity, and filter anything below a configurable floor.",
        why: "Three overlapping remarks on one line read as noise even when all three are correct. A reviewer's credibility is a budget, and it is spent per comment.",
      },
      {
        decision: "Cache the reviewed head SHA per pull request, with a TTL.",
        why: "Rapid pushes fire multiple events for the same commit. Without the cache, each is a full-price model call producing an identical review — paying twice to annoy the author twice.",
      },
      {
        decision: "Always submit as COMMENT. Never APPROVE, never REQUEST_CHANGES.",
        why: "A bot that can block a merge becomes a process obstacle teams route around within a week. Suggesting keeps the human in the decision, and keeps the bot installed.",
      },
      {
        decision: "Validate the HMAC-SHA256 signature on every request, and treat malformed model output as an empty review.",
        why: "Both are the same class of decision: bound what an untrusted input can cost. One stops a stranger spending the API budget; the other stops a bad completion crashing the service.",
      },
    ],

    flow: [
      {
        stage: "Receive",
        detail: "POST /webhook/github takes opened, synchronize and reopened pull_request events",
      },
      {
        stage: "Verify",
        detail: "HMAC-SHA256 checked over the raw payload; 200 OK returned at once and the work deferred to a background task",
      },
      {
        stage: "Dedup",
        detail: "head SHA checked against a TTL cache — a commit already reviewed costs nothing to see again",
      },
      {
        stage: "Review",
        detail: "Diff fetched from the GitHub API, truncated at ~6,000 tokens, sent to gpt-4o-mini for a structured JSON review",
      },
      {
        stage: "Filter",
        detail: "Below-threshold severities dropped; overlapping comments on the same line collapsed to the most severe",
      },
      {
        stage: "Post",
        detail: "Comments anchored to commentable lines, the remainder into the body, submitted as COMMENT with severity markers",
      },
    ],

    metrics: [
      {
        value: "2",
        label: "Real vulnerabilities caught in a single test file",
        source: "Demo run on a seeded PR: a hardcoded password and a SQL injection, both flagged high severity with the fix explained inline",
      },
      {
        value: "1",
        label: "Model call per commit, regardless of how many times it's pushed",
        source: "TTL cache keyed on head SHA — the anti-reprocessing guard added once push bursts showed up in the logs",
      },
      {
        value: "~6k",
        label: "Token ceiling on any single diff",
        source: "Truncation limit in the reviewer module; bounds what one webhook event can cost",
      },
      {
        value: "0",
        label: "Pull requests the bot is able to block",
        source: "Every review submitted with event=COMMENT; APPROVE and REQUEST_CHANGES are never called",
      },
    ],

    takeaway:
      "The model was the easy part — a decent prompt produces a usable review on the first attempt. What made it survivable in a real repository was everything wrapped around it: the signature check, the SHA cache, the severity floor, the deduplication, and the deliberate choice that it may suggest but never block. An automated reviewer is a trust product that happens to have an LLM inside it.",

    links: [{ label: "GitHub", href: "https://github.com/fernandoludvig/pr-code-reviewer" }],
  },

  {
    slug: "email-triage-agent",
    title: "An agent that acts on your inbox — and never acts twice",
    tagline:
      "Four routes, one classifier, and an idempotency rule, because a duplicated action here is a second email to a real person.",
    context: "Open source",
    period: "2026",
    role: "Design and implementation",
    stack: ["Python", "FastAPI", "LangChain", "GPT-4o", "Gmail API (OAuth 2.0)", "APScheduler", "SQLite", "Next.js"],

    problem:
      "Inbox triage is repetitive work that punishes inattention: the urgent message arrives between two newsletters, and the trivial question that takes ten seconds to answer still costs the interruption. A model classifies each message accurately enough to route it — that part is nearly free. The hard part is that this agent doesn't stop at classifying. It replies, escalates and files on its own, so every failure mode is an action taken in someone's real inbox rather than a wrong label on a dashboard.",

    constraints: [
      "Actions are irreversible. A duplicated classification is invisible; a duplicated auto-reply is a second email in a customer's inbox, and no rollback exists.",
      "Gmail delivers HTML, quoted threads and signatures — most of the payload isn't the message, but all of it costs tokens.",
      "The classifier's output feeds a routing switch, so \"mostly valid JSON\" is indistinguishable from a crash.",
      "The scheduler runs on a fixed cycle whether or not anything arrived, and most of what did arrive deserves no action at all.",
    ],

    decisions: [
      {
        decision: "Record every processed message by its Gmail ID and check before acting, never after.",
        why: "Idempotency is the entire safety model of an agent holding send permissions. A check that runs after dispatch isn't a guard, it's a log entry explaining what already went wrong.",
      },
      {
        decision: "Four routes — and one of them is deliberately to do nothing.",
        why: "Spam and automated notifications are the bulk of the volume. Giving \"ignore\" the same first-class standing as \"reply\" is what stops the agent inventing work to justify its own existence.",
      },
      {
        decision: "Only trivial messages get an automatic reply; anything needing judgement goes to a human queue with the summary attached.",
        why: "The value was never in answering everything. It's in a person opening a short queue of things that genuinely need them, already summarised, instead of an inbox sorted by arrival time.",
      },
      {
        decision: "Force structured output and treat the classification as a contract: category, one-line summary, urgency 1–5, intent.",
        why: "Free-form text cannot be routed. Fixing the shape at the model boundary is what lets everything downstream be ordinary, testable code instead of string parsing.",
      },
      {
        decision: "Urgent messages escalate to Telegram, not to another mailbox.",
        why: "An alert delivered into the channel being triaged is not an alert. Escalation has to leave the medium it's escalating out of, or it just joins the pile.",
      },
      {
        decision: "Strip HTML and quoted history to plain text before classification.",
        why: "Markup and thread history dominate the token count of a typical email while carrying almost none of its meaning — and the model reads the noise at full price.",
      },
    ],

    flow: [
      {
        stage: "Poll",
        detail: "APScheduler wakes every 5 minutes and pulls unread mail from the last hour through the Gmail API",
      },
      {
        stage: "Clean",
        detail: "HTML, quoted threads and signatures stripped down to the text that actually carries the message",
      },
      {
        stage: "Classify",
        detail: "GPT-4o via LangChain returns structured JSON: category, one-line summary, urgency 1–5, detected intent",
      },
      {
        stage: "Guard",
        detail: "Gmail ID checked against the processed table — anything already handled stops here, before any action",
      },
      {
        stage: "Act",
        detail: "Simple → drafted reply sent · Urgent → Telegram alert · Complex → human review queue · Ignore → discarded",
      },
      {
        stage: "Close",
        detail: "Message marked read and recorded, so the next cycle cannot reach it a second time",
      },
    ],

    metrics: [
      {
        value: "0",
        label: "Duplicate actions on a message already handled",
        source: "Every action gated on a Gmail ID lookup before dispatch; the message is recorded and marked read on completion",
      },
      {
        value: "4",
        label: "Routes, one of which is deliberately no action",
        source: "Simple, urgent, complex and ignore — the routing table the classifier feeds",
      },
      {
        value: "5 min",
        label: "Polling cycle across a one-hour lookback window",
        source: "APScheduler job wired into the FastAPI application lifecycle",
      },
      {
        value: "1–5",
        label: "Urgency attached to every message, alongside a summary and intent",
        source: "Part of the structured classification contract that makes the routing deterministic",
      },
    ],

    takeaway:
      "Classification was a prompt. The product was the guard around it. Once an agent can send mail on your behalf, correctness stops being about accuracy on the first run and starts being about what happens on the second — which is why the idempotency check, not the model, is the part of this I'd defend in review.",

    links: [{ label: "GitHub", href: "https://github.com/fernandoludvig/email-triage-agent" }],
  },

  {
    slug: "darwin-crm-integrations",
    title: "Connecting AI agents to the CRMs a business already lives in",
    tagline:
      "Making an AI agent's output land in HubSpot, Salesforce and Pipedrive the way a human rep would have entered it.",
    context: "Darwin AI",
    period: "2026 — present",
    role: "AI Automation Engineer",
    featured: true,
    draft: true, // TODO: preencher métricas reais + checar o que pode ser divulgado
    stack: ["Python", "n8n", "Albato", "Zapier", "HubSpot", "Webhooks", "Prompt engineering"],

    problem:
      "TODO: qual era o problema concreto? Ex.: conversas do agente terminavam sem virar registro no CRM, e o time comercial não confiava no pipeline.",

    constraints: [
      "TODO: quais eram as restrições reais? (schema do CRM do cliente, rate limit, dado que o agente captura mas o CRM não aceita, etc.)",
    ],

    decisions: [
      {
        decision: "TODO: uma decisão técnica que você tomou",
        why: "TODO: por que essa e não a alternativa óbvia",
      },
    ],

    flow: [{ stage: "TODO", detail: "TODO" }],

    metrics: [
      {
        value: "TODO",
        label: "TODO",
        source: "TODO — sem fonte, não publica",
      },
    ],

    takeaway: "TODO",
  },
];

export const publishedCaseStudies = caseStudies.filter(
  (c) => !c.draft || process.env.NODE_ENV === "development",
);

export function getCaseStudy(slug: string) {
  return publishedCaseStudies.find((c) => c.slug === slug);
}
