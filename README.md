# Computer Engineering Portfolio

A responsive, pink-accented portfolio website with a private administration area. Built with React + Vite and Supabase (Postgres, Auth, and Storage).

## Features

### Public portfolio
- Responsive home, about, projects, skills, experience, credentials, and contact sections.
- Light/dark theme toggle.
- Published project gallery with project detail dialogs, technologies, screenshots, and external links.
- Contact form with validation and submission feedback.
- Profile/resume/social links and section visibility controlled from the admin area.

### Admin area (`/admin/login`)
- Password-based Supabase authentication; no public registration screen.
- Admin authorization checked against the `admin_users` table and enforced again with Supabase Row Level Security.
- Create, edit, publish/unpublish, feature, reorder, and delete projects.
- Upload project cover images, gallery images, project PDFs, profile image, and résumé.
- Edit profile and homepage copy, skills and custom categories, experiences, milestones, certificate files, visible sections, project categories, and default theme.
- Read and delete contact form submissions.

## Run locally

Requirements: Node.js 18+ and a Supabase project.

```bash
npm install
cp .env.example .env.local
```

Open `.env.local` and set the public project URL and publishable key from **Supabase Dashboard → Project Settings → API Keys**:

```env
VITE_SUPABASE_URL=https://YOUR_PROJECT_ID.supabase.co
VITE_SUPABASE_PUBLISHABLE_KEY=YOUR_SUPABASE_PUBLISHABLE_KEY
```

Then start the development server:

```bash
npm run dev
```

Open the local URL shown by Vite (normally `http://localhost:5173`). The public site can render its starter content without Supabase, but database-backed content, contact submissions, uploads, and admin authentication require the Supabase connection.

## Supabase setup

1. Create a Supabase project.
2. Open **SQL Editor** and run the complete script in `supabase/schema.sql`. It creates the tables, storage buckets, row-level security policies, and admin-check function.
3. In **Authentication → Users**, create your administrator account with an email and password. Do not add a public sign-up form to this site.
4. Copy the new user's UUID from the Auth Users page. In SQL Editor, run this statement with that UUID:

   ```sql
   insert into public.admin_users (user_id)
   values ('PASTE-AUTH-USER-UUID-HERE');
   ```

5. Add the Supabase URL and anon/publishable key to `.env.local`, restart Vite, and visit `/admin/login`.
6. Sign in with the administrator email and password. Save profile/content from the dashboard to create the initial portfolio content row.

The app uses only the publishable key (or legacy anon key) in the browser. **Never put a Supabase service-role key in a `VITE_` environment variable or frontend file.** Admin mutations are permitted only when the authenticated user's UUID is in `public.admin_users`; RLS also protects tables and storage objects.

## Production notes

- Configure your hosting provider to serve the Vite SPA fallback for `/admin/login` and `/admin/*` routes.
- Set `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY` in your production build environment, then run `npm run build`. The app also accepts the legacy `VITE_SUPABASE_ANON_KEY` name.
- Configure your production site URL and redirect URLs in Supabase Authentication settings.
- The storage buckets are public-read so project images, public PDFs, and a résumé can be displayed by portfolio visitors. Do not upload private documents to these buckets.
- The contact form includes required-field/email checks and a honeypot. Before promoting the site publicly, add a CAPTCHA or edge-function rate limiting to reduce automated spam.
- Add a verified sender/notification workflow (for example, an Edge Function with an email provider) if you want contact submissions delivered to your inbox. In this implementation, messages are saved securely in the admin dashboard.
- Use HTTPS and a strong unique admin password. Keep administrator accounts limited to trusted users.

## Build

```bash
npm run build
npm run preview
```

The production build output is written to `dist/`.


## Deploy with GitHub + Vercel + Supabase

This project is configured for the following workflow:

- **GitHub** stores the source code and runs a build check for pushes and pull requests to `main`.
- **Vercel** imports the GitHub repository and automatically deploys new commits. The Vite build output is `dist/`.
- **Supabase** provides Postgres, administrator authentication, and public portfolio asset storage.

### 1. Push the project to GitHub

Create an empty repository on GitHub. In a terminal opened inside this project folder, run (replace the URL with your repository URL):

```bash
git init
git add .
git commit -m "Initial computer engineering portfolio"
git branch -M main
git remote add origin https://github.com/YOUR-USERNAME/YOUR-REPOSITORY.git
git push -u origin main
```

Do not commit `.env.local`, passwords, service-role keys, or other secrets. The included `.gitignore` excludes local environment files and build output. GitHub Actions will run the Vite build check after the push.

### 2. Configure Supabase

Follow the Supabase setup steps above and run `supabase/schema.sql`. Create the admin user in **Authentication → Users**, then add that user's UUID to `public.admin_users` using the SQL shown above.

For this Vite client, set these values in local `.env.local`:

```env
VITE_SUPABASE_URL=https://YOUR_PROJECT_ID.supabase.co
VITE_SUPABASE_PUBLISHABLE_KEY=YOUR_SUPABASE_PUBLISHABLE_KEY
```

Use the project's **publishable** key. The app also supports the older `VITE_SUPABASE_ANON_KEY` variable for compatibility. Never use the Supabase secret or service-role key in a browser environment or any variable prefixed with `VITE_`.

### 3. Import the GitHub repository into Vercel

1. Sign in to Vercel and choose **Add New → Project**.
2. Connect GitHub if prompted, then import the portfolio repository.
3. Set the project root directory to the folder containing this `package.json` (normally `./` if you pushed this folder's contents as the repository root).
4. Use these build settings:
   - Framework preset: **Vite**
   - Install command: `npm install`
   - Build command: `npm run build`
   - Output directory: `dist`
5. Under **Environment Variables**, add the following for Production, Preview, and Development as appropriate:
   - `VITE_SUPABASE_URL` = your Supabase project URL
   - `VITE_SUPABASE_PUBLISHABLE_KEY` = your Supabase publishable key
6. Deploy. Vercel will also create deployments for later pushes to the connected GitHub repository.

The included `vercel.json` rewrites app routes to `index.html`. This is required for direct navigation and refreshes on React Router routes such as `/admin/login`.

### 4. Set Supabase Auth URLs

In **Supabase → Authentication → URL Configuration**:

- Set **Site URL** to the production Vercel domain (or your custom domain once connected).
- Add `http://localhost:5173/**` for local development.
- Add the Vercel preview URL pattern shown in the Supabase redirect URL documentation, replacing the team/account slug with yours. For production, prefer the exact production URL.

After adding a custom domain in Vercel, update the Supabase Site URL and allowed redirect URLs to use that domain.

### 5. Update the live site

Edit the project locally, commit, and push to GitHub:

```bash
git add .
git commit -m "Update portfolio content"
git push
```

Vercel will build and deploy the new commit. Portfolio content saved through the admin dashboard remains in Supabase; it is not overwritten by deploying a new version of the frontend.
