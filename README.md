# TalynqQ job portal

Angular 22.3.4 client for [Job-Application](https://github.com/mauryashubham-dev/Job-Application/pull/28). See the [illustrated 15-page user guide](docs/TalynqQ-guide.pdf) for registration, applying, reviewing applicants, notifications, administration, mobile use and troubleshooting.

The workspace shows a page-specific loading message and a slow-request hint after eight seconds. Search waits 400 ms after the last keystroke. Pending searches and list refreshes show placeholder rows.

Deploy the backend with POST `/api/workspace/{view}` support before this client. The request body carries pagination and filters through the existing Netlify proxy. Legacy GET endpoints remain available for older clients.

## Local setup

Use Node 24.15 or newer in the 24.x series and npm 11. The .nvmrc file selects Node 24 for local development and Netlify builds. Start the matching Spring API on port 8080 first. From the repository root run

```sh
npm ci
npm start
```

Open http://localhost:4200/login. The development proxy in proxy.json forwards /api to the local backend. public/config.json supplies the API base. Keep it on a trusted origin. The client stores the signed session in local storage. Sign out on shared devices.

## Workspaces

- Job seekers can edit their profile, upload or replace a PDF up to 3 MB, search jobs with filters, save listings, submit applications with an optional cover letter, track stages and manage their reviews.
- Company registration creates a company. Use Hiring dashboard to edit the profile, publish jobs, close or reopen them and remove listings. Applicants displays the original submissions and offers the next valid decision. Legacy companies require verified ownership.
- Administrators can disable or enable accounts, assign verified owners to unowned companies, edit companies and jobs and moderate reviews. Provision the first admin using the backend README.
- Notifications refresh on page navigation and after changes. The server filters and sorts before paging. Choose 10 (default), 20, 50 or 100 rows per page. Changing filters or page size returns to the first page. Use the navigation links at the top on desktop and mobile. Details and forms open on the right.

## Verification

```sh
npm test -- --watch=false
npm run build
```

For a manual integration check, use two browser profiles. Create a company, post a job, then register a job seeker and upload a sample PDF. Apply and verify that a duplicate is blocked. Open Applicants as the employer, download the attached PDF, advance the stage and verify the job seeker's notification. Test that another company cannot read that application.

## Structure and deployment

The active routes are in src/app/app.routes.ts. Auth screens are in features/auth. The shared workspace is in features/workspace/pages/portal with typed API calls in core/portal-api.ts. Previous standalone feature screens remain in the source tree but are not routed. Forms and detail panels use native dialogs with Escape support.

The build writes to dist/client-job-portal. Serve the browser bundle with a fallback to index.html for client routes. For Netlify configure BACKEND_URL to the HTTPS backend origin without /api. Keep the /api proxy ahead of the SPA fallback. Confirm binary PDF transfer and request-size limits on the deployment platform. Production hosting has not been verified.
