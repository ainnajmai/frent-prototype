# Project rules
- Validate admin access against the protected existing user_roles table; a failed request must not be interpreted as a missing role.
- Keep authentication event listeners synchronous and defer access queries, preventing auth-lock deadlocks.
- Use bun test for focused logic tests alongside their modules, keeping network failure classification reproducible.