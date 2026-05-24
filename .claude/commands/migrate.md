---
description: Create a new database migration safely.
---

I need a migration to: $ARGUMENTS

Delegate to the `database-architect` subagent. The resulting migration must:
- Be reversible or have a clear forward path
- Not break existing rows
- Update relevant queries in `lib/db/queries/`
- Have a brief comment in the migration file: what + why
