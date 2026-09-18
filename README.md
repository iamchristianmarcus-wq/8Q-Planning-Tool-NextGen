<div align="center">
<img width="1200" height="475" alt="GHBanner" src="https://github.com/user-attachments/assets/0aa67016-6eaf-458a-adb2-6e31a0763ed6" />
</div>

# 8Q Startup Operating & Planning Tool

An interactive 8-quarter financial planning, strategic runway modeling, and AI-powered operational tool designed for startup founders.

---

## 🚀 Deploying to Netlify

This project is already pre-configured for seamless deployment to **Netlify** with:
- `netlify.toml` (Build command: `npm run build`, Publish directory: `dist`)
- `public/_redirects` (SPA client routing)
- `netlify/functions/analyze.ts` (Serverless Netlify Function for Gemini AI analysis without needing a separate backend server)

### Step 1: Connect your repository or upload the files
1. Push this code to **GitHub** (or your preferred Git host), OR use the Netlify CLI.
2. In your [Netlify Dashboard](https://app.netlify.com):
   - Click **"Add new site"** > **"Import an existing project"**.
   - Select your repository.
   - Netlify will automatically detect:
     - **Build command**: `npm run build`
     - **Publish directory**: `dist`
     - **Functions directory**: `netlify/functions`
   - Click **Deploy site**.

### Step 2: Configure Environment Variables
In your Netlify site settings:
1. Navigate to **Site configuration** > **Environment variables**.
2. Add a new variable:
   - **Key**: `GEMINI_API_KEY`
   - **Value**: Your free-tier Gemini API key from [Google AI Studio](https://aistudio.google.com).
3. Trigger a redeploy (or deploy cache clear) so the serverless function can access the key.

---

## 💻 Run Locally

**Prerequisites:** Node.js (v18 or v20+)

1. Install dependencies:
   ```bash
   npm install
   ```
2. Create a `.env` file (or set environment variables):
   ```env
   GEMINI_API_KEY=your_gemini_api_key_here
   ```
3. Run in development mode:
   ```bash
   npm run dev
   ```
   Open `http://localhost:3000` in your browser.

4. Build for production:
   ```bash
   npm run build
   ```

5. Regenerate project ZIP:
   ```bash
   npm run zip
   ```

