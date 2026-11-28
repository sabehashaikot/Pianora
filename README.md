# Pianora 🎹

Pianora is a smart practice companion that helps piano students structure their practice, receive guided audio feedback, and track their musical growth between lessons.

**Live app:** https://pianora-piano-pulse.base44.app

## Why I built it

Between weekly lessons, piano students often practice without much structure or feedback. Pianora gives them a place to plan their sessions, record themselves, and see their progress over time, so practice time is more focused and easier to stick with.

## Features

- **Planner:** plan practice sessions and goals
- **Practice Mode:** guided practice sessions
- **Recording:** record your playing and receive audio feedback
- **Progress:** track your growth over time
- **Community:** find performance and volunteering opportunities, log volunteer hours, and use a checklist and tips for planning a fundraiser concert
- **Accounts:** sign up, log in, onboarding, and profile settings

## Built with

- [React](https://react.dev/) + [Vite](https://vitejs.dev/)
- [Tailwind CSS](https://tailwindcss.com/)
- [Lucide](https://lucide.dev/) icons
- [Base44](https://base44.com/) for the backend (database, authentication, hosting)

## How to run it

### Prerequisites

- [Node.js](https://nodejs.org/) (v18 or newer)
- [Git](https://git-scm.com/)
- A Base44 account with this app set up (the app's data and login run on Base44)

### Steps

1. **Clone the repository**
   ```bash
   git clone https://github.com/sabehashaikot/Pianora.git
   cd Pianora
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Connect to the Base44 backend.** Create a file named `.env.local` in the project root:
   ```
   VITE_BASE44_APP_ID=your_app_id
   VITE_BASE44_APP_BASE_URL=https://your-app.base44.app
   ```
   You can find your app ID and URL in your Base44 dashboard.

4. **Start the development server**
   ```bash
   npm run dev
   ```
   Open the local URL printed in the terminal (usually http://localhost:5173).

### Optional: full local backend

To run the Base44 backend locally as well:

```bash
npm install -g base44@latest
base44 dev
```

See the [Base44 CLI docs](https://docs.base44.com/developers/references/cli/get-started/overview) for details.

## Project structure

```
src/
  api/          Base44 client setup
  components/   Reusable UI components
  hooks/        Custom React hooks
  lib/          Helper functions
  pages/        App screens (Planner, PracticeMode, Recording, Progress, Community, ...)
base44/         Base44 backend configuration
```

## Publishing changes

Pushing to this repo syncs with Base44. After pushing, open your Base44 dashboard and click **Publish** to update the live app.

## License

This project is licensed under the MIT License. See the [LICENSE](LICENSE) file for details.

## Author

Made by [sabehashaikot](https://github.com/sabehashaikot).
