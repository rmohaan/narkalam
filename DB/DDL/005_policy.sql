CREATE TABLE IF NOT EXISTS muhurtham.rule_policy (
  engine text NOT NULL REFERENCES muhurtham.release(engine),
  version integer NOT NULL CHECK(version > 0),
  definition jsonb NOT NULL CHECK (definition ?& ARRAY['common','vehicle','personal','tolerance']
    AND (definition->>'version')::integer = version),
  PRIMARY KEY(engine,version)
);
