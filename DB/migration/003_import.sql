CREATE TEMP TABLE places ON COMMIT DROP AS
 SELECT doc->>'engine' engine,l->>'id' id,l->>'method' method,(l->>'latitude')::float8 latitude,
 (l->>'longitude')::float8 longitude,l->>'zone' zone,l->'days' days
 FROM staging,LATERAL jsonb_array_elements(doc->'locations') l;
INSERT INTO location SELECT id,method,engine,latitude,longitude,zone FROM places
 ON CONFLICT(id) DO UPDATE SET latitude=excluded.latitude,longitude=excluded.longitude,zone=excluded.zone;
CREATE TEMP TABLE dates ON COMMIT DROP AS
 SELECT id location_id,(d->>'date')::date civil_date,
 to_timestamp(nullif((d->>'previous')::bigint,0)) previous_rise,
 to_timestamp(nullif((d->>'rise')::bigint,0)) sunrise,
 to_timestamp(nullif((d->>'set')::bigint,0)) sunset,
 to_timestamp(nullif((d->>'next')::bigint,0)) next_rise,d->'spans' spans
 FROM places,LATERAL jsonb_array_elements(days) d;
INSERT INTO solar_day SELECT location_id,civil_date,previous_rise,sunrise,sunset,next_rise FROM dates
 ON CONFLICT(location_id,civil_date) DO UPDATE SET previous_rise=excluded.previous_rise,
 sunrise=excluded.sunrise,sunset=excluded.sunset,next_rise=excluded.next_rise;
CREATE TEMP TABLE slots ON COMMIT DROP AS
 SELECT location_id,civil_date,to_timestamp((s->>0)::bigint) starts,to_timestamp((s->>1)::bigint) ends,s factors
 FROM dates,LATERAL jsonb_array_elements(spans) s;
INSERT INTO period(location_id,civil_date,starts,ends,factors) SELECT * FROM slots
 ON CONFLICT(location_id,civil_date,starts) DO UPDATE SET ends=excluded.ends,factors=excluded.factors;
