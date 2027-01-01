CREATE TEMP TABLE policy_lines (seq bigint GENERATED ALWAYS AS IDENTITY, line text) ON COMMIT DROP;
\copy policy_lines(line) FROM 'data/policy.json' WITH (FORMAT csv, DELIMITER E'\x01', QUOTE E'\x02')
CREATE TEMP VIEW staged_policy AS
  SELECT doc->>'engine' AS engine, (definition->>'version')::integer AS version, definition
  FROM staging CROSS JOIN (SELECT string_agg(line,E'\n' ORDER BY seq)::jsonb AS definition FROM policy_lines) policy;
INSERT INTO muhurtham.rule_policy(engine, version, definition)
SELECT engine,version,definition FROM staged_policy
ON CONFLICT (engine,version) DO NOTHING;
DO $$ BEGIN
  IF EXISTS(SELECT * FROM staged_policy EXCEPT SELECT * FROM muhurtham.rule_policy)
  THEN RAISE EXCEPTION 'Existing policy differs. Assign a new rule version.'; END IF;
END $$;
DROP VIEW staged_policy;
