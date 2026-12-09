# Rajat — Commit Instructions (Admin & Sales CRM UI + Docs)

## 1. Where to Save These Files
1. Clone the repository and run `git pull origin main` (after Lead, Ritika, Ratan & Sanvi have pushed).
2. Copy the `frontend/` folder and all root `.md` / `.yaml` files (`README.md`, `ARCHITECTURE.md`, `SPEC.md`, `TASKS.md`, `PROMPTS.md`, `HANDOVER.md`, `openapi.yaml`) from this folder directly into the **root** of your cloned repository (do NOT copy `README_INSTRUCTIONS.md` into the repo).
   - They will automatically land in:
     - `frontend/components/admin/admin.css`
     - `frontend/components/admin/api.ts`
     - `frontend/components/admin/shell.tsx`
     - `frontend/components/admin/dialog.tsx`
     - `frontend/app/login/layout.tsx`
     - `frontend/app/login/page.tsx`
     - `frontend/app/admin/layout.tsx`
     - `frontend/components/admin/lead-types.ts`
     - `frontend/components/admin/lead-detail.tsx`
     - `frontend/components/admin/saved-map.tsx`
     - `frontend/components/admin/stage-form.tsx`
     - `frontend/app/admin/page.tsx`
     - `frontend/app/admin/leads/page.tsx`
     - `frontend/app/admin/settings/page.tsx`
     - `frontend/app/admin/calendar/page.tsx`
     - `frontend/app/admin/users/page.tsx`
     - `README.md`, `ARCHITECTURE.md`, `SPEC.md`, `TASKS.md`, `PROMPTS.md`, `HANDOVER.md`, `openapi.yaml`

## 2. Run These Commits One by One (Inside Your Cloned Repo Root)
```powershell
git pull origin main

git add frontend/components/admin/admin.css frontend/components/admin/api.ts frontend/components/admin/shell.tsx frontend/components/admin/dialog.tsx frontend/app/login/layout.tsx frontend/app/login/page.tsx frontend/app/admin/layout.tsx
git commit -m "feat(admin): add staff login and Obsidian-Amber CRM shell"

git add frontend/components/admin/lead-types.ts frontend/components/admin/lead-detail.tsx frontend/components/admin/saved-map.tsx frontend/components/admin/stage-form.tsx frontend/app/admin/page.tsx frontend/app/admin/leads/page.tsx
git commit -m "feat(admin): implement CRM Kanban/table, saved satellite map viewer, and analytics"

git add frontend/app/admin/settings/page.tsx frontend/app/admin/calendar/page.tsx frontend/app/admin/users/page.tsx
git commit -m "feat(admin): add versioned calculator settings, slot calendar, and team management"

git add README.md ARCHITECTURE.md SPEC.md TASKS.md PROMPTS.md HANDOVER.md openapi.yaml
git commit -m "docs: add architecture diagrams, OpenAPI spec, and handover guide"

git push origin main
```
