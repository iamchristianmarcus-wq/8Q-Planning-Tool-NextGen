# 8Q Operating Plan

A one-screen, 8-quarter operating plan for startup founders, based on the classic "Company 8Q operating plan" spreadsheet: money in, money out, cash position and milestones in the same quarter columns, with the assumptions written underneath.

**Principle: code does the math, AI does the talking.** All numbers come from tested calculations in `src/lib`. AI Insights (on demand) reads those results and adds strategic and operational commentary. It never calculates.

## What it does

- **Plan grid**: revenue, grants, funding and cost lines per quarter, plus milestone rows. Type `250000`, `250k` or `1.5m`.
- **Calculated results**: operating result (excl. funding), cash at end of each quarter, monthly burn, runway, cash-out month, funding gap.
- **Secured vs. unsecured money**: grants and funding are marked secured or not. "Runway on secured money only" shows what happens if the hoped-for money never arrives.
- **Stress test**: four dials (revenue later, revenue size, costs, unsecured money later) applied on top of the plan. The plan itself is never copied or changed.
- **Accountant notes**: rule-based warnings on every change (cash-out date and when to start fundraising, dependence on unsecured money, thin buffers, spending spikes, burn growing faster than revenue, breakeven).
- **AI Insights**: one click sends the plan to the server, which recomputes everything, builds a brief and asks the configured AI model for insights.
- **Storage**: plans are saved in the browser. Save/open plan files (JSON) and export to Excel (CSV).

## Timing conventions

- Grants and funding land at the start of their quarter.
- Revenue and costs are spread evenly over the quarter's three months.
- Runway = months from plan start until cash goes below zero.

## Development

```bash
npm install
npm test          # calculation tests, incl. a check against the original Excel sheet
npm run dev       # app only, no AI Insights
npx netlify dev   # app + AI Insights function (needs the environment variables below)
npm run build
```

## AI provider (Claude or Gemini)

Set these in Netlify: Site configuration > Environment variables. See `.env.example`.

| Variable | Meaning |
|---|---|
| `AI_PROVIDER` | `claude` (default) or `gemini` |
| `AI_MODEL` | Model id. Optional for Claude (default `claude-opus-5-5`), required for Gemini |
| `AI_EFFORT` | Claude only: `low`, `medium` (default) or `high` |
| `ANTHROPIC_API_KEY` / `GEMINI_API_KEY` | Key for the chosen provider |
| `AI_LIMIT_PER_CLIENT` | AI Insights per browser per month (default 4) |
| `AI_MONTHLY_CALL_LIMIT` | AI Insights for the whole app per month (default 200) |

Switching provider is a change of environment variables; the code for both lives in `server/ai.ts`.

**Set a monthly spend limit in your AI provider's console.** The per-browser limit can be bypassed by clearing browser storage; the app-wide limit and the provider spend limit are the real cost ceiling.

## Structure

```
src/lib/         calculations, rules, validation, AI brief (shared by app and server)
src/components/  UI
server/          AI provider switch and usage limits
netlify/functions/insights.ts   POST /api/insights
```
