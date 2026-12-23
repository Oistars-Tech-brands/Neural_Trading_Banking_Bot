# Security Policy

## Supported Scope

The repository currently contains a single-page React prototype and Supabase migrations. Security updates apply to source code and migrations in the default branch.

## Reporting a Vulnerability

Do not report sensitive vulnerabilities in public issues or pull requests.

1. Open a GitHub Security Advisory for this private repository.
2. Include affected files, reproduction steps, impact, and any safe proof of concept.
3. Do not access customer data or third-party systems.
4. Use a dedicated test account and synthetic data.

GitHub will notify repository maintainers and can coordinate a private fix and disclosure.

## Current Security Status

The initial migrations intentionally enable public CRUD through the Supabase anon and authenticated roles for a single-tenant demonstration. That design provides no user separation and must not be treated as a production authorization model.

Known controls to add before production use:

- Supabase Authentication
- Per-user or per-role Row Level Security policies
- Server-side business-authorization checks
- Restricted service-role usage
- Transactional and idempotent trade and balance operations
- Audit logs for administrative changes
- Rate limiting and abuse monitoring
- Input validation and output encoding
- Secret rotation and environment-specific configuration
- Backup, restore, and incident-response procedures

## Data Handling

The schema can contain names, email addresses, phone numbers, customer tiers, risk scores, balances, payout destinations, trade records, and transaction records.

- Use synthetic data in development and demos.
- Never place database credentials in source control or browser code.
- The Supabase anon key identifies a browser client; it is not a secret and does not grant authorization by itself.
- Keep service-role credentials only on trusted server infrastructure.
- Encrypt data in transit and use managed database encryption at rest.
- Add retention and deletion policies appropriate to the applicable jurisdiction.

## Browser and Build Security

- No secrets should appear in `VITE_*` variables.
- Keep dependencies and lockfile synchronized.
- Run `npm audit` and dependency review before release.
- Serve the app over HTTPS.
- Configure CSP, HSTS, and restrictive CORS headers at the hosting layer.
- Pin and review Supabase projects and URLs per environment.
- Avoid embedding real payout, banking, or brokerage credentials.

## Financial and Market Safety

- Prices are simulated client-side and must not be used for investment decisions.
- No real order, payment, clearing, settlement, or custody operation is implemented.
- Prevent negative balances and validate quantity and notional values at the database boundary.
- Real implementations require atomic balance/ledger updates and reconciliation.

## Recommended Supabase Policy Direction

Replace `USING (true)` and `WITH CHECK (true)` policies with role-based predicates backed by authenticated user identity, for example:

```sql
CREATE POLICY "authenticated_customers_read"
ON customers
FOR SELECT
TO authenticated
USING (
  auth.uid() IS NOT NULL
);
```

Policies above are only examples. Production rules must map users to authorized customer, account, and staff scopes and deny all access by default.

## Dependency and Delivery Checks

Before release:

```bash
npm ci
npm run typecheck
npm run lint
npm run build
npm audit
```

Review database migrations, RLS policies, grants, and build output in staging before production deployment.
