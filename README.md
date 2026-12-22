# CareerLens

[Open the workspace](https://ai-resume-analyzer-delta-six.vercel.app) and choose **Try a sample** for a complete review. The guest workspace runs in the browser. No account, model key or container is required.

## Using the workspace

- **Resume analyzer** reads PDF, DOCX, TXT, PNG and JPEG up to 5 MiB. PDF.js extracts text from up to 20 pages. Tesseract reads English on image-only pages and images. Check the text before scoring. Multi-column, mixed scan/text, handwriting and complex layouts may need manual corrections. The input limit is 60,000 characters.
- **Job matching** compares up to three descriptions, normalizes common aliases like JS and JavaScript, and shows matched and missing terms. Only the first usable target affects the readiness score. A small multinomial naive Bayes classifier fitted in the browser ranks roles from ten curated profiles. These are suggestions, not hiring probabilities.
- **Resume builder** starts from notes, an import, analyzer text or a blank form. Choose among 12 templates. Reorder by dragging or using arrow buttons. Save up to ten snapshots, compare or restore them, polish wording and review the live score. Print / PDF uses the browser print dialog. Choose A4, disable browser headers and footers and check page breaks. Compact mode reduces space but cannot guarantee one page. DOCX export uses editable text with simple headings. QR codes appear in the print layout.
- **Compare resumes** shows score and keyword changes plus the first 30 added and removed lines. **Cover letter** has three editable templates. **Portfolio** exports a standalone HTML file from the draft. Check the file for personal information before publishing.
- **Job tracker** provides five stages, notes, dates, links and in-app follow-up reminders. **Interview prep** includes a timed question bank, STAR language cues, a practice history and short coding and aptitude quizzes. **Skill roadmap** offers four weekly milestones with study resources and progress tracking. STAR cues do not assess technical accuracy.
- **Offline use** starts after a successful first load of the production build on HTTPS or localhost. Settings reports when app assets are ready. Allow storage and wait for the initial download of the PDF and English language files. The service worker caches only the listed static resources. Close older tabs to activate a new release. External study links and cloud transfers need connectivity.

## Readiness rubric

| Check | Points |
| --- | ---: |
| Job keyword coverage | 25 |
| Recognized skill overlap | 20 |
| Action lines and measurable outcomes | 15 |
| Standard section headings | 15 |
| Language and clarity | 10 |
| Education or credentials | 5 |
| Email and phone | 5 |
| Text formatting | 5 |

Weights for unavailable job checks are redistributed proportionally. The UI gives a breakdown, line-specific English grammar, punctuation and consistency hints and separate dictionary suggestions. Names and domain terms may be flagged. Visual layout, qualifications and real employer decisions cannot be inferred from this rubric. The browser implementation lives in client/src/intelligence.js. The older HTTP analysis and studio endpoints retain their original deterministic rubric for compatibility.

## Storage and optional sync

Autosave uses IndexedDB in the current browser profile by default. Settings lets you disable autosave, clear data or export and import readable JSON. Use one editing tab at a time. Local files and exports can contain personal information. Only review names, scores and dates are retained for recent reviews. Imported builder fields, target descriptions and saved practice answers are stored as workspace content. Source files and the analyzer text buffer are temporary.

For manual cross-device sync, open Settings, choose **New code**, copy the code somewhere private, then **Upload encrypted**. On the second device paste it and choose **Restore backup**. Re-enter the same code to upload changes. A revision check blocks stale writes. Export current edits before restoring another version. Restoring replaces the workspace. Only the last synced revision is remembered. There is no account recovery or automatic merge.

The client uses Web Crypto AES-GCM with a random 256-bit key and fresh 96-bit IV per upload. The recovery code never goes to the server. Treat it as a bearer secret. POST /api/sync uses a derived access token and a ciphertext of up to 400,000 base64 characters. MongoDB stores a digest of that token, ciphertext, version and expiry. Records become inaccessible after 30 days without an upload and a TTL index removes them asynchronously. Use **Delete cloud copy** to remove a backup early. Clearing browser data is separate. Keep TLS enabled and never log request bodies, tokens or recovery codes.

## Development

Use Node 24 and npm. The client works independently except for cloud transfers.

```sh
npm ci --prefix client
npm ci --prefix server
npm run dev
```

For encrypted sync, copy server/.env.example to server/.env if needed and set MONGODB_URI, PORT and CLIENT_URL. Run `npm run server` in another terminal. The development proxy uses port 5000. Set TRUST_PROXY_HOPS only for a verified proxy chain. Auth routes and account history are restricted to isolated legacy tests. No public account workflow is exposed.

## Verification and deployment

```sh
npm --prefix server test
npm --prefix client test
npm run build
cd client
npx playwright install chromium
npm run test:e2e
```

Use CHANNEL=chrome to test with installed Chrome, or SITE to test a deployed build. The web suite uses synthetic data, offline mode, an intercepted backup transport and axe-core. The server suite runs against an isolated MongoDB instance. Set MONGOMS_SYSTEM_BINARY and MONGOMS_VERSION to reuse a local binary. Run npm audit in both packages before deploying.

Build the client with Vite. Serve client/dist over HTTPS and route /api to the Express service, or set VITE_API_URL at build time. The client Vercel configuration proxies to the Render service. The backend requires MongoDB with permission to create indexes. GET /api/health checks the database. Monitor deployment health, capacity, storage use, timeouts and 429 responses. Hosting and database allowances depend on your plan.

## Legacy data

Run `node migrate.js` from server to count unowned records in the configured database. Verify the target, back up data, disable old API access and restrict archive permissions before using `node migrate.js --apply`. This moves each unowned row to legacy_resume_quarantine in a transaction, preserving its ID and contents. A replica set or sharded deployment with transaction support is required. The script leaves owned rows intact and can resume after interruption. Quarantined records require a separate retention decision.


## License

MIT · Srujan Hariwal
