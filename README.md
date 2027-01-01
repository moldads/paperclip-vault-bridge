# Paperclip Vault Bridge

An independent, lightweight browser extension that exports Paperclip company goals as Markdown snapshots ready to keep in an Obsidian vault or any Markdown editor.

Paperclip manages live operational state. A private vault can retain dated records of goals and their relationships for review, planning and handoff without copying an entire operational database.

## What v0.1.0 does

- Select a company from a locally running, already authenticated Paperclip instance.
- Retrieve the selected company's goals using read-only API requests.
- Export a dated Markdown snapshot containing goal titles, statuses, IDs and parent IDs; flag parent IDs not returned by the API.
- Count planned, active, achieved, cancelled and unfamiliar goal statuses.
- Exclude descriptions, agent information, credentials, private notes and other unnecessary fields. Reject duplicate and cross-company records rather than exporting partial data.
- No cloud service, background jobs, AI-model calls, paid API keys or server changes.

## Install locally

1. Download or clone the repository. Keep its directory intact.
2. Open Chromium or Chrome at `chrome://extensions`, enable Developer mode, and choose **Load unpacked**.
3. Select the directory containing `manifest.json`.
4. Start and sign in to your existing local Paperclip instance.
5. With the Paperclip tab active, click Vault Bridge in the extensions toolbar, then **Load companies**.
6. Choose the intended company and click **Export goals (.md)**.
7. Find the Markdown file in Downloads. Move it to a private folder inside your Obsidian vault.

This version supports only loopback HTTP/S addresses (localhost, 127.0.0.1, ::1) and relies on an existing browser session. It does not open a port, start Paperclip, request credentials or write into a vault automatically.

## Development

No package installation is required. Run the offline test suite with Node.js 20 or newer:

```sh
npm test
```

The API contract follows Paperclip's documented goal and company routes:
- [Goals and Projects](https://github.com/paperclipai/paperclip/blob/master/docs/api/goals-and-projects.md)
- [API reference](https://github.com/paperclipai/paperclip/blob/master/skills/paperclip/references/api-reference.md)

The initial release targets the response shape used by Paperclip 2026.1221.0 and compatible versions. Local unit tests use fixed data and a mock fetch, not a live Paperclip server; a real authenticated end-to-end check is still required. Unknown response shapes are rejected rather than silently converted.

## Privacy and scope

Goal titles and identifiers can still contain confidential information. Never publish generated notes without permission. Keep private notes, client data, credentials and company-specific rules out of this public project. The extension contains no telemetry and uses only `activeTab` and `scripting` permissions. It sends only GET requests to the chosen local Paperclip origin.

This is a one-way export, not a live synchronization, authentication system, backup of all company data, or integration that supplies agents with access to private vaults.

## Roadmap (not implemented)

- Opt-in incremental snapshots and comparison to an earlier exported note.
- User-approved task checkpoint selection and export.
- More explicit compatibility tests against supported Paperclip releases.
- A tightly scoped, separately reviewed read interface for selected notes; no automatic agent access to entire vaults.

Feedback and bug reports are welcome; see [SECURITY.md](SECURITY.md). This project is independent and is not affiliated with Paperclip or Obsidian.
