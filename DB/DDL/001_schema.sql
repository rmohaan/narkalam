CREATE SCHEMA IF NOT EXISTS muhurtham;
SET LOCAL search_path = muhurtham, pg_catalog;
CREATE TABLE IF NOT EXISTS release (
 engine text PRIMARY KEY, schema_version int NOT NULL CHECK(schema_version=1),
 rules jsonb NOT NULL, epoch bigint NOT NULL, positions jsonb NOT NULL
);
CREATE TABLE IF NOT EXISTS occasion (
 engine text REFERENCES release, id int, en text NOT NULL, ta text NOT NULL,
 preferences jsonb NOT NULL, PRIMARY KEY(engine,id)
);
CREATE TABLE IF NOT EXISTS location (
 id text PRIMARY KEY, method text NOT NULL CHECK(method IN ('vakya','drik')), engine text NOT NULL REFERENCES release,
 latitude double precision NOT NULL CHECK(latitude BETWEEN -90 AND 90),
 longitude double precision NOT NULL CHECK(longitude BETWEEN -180 AND 180),
 zone text NOT NULL, UNIQUE(engine,method,latitude,longitude,zone)
);
CREATE TABLE IF NOT EXISTS solar_day (
 location_id text REFERENCES location, civil_date date,
 previous_rise timestamptz, sunrise timestamptz, sunset timestamptz, next_rise timestamptz,
 PRIMARY KEY(location_id,civil_date)
);
CREATE TABLE IF NOT EXISTS period (
 location_id text, civil_date date, starts timestamptz, ends timestamptz NOT NULL,
 factors jsonb NOT NULL CHECK(jsonb_array_length(factors) IN (16,17)),
 star smallint GENERATED ALWAYS AS ((factors->>2)::smallint) STORED,
 exclusions smallint GENERATED ALWAYS AS ((factors->>10)::smallint) STORED,
 PRIMARY KEY(location_id,civil_date,starts), CHECK(ends>starts),
 FOREIGN KEY(location_id,civil_date) REFERENCES solar_day
);
CREATE INDEX IF NOT EXISTS by_star ON period(location_id,star,starts);
