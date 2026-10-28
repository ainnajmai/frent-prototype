# Project rules
- Validate admin access against the protected existing user_roles table; a failed request must not be interpreted as a missing role.
- Keep authentication event listeners synchronous and defer access queries, preventing auth-lock deadlocks.
- Use bun test for focused logic tests alongside their modules, keeping network failure classification reproducible.
- Admin experience controls use server-authorized RPCs with atomic activity logging; visibility is separate from approval and cannot be overridden by buddies.
- Exclude hidden experiences only from discovery and new bookings, never historical reads; guard booked experience deletion in the database and delete unbooked experiences atomically.