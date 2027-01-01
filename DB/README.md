# Muhurtham (நற்காலம்) · Moving a v1 snapshot to PostgreSQL

The application runs without PostgreSQL. The scripts target PostgreSQL 15+ and psql. Run them against a new, backed-up target database with permission to create the muhurtham schema. Keep the source file and its checksum with the deployment record.

1. Stop the v1 writer and copy its data directory. Check that the snapshot is the compact, single-line UTF-8 JSON produced by the app.
2. From the project root run `psql -X -d your_database -f DB/import.sql`. Use your normal connection settings. The file is read on the client, which avoids server-side file privileges.
3. Confirm that both methods appear in the report for Chennai, with 366 day records each including the previous 31 December.
4. Repeat the same import and confirm the counts remain unchanged. Compare searches from the original snapshot with the future PostgreSQL repository before cutover.

## Script order

- DDL/001_schema.sql creates typed locations, solar days, factor periods, occasions, release data and indexes.
- The driver stages a single JSON document in a temporary table. DML/002_seed.sql loads versioned rules, ephemeris and event labels.
- migration/003_import.sql maps epoch seconds to timestamptz and upserts by the natural keys. A zero solar time means unavailable.
- migration/004_verify.sql checks rows against the file in both directions for imported periods, validates solar boundaries, counts and interval continuity. A failed assertion stops psql and rolls the transaction back.

The scripts target v1.2 and v1.3 snapshots with 16 fields per span and v1.4 through v1.8 snapshots with a seventeenth field for the solar Nakshatra. An altered earlier development schema is not an upgrade target. Do not mix incompatible engine revisions under the same key. These scripts do not delete existing data or install a database driver in v1.

## Rollback

Before switching the future v2 application, retain the verified file, back up the target and stop writes. On an import failure the transaction rolls back. After cutover, freeze and reconcile any new database writes before starting the v1 app on the retained snapshot. Do not overwrite a newer file with the older snapshot without reconciliation.

The import also runs DDL/005_policy.sql and DML/006_policy.sql. Keep data/policy.json with the snapshot. Reimporting an identical (astronomical engine, policy version) pair is safe. A different policy under the same version aborts the transaction. Event preferences remain in the occasion table. The offline published calendar and Java implementations are still application resources.
