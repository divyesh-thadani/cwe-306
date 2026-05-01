# Home Lab: Broken Access Control + CWE-306

This project gives you a realistic beginner-to-intermediate API pentesting lab focused on:
- Broken Access Control (BAC)
- BOLA/IDOR
- CWE-306 (Missing Authentication for Critical Function)

## Quick Start
```bash
cd bac-cwe306-lab
docker compose up --build
```

API: `http://localhost:3000`

Full walkthrough: `docs/lab-guide.md`

## Included Vulnerability Scenarios
- Unauthenticated admin maintenance action (`CWE-306`)
- Unauthenticated API key reset (`CWE-306`)
- BOLA account data access
- Privilege escalation via weak authorization
- Unauthorized fund transfer via broken object-level checks

## Notes
- Intentionally vulnerable. Use only in your local lab.
- Do not expose to public internet.
