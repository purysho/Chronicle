# Security Policy

Chronicle is a zero-backend, local-first web application.

## Built-in safeguards
- Strict Content Security Policy (`connect-src 'none'`, `object-src 'none'`, `frame-src 'none'`).
- No accounts, analytics, cookies, or external network requests.
- Safe JSON escaping for standalone HTML exports (`safeJsonForScriptTag`).
- Formula-injection neutralisation for CSV exports (`escapeCsvCell`).
- Prototype-pollution key guard on imported JSON backups and packs (`hasDangerousKey`).

## Reporting a vulnerability
Please open a private security advisory on GitHub once the repository is public, or contact the maintainer directly. Do not include student personal data in reports.
