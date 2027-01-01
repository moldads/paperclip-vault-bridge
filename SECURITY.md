# Security and privacy

Use only with a Paperclip instance you own or are authorized to access.

The extension uses existing browser-session access. It does not ask for tokens, API keys or passwords. Only loopback origins are accepted. The two supported request paths list companies and the selected company's goals. All requests are GET, and redirects are rejected. Only minimal goal fields leave the injected reader; no request body or write action exists.

Goal titles, company names, and IDs may still be private. Exported notes are stored as plain text in Downloads and must be moved or removed according to your own data rules. Do not attach real reports, IDs, credentials, logs or customer data to public GitHub issues. Report vulnerabilities using GitHub private vulnerability reporting when available. Provide minimized reproduction details without sensitive content.

No browser extension creates a new server-side permission boundary. Paperclip remains responsible for authorizing the authenticated user's API requests. A compromised local service or browser is outside this extension's protection scope.
