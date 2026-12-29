# Contributing to STR Ops CRM

Can you help someone complete a follow-up faster? Start with a fictional business. Describe the browser, the exact steps, what happened and what you expected. Public issues must never contain real contact details, exports, credentials or logs from a live provider.

### Three starter contributions

- Add a keyboard shortcut to focus search, with a test that it never steals typing from the editor.
- Add a printable weekly follow-up list with phone numbers and emails hidden by default.
- Add a second local template for a proposal review. Test it without a model.

### Local development

Use Node.js 24. Run `npm start` from the project root. Keep the service on loopback. Edit the source files, then run `npm run build` and `npm test`. Commit the updated demo alongside source changes. Keep submissions small and explain the user-visible difference. Use only generated records in screenshots.

- **src/model.mjs** handles shared validation, totals and the fields allowed in an AI request.
- **src/app.js** contains the interface and synthetic examples.
- **server.mjs** runs the SQLite store and optional provider adapter.
- **build.mjs** assembles the offline demo and the local version.
- **test/desk.test.mjs** covers persistence, input checks, data minimisation and mocked AI.

Before submitting, check keyboard navigation and a narrow phone layout. Verify that no provider is contacted by default. Never commit a database or backup. When reporting suspected security issues, use private vulnerability reporting if the repository has it enabled. Keep sensitive details out of public issues.
