\set ON_ERROR_STOP on
BEGIN;
\ir DDL/001_schema.sql
CREATE TEMP TABLE staging(doc jsonb NOT NULL CHECK
 (doc ?& ARRAY['schema','engine','rules','positions','start','locations'] AND
 doc->>'schema'='1' AND jsonb_array_length(doc->'locations')>0)) ON COMMIT DROP;
\copy staging(doc) FROM 'data/panchangam-2027.json' WITH (FORMAT csv, DELIMITER E'\x01', QUOTE E'\x02')
DO $$ BEGIN IF (SELECT count(*) FROM staging)<>1 THEN RAISE EXCEPTION 'Expected one JSON document'; END IF; END $$;
\ir DML/002_seed.sql
\ir migration/003_import.sql
\ir migration/004_verify.sql
\ir DDL/005_policy.sql
\ir DML/006_policy.sql
COMMIT;
