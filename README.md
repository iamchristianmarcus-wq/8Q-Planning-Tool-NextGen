# 8Q Operating Plan

A free, standalone cash and execution planner for founders. One private rolling plan per account. The operating grid, scenario controls, milestones and reviews work independently of AI.

## First deployment

1. Use a fresh Supabase project. Run schema.sql once in the SQL editor. Keep row-level security enabled. The browser only needs the public project URL and publishable key. Never put a secret or service-role key in the frontend.
2. Enable Google OAuth and email/password authentication. In Google Cloud, create a Web OAuth client, add the app origin, and register the exact callback URL shown by Supabase under Google. Store the client ID and secret in the Supabase Google provider settings only. Configure a production mail sender for signup verification and password resets. Allow the exact reset redirect ending in /?reset=1 for each site. Require at least 10 characters in the backend password policy. Returning users choose Google or enter their email and password directly. Set Site URL and allowed redirect URLs to the exact HTTPS site origin. Use separate projects for staging and production. Allow the local Vite origin only in development.
3. Set VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY in the Netlify environment for both builds and functions. Use Node 22.12 or newer within Node 22. Run npm ci, npm test and npm run build. Use npm run dev for frontend development or npx netlify dev with the function. Deploy dist with the included Netlify configuration. A missing backend intentionally blocks the planner.
4. For optional insights configure AI_PROVIDER, AI_MODEL and the corresponding server-only key. Confirm the model is available for that account. The defaults are four calls per account and 200 app-wide each calendar month. Netlify Blobs counters are best effort under concurrent requests. Configure a provider spending cap. The server verifies the bearer session and computes plan metrics. The AI receives forecast data, milestones, company, assumptions and evidence on request. The UI omits review history and task metadata. Publish appropriate privacy and retention information before accepting real data.
5. Verify the release checklist below on staging before publishing. Configure database backups and test a restore. Decide how users request deletion or recovery. Account deletion cascades to the plan. AI usage counters have a separate lifecycle.

## Release checklist

- Test Google consent and cancellation, signup confirmation, returning email/password sign-in, wrong password, password reset and expired link handling, reload, sign-out, session expiry and an unavailable backend. Logged-out users should see no planner. A session is scoped to the tab. Sign out before leaving shared devices.
- With two separate test accounts, save different fictional plans. Verify each only sees its own row and that anonymous access is refused. Verify the second account cannot read or change the first account's row even when explicitly requesting its owner ID.
- Open the same account twice. Save different changes. A stale revision must show a conflict. Export the unsaved copy as JSON before reloading. Disconnect and retry a save. Verify saved values after reload.
- Import the previous branch's JSON using the file menu. Existing local plans are never silently assigned to an account. Export a JSON copy from the old version before switching. Earlier browser data remains on the original device until cleared. Replacing a plan also replaces its review history. Excel is a values snapshot. JSON is the restorable format.
- Test on a phone and laptop with keyboard navigation. Load the fictional example, lock only signed sales, change a receipt month, stress-test sales, link a milestone to a funding row, close a quarter, reload and inspect the archive and workbook.
- With fictional data, check the selected AI provider, rate limits, sign-in enforcement and failure handling. Do not send sensitive information.

## Modeling conventions

Revenue and costs accrue evenly over three months. M1 through M3 set the month of receipt for each grant or funding line, at the beginning of that month. Split rows for different dates or commitment levels. The committed view removes positive unsigned inflows while retaining repayments. Expected runway includes the full forecast. Stress controls generate a separate scenario. A negative balance at any modeled point contributes to the funding gap. The chart plots quarter ends. Beyond 24 months, estimates extrapolate final-quarter net burn.

The revenue and payroll helpers create editable quarterly amounts. They do not maintain a live driver model. Sustained customer coverage requires at least two consecutive quarters through forecast end. One profitable quarter does not establish self-sufficiency. Review actuals are entered manually. Closing archives the oldest quarter, carries forward actual closing cash and adds a blank quarter. Export JSON before closing.
