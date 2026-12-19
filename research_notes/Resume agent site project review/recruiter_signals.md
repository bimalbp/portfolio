# How hiring audiences judge portfolio projects from senior engineering leadership candidates (Dec 2026)

Method note: in this session I could only use web search. Every page fetch (dev.to, techinterview.org, hnshowcase.com) failed because those hosts are blocked by the network allowlist. So the findings below come from search-result snippets and summaries, not from reading full articles. The evidence is mostly practitioner blogs, vendor content and surveys sponsored by staffing or HR vendors. I found no rigorous, independent study of how hiring managers judge side projects from EM or director candidates. Treat everything here as directional.

## 1. Do side projects matter for EM / manager-of-managers candidates, and when?

### Takeaway
For experienced managers, a side project is a minor, optional, tie-breaking signal. It never substitutes for leadership track record or interview performance. Where it helps is in answering a specific doubt: "is this manager still technical / can they ship?", or "do they really understand AI-native engineering?". For a manager-of-managers role, hiring loops focus on growing leaders, organisation design and technical judgment that peers vet. A project helps only if it is framed to evidence those things.

### Cited Findings
- An engineering manager with more than ten years of hiring experience says side projects are "NOT a requisite for being qualified for a job," but can be a good way to show additional learning. Another author argues that having or lacking one should not be a yes/no criterion. — [Do Hiring Managers Value Side Projects? (HackerNoon)](https://hackernoon.com/lite/do-hiring-managers-value-side-projects-fi103wrs) (older piece, date not confirmed, likely before 2023)
- Side projects matter most for filling gaps, showing skills the day job doesn't show, or signalling engineering taste. A senior candidate should ask whether a project teaches the interviewer anything beyond the work-history bullets. — [techinterview.org: Side Projects and Open Source on Engineering Resumes](https://www.techinterview.org/post/3233474610/side-projects-open-source-engineering-resume/) (snippet only, could not fetch)
- Practitioners on Blind report that after 2–3 years of experience, interviewers stopped asking about side projects and focused on work history. — [Blind thread](https://www.teamblind.com/post/side-projects-5ug0y8na) (anecdotal)
- For management roles, discussing how you handled customers, projects and team dynamics carries more weight than how polished the project is. — [Dev Leader Weekly: Side Projects and Soft Skills in Interviews](https://weekly.devleader.ca/p/side-projects-and-soft-skills-in)
- Director-level hiring advice focuses on whether the candidate has developed managers into directors ("'I had good managers' is different from 'I developed managers into directors'"). Technical depth is vetted by having architects or principal engineers assess architecture and design skills (Ken Pickering, VP Eng, Starburst). — [Plato: Hiring for a Director of Engineering](https://www.platohq.com/articles/hiring-for-a-director-of-engineering-1293717050); [daily.dev recruiter: Director of Engineering](https://recruiter.daily.dev/roles/director-of-engineering)
- When a manager's technical currency is in question, the hiring manager's practical worry is "can this person ship?". A recruiting-firm blog says concern grows after about 3 years in management without deliberate technical upkeep. It also says a "polished GitHub repository with a clear README, architecture decisions documented, and evidence of iteration" persuades more than course certificates, and that open-source contributions are the strongest signal because they are public, timestamped and reviewable. — [Apollo Technical](https://www.apollotechnical.com/?p=55139) (recruiting-firm blog, lower authority)
- The Pragmatic Engineer has written about EMs staying technical ("Staying technical as an engineering manager", May 2023, paywalled), including activities outside work hours. The snippet did not show a direct hiring-signal claim. — [The Pragmatic Engineer: Staying technical](https://newsletter.pragmaticengineer.com/p/staying-technical) (2023)
- Expectations of AI fluency are rising in hiring. LeadDev reports that engineers might start being penalised for *not* using AI in technical interviews. Augment Code describes AI-native engineers as people who "structure problems so agents can execute effectively, guide them when they drift, and validate the results." The Pragmatic Engineer's 2026 survey, as relayed by vendor Codersera, reports that 95% of engineers use AI tools at least weekly. — [LeadDev: why expect candidates AI hiring process](https://leaddev.com/ai/why-expect-candidates-ai-hiring-process); [Augment Code: How we hire AI-native engineers now](https://augmentcode.com/blog/how-we-hire-ai-native-engineers-now); [Codersera](https://codersera.com/blog/hiring-ai-native-engineers-2026-claude-code-cursor/) (vendor, statistic not verified against the primary source)
- One argument against weighting side projects is that it disadvantages candidates with caregiving or other commitments. — [HackerNoon](https://hackernoon.com/lite/do-hiring-managers-value-side-projects-fi103wrs)

### Inferences
- For this candidate (Senior Manager, API platform, ex-Capital One design systems, aiming at senior or manager-of-managers roles), the project's value is narrow but real. It is a timestamped, reviewable proof of *hands-on AI-native engineering judgment*, the area where 2026 hiring loops are probing managers. It does not replace stories about building organisations and growing leaders, and it should not be pitched as if it did.
- Most hiring managers will spend minutes on it, not hours. A principal engineer in the loop might read the architecture docs or the code. Optimise for a 2-minute skim (README, case study) and a 20-minute deep dive (ADRs, evals, tests).
- The project can turn into a leadership story if it is presented the way he would run a platform team: design docs, ADRs, quality gates, review agents, a privacy model and cost controls. That framing reads as "how I would set standards for an org", not "I coded a chatbot".

### Gaps
- I found no survey or authoritative source specific to how VPs or directors weigh side projects from *manager-of-managers* candidates. All the evidence is either IC-focused or generic leadership hiring advice.
- I couldn't read the full Pragmatic Engineer or LeadDev articles because they are paywalled or fetching was blocked.

## 2. Signals that read as production maturity versus hobby

### Takeaway
Across 2025–2026 practitioner sources the consensus is to show your judgment, not just output. That means a deployed, working system plus evidence of verification (evals, tests, CI gates), guardrails, observability and cost tracking, and a candid write-up of tradeoffs (ADRs or a decision log, "what I'd revisit"). One finished, deployed, documented project beats several shallow ones.

### Cited Findings
- AI-era portfolio guides report a flood of near-identical, AI-assembled portfolios ("one giant blob of React-powered sameness"; one hiring manager opened 80 portfolios that mostly looked the same). The screening question has shifted from "did you build it" to "did you verify it", because AI code "compiles and demos beautifully, and it can be subtly wrong." — [DEV: Portfolio strategy for 2026, surviving the AI-generated noise filter](https://dev.to/pickuma/portfolio-strategy-for-2026-surviving-the-ai-generated-noise-filter-4oj3); [Artech: AI-assisted portfolio credibility](https://www.artech.com/blog/ai-assisted-portfolio-credibility/) (blogs, snippet-level)
- Be transparent about how you used AI so reviewers can tell AI-created work from custom work. Being specific about your own role protects against suspicion that AI did the heavy lifting. — [The New Stack: How AI changes developer portfolios](https://thenewstack.io/how-ai-changes-developer-portfolios/); [Vandelay Design: showing process, not just output](https://www.vandelaydesign.com/?p=61693)
- Evals are repeatedly named as the strongest signal for an LLM project. One guide says a live project with an eval suite beats a polished repo with no deployment, and that hiring managers want to see that you validate and measure outputs because LLM outputs are unreliable by default. The guide's "2026 surveys of AI hiring managers" claim could not be verified. — [techinterview.org: The AI Portfolio, what "Built With AI" means in 2026 interviews](https://www.techinterview.org/post/3233475399/ai-portfolio-built-with-ai-2026-interviews/); [Coderhouse: AI engineer portfolio projects](https://www.coderhouse.com/articles/ai-engineer-portfolio-projects-llm-apps)
- Observability and cost are "the production work most portfolios leave out". Sources recommend tracing, logging latency and cost per request plus quality signals, with a dashboard or report. — [DEV: Why your AI portfolio needs observability, not more repos](https://dev.to/chunkytortoise_57/why-your-ai-portfolio-needs-observability-not-more-repos-2ac0); [daily.dev: LLMOps evals, observability, guardrails](https://daily.dev/agentic-ai-hub/llmops-evals-observability-guardrails/)
- Hiring managers want to hear which guardrails stop an agent from doing damage, and to see deterministic checks around model calls. Engineering hygiene also counts: caching, timeouts, retries, fallback models, CI gates and a readable README. Be ready to explain one decision you would revisit. — [techinterview.org: The AI Portfolio](https://www.techinterview.org/post/3233475399/ai-portfolio-built-with-ai-2026-interviews/); [Coderhouse](https://www.coderhouse.com/articles/ai-engineer-portfolio-projects-llm-apps)
- ADRs let a reviewer read the *why*, not just the *what*. They "leave receipts" showing you compared tradeoffs and tied choices to business needs, "like a Staff+ engineer". Recommended practice: 2–3 realistic alternatives, "what could go wrong / what tradeoffs did you consciously accept", a read of about 2 minutes, a status field (proposed, accepted, superseded), and storage in `docs/adr/`. Decision records lose their value if written as after-the-fact paperwork. — [SystemCraft: decision records](https://deepaucksharma.github.io/SystemCraft/portfolio/decision-records); [Martin Fowler: Architecture Decision Record](https://www.martinfowler.com/bliki/ArchitectureDecisionRecord.html); [AWS Architecture Blog: ADR best practices](https://aws.amazon.com/blogs/architecture/master-architecture-decision-records-adrs-best-practices-for-effective-decision-making/); [Made Tech: communicate into the future](https://madetech.github.io/architecture-handbook/principles/communicate_into_the_future.html)
- Solving a real problem beats technical complexity, and a real merged open-source PR ranks highly. — [DEV: Portfolio strategy 2026](https://dev.to/pickuma/portfolio-strategy-for-2026-surviving-the-ai-generated-noise-filter-4oj3); [Arslan, Substack: 3 portfolio projects that impress in 2026](https://arslandg.substack.com/p/3-portfolio-projects-that-actually)
- A "polished repo with a clear README, documented architecture decisions, and evidence of iteration" is persuasive for managers proving technical currency. — [Apollo Technical](https://www.apollotechnical.com/?p=55139)

### Inferences
- The project already has several items on the maturity checklist: evals, CI, e2e and visual tests, review agents, a privacy model (agentNotes never sent to the client, owner-only bookings), signed revocable links and a refusal fallback. The gap is probably *visibility*, not existence. The README should surface them within 30 seconds: a "how quality is enforced" section, eval results with numbers, a cost and latency budget, a threat model.
- Highest-leverage additions, based on what sources say is usually missing:
  1. An ADR folder with 5–8 real decisions, for example: link-gated vs public; single agent vs separate recruiter and interviewer agents; KB grounding vs fine-tuning or RAG; DynamoDB vs Postgres; refusal-fallback design; why a model at that price tier; and how accuracy and the risk of misrepresenting the owner are handled.
  2. An eval report with pass rates over time. It should cover grounding and accuracy against the knowledge base, refusal of off-limits questions, prompt-injection resistance, and "doesn't overclaim" checks.
  3. Observability: per-conversation cost, latency and token counts, plus an owner dashboard showing what recruiters asked. Question analytics is also what the airesume.chat feedback praised (see section 3).
  4. A documented threat model and privacy model.
- The daily review-agent and PR workflow the user wants is itself a story about engineering-org standards. It should appear in the case study as "how I'd run quality gates for an AI-assisted team", with the caveat about AI sameness (see section 5).

### Gaps
- I found no hard data showing that any specific artifact (ADRs, evals, dashboards) measurably changes hiring outcomes. These are practitioner consensus.
- The "53% of hiring managers see AI-generated content as the biggest red flag" figure (attributed to a Resume Genius survey via a design blog) could not be verified against the original.

## 3. How "chat with my resume" / AI resume agents are perceived in 2025–2026

### Takeaway
The concept is now crowded and commoditised: open-source templates, several Product Hunt products and many dev.to tutorials. On its own it reads as novelty, not differentiation. Skeptics raise three objections: recruiters won't use a separate chat interface, the bot may overstate or hallucinate the candidate's abilities, and candidates and recruiters dislike AI replacing human contact. What separates the stronger versions is grounding with cited proof, guardrails against overclaiming, and question analytics for the owner.

### Cited Findings
- The space is saturated. There are open-source "AI conversational resume" templates grounded in a curated knowledge base, and Product Hunt launches such as Portfolioly ("AI Chat Agent that allows recruiters to interview your site 24/7"), Ask My Work, resumebot, Hire Ready and Fastfolio. There are also multiple "how I built a chat-with-my-resume bot (Next.js + RAG)" tutorials. — [GitHub afgarcia86/andr3s](https://github.com/afgarcia86/andr3s); [Product Hunt: Portfolioly](https://www.producthunt.com/products/portfolioly/launches); [Product Hunt: Ask My Work](https://www.producthunt.com/products/ask-my-work/launches); [Product Hunt: resumebot](https://www.producthunt.com/products/resumebot-2/launches/resumebot-3); [Product Hunt: Hire Ready](https://www.producthunt.com/posts/1089225); [DEV: chat-with-my-resume bot with Next.js RAG](https://dev.to/okasputra/stop-sending-static-resumes-how-i-built-a-chat-with-my-resume-bot-nextjs-rag-4kdm); [Towards AI tutorial (2024)](https://towardsai.net/?p=41741)
- A Show HN for airesume.chat (shareable-link resume chatbot, with the owner seeing which questions were asked) was assessed as a polished MVP. The critique was that its core assumption is unvalidated: recruiters won't use a separate chat interface when an ATS and LinkedIn already exist, and there is no evidence chat speeds up screening. Grounding answers in the resume and logging questions were praised. — [hnshowcase mirror of Show HN](https://www.hnshowcase.com/post/47268510/ai-resume-chatbot-recruiters-can-chat-with-your-resume) (snippet or AI summary only, could not fetch; the original HN comment thread was not seen)
- Recruiter attention is scarce. The Ladders 2018 eye-tracking study found about 7.4 seconds on the initial resume screen, with most attention on job titles. — [HR Dive on Ladders 2018](https://www.hrdive.com/news/eye-tracking-study-shows-recruiters-look-at-resumes-for-7-seconds/541582/); [Ladders study PDF](https://www.bu.edu/com/files/2018/10/TheLadders-EyeTracking-StudyC2.pdf) (2018, older)
- A developer's write-up argues that "most recruiters are not motivated. They are busy." Product Hunt commenters ask how such agents avoid overstating the candidate's abilities. Some products (Hire Ready) respond by requiring cited proof for each claim, checked against the CV and GitHub. — [DEV: ProjectHub embeddable AI recruiter assistant](https://dev.to/bradleymatera/how-i-built-projecthub-an-embeddable-ai-recruiter-assistant-that-runs-on-free-tiers-bif); [Product Hunt: Hire Ready](https://www.producthunt.com/p/hire-ready)
- Positive anecdotes exist but are self-selected. Trustpilot reviewers of resumechat.ai say a recruiter mentioned the bot caught their attention. A widely cited pre-LLM case (a Landbot dialogue bot) reportedly led to 14 interviews and 11 offers. — [Trustpilot: resumechat.ai](https://uk.trustpilot.com/review/resumechat.ai); [Big Think](https://bigthink.com/the-present/resume-bot-interviews-job-offers/) (single anecdote, older)
- Broader sentiment toward AI in hiring is negative where AI replaces human contact, and milder for logistics. A Greenhouse survey found 38% of US candidates and 30% of UK candidates had withdrawn from a process because of an AI interview (reported May 2026). Express Employment found 84% prefer a person for the initial interview. Totaljobs found 86% don't want AI conducting interviews but are more comfortable with AI in early stages. A Dice 2025 report found 68% of tech professionals distrust AI hiring tools. Counter-evidence: Capterra (about 3,000 job seekers, 12 countries) found 65% feel positive about employers using AI, and HR Dive reported that only 19% of US candidates want *less* AI in hiring. — [Fortune, May 2026](https://fortune.com/2026/05/04/4-in-10-job-candidates-bailed-hiring-rounds-required-ai-interview/); [HR Review](https://hrreview.co.uk/hr-news/recruitment/uk-candidates-are-uncomfortable-with-ai-led-recruitment-processes/382523); [Totaljobs (Sept 2025)](https://www.totaljobs.com/recruiter-advice/hiring-people/ai-in-recruitment-candidate-experience/); [TechRepublic: Dice 68% distrust](https://www.techrepublic.com/article/news-dice-2025-trust-gap-tech-hiring/); [Capterra](https://www.capterra.com/resources/how-to-implement-ai-in-recruiting/); [HR Dive](https://www.hrdive.com/news/job-seekers-walk-away-from-AI-interviews/819443/) (these are candidate-side surveys, several sponsored by vendors or staffing firms)
- Hallucination and manipulation are live concerns in AI hiring. Forrester warned recruiter AI tools with few safeguards could fabricate a candidate. Duke and UNC research and 2026 arXiv papers document hidden prompt injection in real resumes, about 1% of one production corpus. — [SHRM: employers fooled by bot applicants](https://www.shrm.org/ResourcesAndTools/hr-topics/technology/Pages/employers-fooled-by-bot-applicants.aspx); [Duke Pratt: thwarting hidden resume hacks](https://pratt.duke.edu/news/thwarting-prompt-injection/); [arXiv 2605.28999: real-world prompt injection in resume screening](https://arxiv.org/pdf/2605.28999); [arXiv 2609.20188: ResumeShield](https://arxiv.org/pdf/2609.20188)

### Inferences
- A recruiter Q&A agent alone is now a commodity pattern. It will not stand out and could read as a gimmick, especially to recruiters who already filter AI-generated material. What sets this project apart is everything *around* the chat, which competitors lack:
  - an interviewer agent that turns the owner's answers into KB notes (a human-in-the-loop knowledge pipeline);
  - owner review and approval of KB content, with an accuracy review of what the agent says on his behalf (which the user explicitly asked for);
  - private, link-gated, revocable access per recruiter;
  - evals for grounding, overclaiming and injection resistance;
  - owner analytics of recruiter questions.
- Lead with "an accountable AI agent that represents me, with guardrails I'd require from a team", not with "chat with my resume".
- Reduce candidate-experience risk:
  - never make chat the only path; keep a skimmable 1-page summary and PDF visible first;
  - disclose clearly that it's an AI that may be wrong;
  - give a one-click route to a human (book time or email Bimal);
  - have answers cite the KB or resume source;
  - decline rather than invent.
- Because recruiters are time-poor, the realistic audience for the chat is hiring managers and peers in later loops who are curious about AI-native leadership. The link-gated model fits this: he sends it deliberately after first contact rather than cold.
- The manipulation and injection findings suggest an eval category worth surfacing: "recruiter tries to make the agent claim X / reveal private notes / ignore instructions".

### Gaps
- I found no systematic survey of recruiters' reactions to candidate-owned resume chatbots specifically. The evidence is anecdotes, vendor claims, and Show HN or Product Hunt commentary. I could not read the original HN thread.
- I found nothing on how executive or retained-search recruiters, who mostly source senior managers, view such sites.

## 4. How a manager candidate should present the project (README, case study, decision log, demo)

### Takeaway
Present it as a leadership artifact. Give a short case study (problem, constraints, decisions, tradeoffs, results, what I'd change), a decision log or ADRs, visible quality gates, and transparency about where AI wrote code and where he made judgment calls. Keep it short enough for a 2-minute skim and deep enough for a 20-minute principal-engineer review.

### Cited Findings
- Show process and thinking, not just output. Be explicit about your role and about how AI was used. — [Vandelay Design](https://www.vandelaydesign.com/?p=61693); [The New Stack](https://thenewstack.io/how-ai-changes-developer-portfolios/)
- One finished, deployed, written-up project beats several abandoned ones. Have a story about a decision you'd revisit. — [techinterview.org: The AI Portfolio](https://www.techinterview.org/post/3233475399/ai-portfolio-built-with-ai-2026-interviews/)
- ADRs should be short (about a 2-minute read), list 2–3 real alternatives and accepted tradeoffs, and tie choices to business needs. — [SystemCraft decision records](https://deepaucksharma.github.io/SystemCraft/portfolio/decision-records)
- Leadership-portfolio templates use an executive summary, scale, focus, key leadership actions and quantified impact. — [SystemCraft L6 portfolios](https://deepaucksharma.github.io/SystemCraft/portfolio/l6-industry-portfolios) (third-party template, not authoritative)
- LeadDev frames engineering leadership as "aligning decisions with impact, focus, and value". *Engineering Manager's Compass* stresses judgment in identifying the right problems to solve. — [LeadDev: from engineer to manager](https://leaddev.com/career-development/from-engineer-manager-told-from-both-sides); [Engineering Manager's Compass sample](https://s3.amazonaws.com/samples.leanpub.com/managers-compass-sample.epub)
- Recruiters skim job titles and simple layouts first (Ladders 2018). — [HR Dive](https://www.hrdive.com/news/eye-tracking-study-shows-recruiters-look-at-resumes-for-7-seconds/541582/)

### Inferences
- Suggested structure:
  1. **README top fold:** a one-line "what and why", a screenshot or 60–90s demo GIF, and a "Quality and safety at a glance" list (evals with pass rate, e2e and visual suites, CI, review agents, privacy model, cost per conversation).
  2. **CASE_STUDY.md or a blog post:** problem (recruiters' time, accuracy of AI speaking for me); constraints (privacy, cost, a bank-grade security mindset); key decisions; results (eval numbers, cost, usage stats once real); what I'd do differently; how I'd scale this to a team.
  3. **docs/adr/:** decisions with status.
  4. **An "AI-assisted development" note:** how agents were used (Claude Code, review agents, daily review PRs), what humans decided, and how output was verified. This turns the AI-sameness risk into a leadership signal about governing AI-assisted teams.
- Tie the project explicitly to his domains. API platform: a documented API, auth, rate limiting, versioning. Design systems: tokens, an accessible component library, visual regression testing. AI-native engineering: evals and agent governance. That makes it read as "his platform philosophy in miniature".
- Show iteration: a commit history spread over weeks, a CHANGELOG, closed PRs with review comments. Daily review PRs naturally produce this evidence, provided they are substantive and not noise.

### Gaps
- I found no LeadDev or Pragmatic Engineer article that specifically prescribes portfolio formats for EM candidates. The format recommendations above are inferred from IC-oriented and generic sources.

## 5. Red flags that make projects look hobby-ish

### Takeaway
The main red flags are tutorial or template sameness (especially generic AI-assembled React/Next.js sites), no evidence of verification (no tests or evals), abandonment or no iteration, opacity about AI's role, and claims you can't defend in an interview. Over-engineering without justification also reads poorly.

### Cited Findings
- Tutorial clones (Netflix, Spotify, to-do apps) signal "you can follow a tutorial". — [Arslan, Substack](https://arslandg.substack.com/p/3-portfolio-projects-that-actually); [DEV: portfolio projects that actually get you hired 2026](https://dev.to/devraj_singh7/the-portfolio-projects-that-actually-get-you-hired-in-2026-1l0e)
- AI-generated sameness: recruiters report inboxes flooded with near-identical AI-generated resumes and portfolios. — [Artech](https://www.artech.com/blog/tech-portfolio-standout-get-interviews/); [DEV: pickuma](https://dev.to/pickuma/portfolio-strategy-for-2026-surviving-the-ai-generated-noise-filter-4oj3)
- Unverified AI code ("compiles and demos beautifully, and it can be subtly wrong") is the new screening concern. — [DEV: pickuma](https://dev.to/pickuma/portfolio-strategy-for-2026-surviving-the-ai-generated-noise-filter-4oj3)
- Abandoned repos: one finished project beats several abandoned ones. A third-party source says "evidence of iteration" is persuasive. — [techinterview.org](https://www.techinterview.org/post/3233475399/ai-portfolio-built-with-ai-2026-interviews/); [Apollo Technical](https://www.apollotechnical.com/?p=55139)
- Decision records written as forced, after-the-fact paperwork lose their value. — [Made Tech architecture handbook](https://madetech.github.io/architecture-handbook/principles/communicate_into_the_future.html)
- Commodity "chat with my resume" products are abundant, so the pattern alone is not novel. — see section 3 sources.

### Inferences
- Specific risks for this project:
  - **Process theatre.** Daily automated review PRs that make trivial or churny changes would look like AI noise and a vanity commit graph. Keep daily PRs substantive, batch small ones, and let them be closed without merging when nothing is worth changing.
  - **Over-engineering relative to the audience.** Multiple agents, SST and Dynamo for a site with a handful of users. Defend each choice in ADRs (why serverless and pay-per-use, why link gating) and show cost numbers.
  - **Templated look.** A default Next.js or shadcn look and generic AI copy. His design-systems background makes a bespoke, accessible visual system an expected strength, so a generic UI would be a mismatch.
  - **Accuracy risk.** A bot that overclaims or hallucinates about a senior leader is an active negative. A KB accuracy review is essential, not optional.
  - **Private repo or no public artifact.** If the site is link-gated and the repo is private, reviewers can't see the maturity. Consider a public repo with mock or seed data, or a public case study plus a demo mode with a fictional persona.
- Things to remove or de-emphasise: novelty features without verification, and anything that makes chat the gate to basic information.

### Gaps
- I found no quantitative data on which red flags most often lead to rejection of senior or manager candidates.
