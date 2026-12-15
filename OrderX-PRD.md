# OrderX | Phase-wise product requirements

MVP • 15 December 2026 • Seven review sessions, one per day if each passes

**Goal** — A small business owner can paste a customer message, check an accurate catalogue-priced draft, confirm it once and see what is due. The customer stays on WhatsApp or Instagram. Only the owner signs in.

## How to work with your coding model

Attach this document each session. Copy the instruction below and the prompt for just one day. If a check fails, fix that phase before advancing. Dates are targets. Split a day if the change is too large to explain.

> Read the OrderX PRD and inspect the existing repository. Work only on the requested day. First describe the files you expect to change. Implement the smallest working flow, preserving existing functionality. Run lint, type checks, relevant tests and a build where possible. Report changed files and why, trace one input through the code, show commands and actual results, and flag anything untested or blocked. Give me a short manual demo. Stop for my review. Do not start the next day, deploy, configure CI/CD or print secrets.

## Decisions that apply throughout

- One Google account owns one business. Customers are private records. No buyer accounts, public stores or tracking links.
- One Next.js App Router application with TypeScript, Tailwind, Route Handlers, server-side business modules and MongoDB Atlas. Keep UI, business rules and database access separate within each feature. No separate Express server.
- Suggested defaults for review are Mongoose, Auth.js, INR, Asia/Kolkata and a warm off-white interface with emerald actions. Show status in words as well as colour. Use readable forms on a phone.
- Use a blank .env.example as a reference. Copy to a git-ignored .env.local, filling only the current phase. Keep all credentials server-side. Never overwrite an existing local file. Align variable names with the chosen auth library.
- Limit scope to product sellers, variants and availability. Exclude stock counts, payment processing, messaging integrations, billing, RAG, embeddings and agents. Use one LLM provider behind a small interface. OpenAI versus Gemini remains open until Day 5.

## Day 1 • 15 Dec | Landing page and product demo

**Outcome** — A visitor understands OrderX before signing in. No keys required.

> Build Day 1 only. Set up the Next.js project if needed and implement the responsive landing page with a local, interactive sample. Leave auth, database, dashboard and LLM integration for later.

1. Hero with “Turn customer messages into orders”, a short explanation and a working “Try a sample” button.
2. Three steps showing paste, review and confirm.
3. Interactive demo with two selectable sample messages. Render a different itemised preview for each. Clearly label sample data. Use the bakery example below and a clothing order with a size variant.
4. Feature summary covering catalogue pricing, order history and unpaid balances.
5. Closing action and footer. Link back to the demo until Google sign-in is available. Use minimal static imagery.

**Review** — At 375 px and desktop widths, switch samples with the keyboard. Confirm the totals change, no content overflows and no external data request occurs. Ask the model to show which file owns sample data and which component renders it.

## Day 2 • 16 Dec | Google sign-in and workspace

**Outcome** — An owner can return to a private, persistent business dashboard.

> Implement Day 2 only. Wire Google sign-in, sign-out, Atlas persistence, one-time onboarding, protected dashboard and business settings. Show a real empty state. Do not build products yet.

- Collect business name and category, optional phone, currency and time zone. Prefill owner name from Google. Add a unique owner constraint and make repeated submission safe.
- Derive business identity from the session for every protected read and write, including future AI tools. Reject unauthenticated requests. Never trust a business ID from the browser.
- Add the Google CTA to the landing page. Explain required local variables and the callback URL. If credentials are missing, test with fixtures and mark live sign-in unverified.

**Review** — Open the dashboard signed out. Sign in, onboard, refresh and sign in again. Verify one business exists. Use a second test owner to check isolation. Trace the session check from route to database.

## Day 3 • 17 Dec | Product catalogue

**Outcome** — An owner can maintain the prices that future orders use.

> Implement Day 3 only. Add catalogue search, create, edit, archive and availability controls. Support multiple named variants and a single default variant for simple products. Validate on the server.

- Store name, category, optional description and variants with stable IDs, labels, positive prices in integer paise and availability. Reject duplicate variant labels within a product. Preserve history when archiving.
- Create test fixtures for Chocolate Cake (500 g ₹450, 1 kg ₹800) and Vanilla Cake (500 g ₹400). Do not seed real owner accounts.

**Review** — Change a price, reload and toggle one variant unavailable. Try a negative price, duplicate label and another owner's product ID. Verify no stock counter exists. Locate the server validation.

## Day 4 • 18 Dec | Manual orders and customer records

**Outcome** — The owner can run the core workflow even when AI is offline.

> Implement Day 4 only. Build a manual draft, preview, confirmation, searchable order list, order detail and basic customer history. Use one server-side pricing and confirmation service that Day 5 can reuse.

- Require a customer name or handle and at least one available variant with a positive whole quantity. Phone is optional. Allow pickup or delivery, address for delivery, optional due date/time and notes. Let owners explicitly select an existing customer or create one. Never merge on name alone.
- Resolve prices from the catalogue, calculate totals in paise and snapshot names, variants and prices. If price or availability changes during review, require a fresh preview. Commit order and customer association together. Use a unique per-business confirmation key to prevent duplicate submissions.
- Allow draft edits and discard. Confirmed orders can progress through Confirmed, Preparing, Ready and Completed. Allow cancellation before completion. Keep cancelled records. Use cancel and recreate for item corrections in this first release.
- Record owner-verified payments with timestamps. Reject negative amounts and overpayment. Derive unpaid, partially paid or paid from the balance. Preserve payment history on cancellation and flag paid cancellations for manual reconciliation. No money moves through OrderX.
- Filter by status/date and search by order ID or customer. Display contact details, history and open balance per customer.

**Review** — Confirm two 1 kg chocolate cakes and one 500 g vanilla cake. Total ₹2,000. Record ₹500 and verify ₹1,500 due. Double-click confirmation and verify one order. Change catalogue prices and check old totals remain fixed. Trace the server calculation.

## Day 5 • 19 Dec | Message to editable draft

**Outcome** — Pasted English, Hindi or Hinglish messages produce the same preview as manual entry.

> Implement Day 5 only. Connect one chosen LLM provider, validate structured tool arguments with Zod and reuse Day 4 pricing. Add the shared daily quota before enabling live requests. No assistant reporting yet.

- Put the message box at the top of Overview. Treat pasted content as data. Limit tools to owner-scoped product lookup and draft preparation. Never expose a write tool to the model. Send only necessary context, avoid logging customer messages and disclose provider processing before submission.
- Highlight unmatched products, missing sizes, unavailable variants and vague dates. Resolve “tomorrow” using business local time and display the exact date for review. Leave unresolved fields editable. Never guess a price, mark a reported advance verified or silently create a customer.
- Warn on a repeated message using a business-scoped hash of normalized text against recent confirmed orders (suggested window 24 hours). Allow intentional repeats after review. Only the owner’s explicit confirmation writes an order.
- Allow 20 AI requests per business per local calendar day across both modes. Reserve atomically before a provider call. One submitted request counts once including internal tool calls. Proposed rule: release failed provider requests, deduplicate retries by request ID and reject request 21 before calling the provider. Display remaining usage and reset time. Keep manual entry available.

**Review** — Paste “Rahul here. Two 1 kg chocolate cakes and one 500 g vanilla cake for pickup tomorrow at 5 pm. Paid ₹500.” Expect ₹2,000 total and ₹2,000 due until verified, then ₹1,500 due. Discard and check no records changed except usage. Try “Kal 2 chocolate cake chahiye” and verify it asks for size. Test a timeout, malicious instructions and concurrent requests at the limit.

## Day 6 • 20 Dec | Overview, analytics and AI questions

**Outcome** — Owners can see and ask about the same business figures.

> Implement Day 6 only. Build shared reporting queries, dashboard cards, a sales chart and read-only assistant tools. Reuse the quota and allow a new-order intent to open the existing draft flow.

- Show sales, order count, open orders, customers, outstanding balances, recent orders and upcoming deliveries. Analytics includes daily, weekly and monthly views, best sellers by units and repeat customers. Provide clear empty states.
- Define sales as non-cancelled order totals by confirmation date. Open orders exclude completed and cancelled. Outstanding is the unpaid balance on all non-cancelled orders, including completed ones. Show collections separately by payment date, with cancelled-order receipts separated for reconciliation. Use business-local date boundaries.
- Allow named queries for sales, order count, upcoming deliveries, outstanding balances, best sellers and customer history. Disambiguate duplicate names. Scope and validate every tool call. No arbitrary database queries. Render amounts from tool results. If data is unavailable, say so.

**Review** — For the Day 4 fixture alone, compare dashboard and assistant answers for sales ₹2,000, collected ₹500 and outstanding ₹1,500. Add a second business and verify its data never appears. Ask the assistant to cancel an order and confirm nothing changes.

## Day 7 • 21 Dec | End-to-end review and handoff

**Outcome** — A repeatable portfolio demo and a verified MVP.

> Implement Day 7 only. Add a copyable customer confirmation generated from saved order facts, finish error and empty states, run regression tests and document local setup and demo steps. Fix defects within scope. Stop before deployment.

- Include order reference, items, total, verified payments, balance and agreed date in the copied message. Never send automatically.
- Test the full flow on phone and desktop. Exercise sign-out, cross-business access, duplicate confirmation, missing variants, provider failure, quota reset and cancellation. Check the client bundle and tracked files for accidental secrets.
- Deliver a README with setup, environment names, test commands, sample data and known limitations. Distinguish mocked tests from live Google, Atlas and LLM checks.

**Final acceptance** — Sign in as a new seller, add the bakery catalogue, paste the Day 5 example, verify the advance, confirm once, copy the message and ask “How much is Rahul yet to pay?” Expect ₹1,500. Refresh and verify one order, one customer and the same balance. Repeat manually with AI disabled.

## Owner review log

| Day | Pass condition | Decision or issue |
|---|---|---|
| 1 | Both demos work on mobile | Pending |
| 2 | Owner isolation and return login verified | Pending |
| 3 | Variant validation and persistence verified | Pending |
| 4 | Manual orders and balances correct | Pending |
| 5 | Safe drafts and quota enforced | Pending |
| 6 | AI and dashboard agree | Pending |
| 7 | End-to-end demo passes | Pending |
