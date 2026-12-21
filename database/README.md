# Daily Plate • Phase 04 • Draft 0.1

Open Architecture.html locally for the interactive spec. No build is needed for the document.

## Reproduce the isolated PostgreSQL checks

Use Node 22 or 24 with npm. From this folder run

    npm ci --ignore-scripts
    node test.mjs

This creates a fresh in-memory PGlite database, mocks auth.users and auth.uid(), builds the schema, inserts artificial records and switches between anonymous and authenticated test roles. It regenerates TEST-RESULTS.txt and metadata.json. No database credentials required. The script deliberately deletes the test identities at the end. Never copy its test auth shim or seed into a hosted database.

## Files

- sql/001_core.sql creates the plate schema, domains, tables, indexes, access controls, triggers and views.
- sql/002_commands.sql adds the meal lifecycle, day completion and reporting functions.
- sql/seed_demo.sql supplies an arithmetic fixture for the test harness only.
- sql/queries.sql provides authenticated read examples.
- metadata.json records database introspection after migrations. The HTML dictionary reflects that version.
- Architecture.html documents the product mapping, diagrams, release gates and deferred work.

## Staging path

For a fresh disposable Supabase-style environment, verify the auth.users table, auth.uid() function and anon/authenticated roles exist. Use an isolated migration owner. Apply 001 then 002 once via a privileged migration session with stop-on-error. Both scripts are transactional. Configure authenticated routing to the custom plate schema only after reviewing default privileges, catalogue projections, and security-definer ownership. Provision profiles and sealed recipe versions through trusted server workflows. The reference migrations do not implement all onboarding or ingestion endpoints.

For a failed change, roll back the transaction or discard a fresh staging instance. Rehearse backup restoration before persistent deployment. Do not drop a schema holding journals. Preserve old browser data and maintain export capability until per-owner counts and totals reconcile. No hosted database has been changed by this package.
