# CareerLens · AI Resume Analyzer

CareerLens extracts PDF and DOCX text, checks resume structure, compares two versions, estimates fit against up to three job descriptions and exports PDF reports. Google Gemini provides coaching and PDF layout feedback. Users can keep reports in a private account for 30 days.

## Career studio

Guest mode is enabled by default. Choose Resume builder, Cover letter, Mock interview or Skill roadmap from the navigation. Write sections manually, import parsed text from Overview, or generate a draft from notes. Switch between Classic, Modern and Minimal layouts. Review section suggestions before applying them. Undo restores the last AI change. Print your resume or cover letter using the browser's Save as PDF option.

Supply a target role for the editable cover letter and four-week skill plan. Practice three interview questions and request feedback on each answer. When Gemini times out or returns an unusable result, the interview and roadmap offer labeled templates or basic text checks. Changing the role or editing the draft clears dependent results. The editor keeps drafts in memory during navigation. Save a PDF before refreshing or signing out.

POST /api/studio accepts guest JSON with action, draft and role. Actions are build, improve, letter, questions, review and roadmap. Each AI action uses one daily unit. Inputs are sent to Gemini and studio results are excluded from analysis history. Numeric checks cannot verify every claim. Review generated text before use.

## Local setup

Use Node.js 24, npm and MongoDB. From the repository root run

```sh
npm ci --prefix client
npm ci --prefix server
```

Copy server/.env.example to server/.env if you have no local configuration. Set MONGODB_URI and GEMINI_API_KEY. GEMINI_MODEL defaults to gemini-3.6-flash. Use a model available to your account that accepts PDFs and JSON output. Set CLIENT_URL to exact allowed origins, separated by commas. Keep all secrets server-side.

Run `npm run server` and `npm run dev` in separate terminals. Open http://localhost:5173 and open the guest workspace. The development server proxies /api to port 5000. Use VITE_API_URL only for separate API hosting.

## Verification

```sh
npm --prefix server test
npm --prefix client test
npm run build
```

Install both dependency trees before testing. Integration tests use an isolated MongoDB process and simulated Gemini responses. The first run may download MongoDB. To use an installed binary, set MONGOMS_SYSTEM_BINARY and MONGOMS_VERSION. CI runs both suites, the production build and dependency checks.

## Data handling and migration

The login UI is turned off. Account API routes and history are disabled by default. Existing records stay private. Guest users cannot save reports. Set ACCOUNTS_ENABLED=true only when restoring account support.

- The browser keeps the bearer token in memory. Refreshing loses the local token. When accounts are enabled, sign-out revokes the server session. Sessions expire after eight hours. Usernames are local accounts without password recovery.
- Selecting a file sends it to the API for text extraction. Analysis sends resume text, PDF bytes when available, and job descriptions to Gemini. DOCX files use extracted text. Scans with no extracted text use Gemini transcription. Review the provider's retention terms before processing personal data.
- Saving is off by default. Saved reports include the filename, derived keywords, coaching excerpts and a fingerprint for reuse within that account. Full source documents and raw resume fields are excluded. Comparisons are transient. Expired reports disappear from queries immediately and MongoDB TTL indexes remove them asynchronously.
- Legacy rows without an owner remain inaccessible and have no automatic expiration. Before rollout, back up and inventory them, restrict access to the old deployment and arrange an authorized migration or deletion. Never assign old records by filename. The old API allowed global access. Review historical access logs if it was public.

## Operational checks

Run `node server/load-check.js` from the root after installing dependencies. It starts a temporary database, sends eight concurrent synthetic analyses and 60 history reads in batches of 12, and reports latency. Gemini is simulated to isolate API and database performance. Use staging for capacity planning.

Run `node migrate.js` from server to count unowned records in the configured database. Verify the target, back up data, disable old API access and restrict archive permissions before using `node migrate.js --apply`. This moves each unowned row to legacy_resume_quarantine in a transaction, preserving its ID and contents. A replica set or sharded deployment with transaction support is required. The script leaves owned rows intact and can resume after interruption. Quarantined records require a separate retention decision.

## Scoring

The text rubric awards up to 15 points for contact fields, 30 for sections, 20 for quantified lines, 20 for bullets or action verbs and 15 for line length. With usable first-role keywords these weights scale to 80 points and unique keyword coverage contributes 20. Each component is rounded separately. English headings and simple text rules can miss valid experience. Comparisons show line additions and removals with whitespace trimmed, up to 30 each.

Role estimates weight Gemini hard skills at 50%, soft skills at 20% and experience at 30%. The server checks proposed skill names against the job and resume. It discards rewrites with unsupported numeric values. Verify factual claims manually. Scores have no demonstrated correlation with hiring decisions. Before making accuracy claims, evaluate repeated live runs on labeled, consented examples across industries and experience levels.

## API

Register or log in with JSON fields name and password at POST /api/auth/register or /api/auth/login. Send Authorization Bearer tokens on protected calls. POST /api/auth/logout ends the session.

| Route | Input |
|---|---|
| POST /api/extract-text | One multipart resume, rate limited, independent of MongoDB |
| POST /api/analyze | Multipart resume or resumeText, jobs as a JSON array string, optional save string true |
| POST /api/compare | Two multipart resume fields and zero or one job in jobs |
| GET /api/history | Optional before cursor from the previous page's next field |
| GET or DELETE /api/history/:id | One owned report |
| DELETE /api/history | Clear the current user's reports |
| GET /health | Checks database connectivity and presence of model configuration |

Files are limited to 5 MiB each, PDFs to 20 pages, resume text to 60,000 characters and each job to 12,000 characters. Daily AI budgets reset at UTC midnight and allow 20 units per account, 60 per IP and 500 globally. Analysis costs one unit and comparison costs two. Failed provider calls can consume units. Additional short-term limits apply per process.

## Deployment checklist

1. Use a long-running Node host with child processes enabled. Build with npm run build and start npm run server with NODE_ENV=production. Express serves client/dist on the same origin. For split hosting deploy client separately with VITE_API_URL pointing to the Node host. Avoid the legacy root serverless setup for file processing.
2. Configure TLS, a restricted database account with index creation permissions, and exact CLIENT_URL values. Verify unique and TTL indexes. Set TRUST_PROXY_HOPS only to the verified number of trusted reverse proxies and prevent direct bypass of the proxy.
3. Allow 12 MiB multipart requests and at least 100 seconds upstream. Apply host memory and concurrency limits. Monitor request IDs, latency, 429 and 5xx counts. Avoid logging request bodies, authorization headers or model responses.
4. In staging verify /health, registration, logout, isolation, PDF and DOCX parsing, scanning, three-role reports, deletion and comparison with synthetic inputs. Confirm real provider authentication and output quality separately. Load test the expected concurrency and configure billing alerts. Roll back only to a version with owner-scoped access.

## 📄 License

This project is licensed under the [MIT License](LICENSE).

---

<div align="center">
  Made with ❤️ by <a href="https://github.com/Srujanhariwal18">Srujan Hariwal</a>
</div>
