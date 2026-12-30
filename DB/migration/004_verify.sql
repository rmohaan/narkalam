DO $$
BEGIN
 IF EXISTS (SELECT * FROM slots EXCEPT SELECT location_id,civil_date,starts,ends,factors FROM period)
 OR EXISTS (SELECT p.location_id,p.civil_date,p.starts,p.ends,p.factors FROM period p JOIN places l ON l.id=p.location_id EXCEPT SELECT * FROM slots)
 OR EXISTS (SELECT location_id,civil_date,previous_rise,sunrise,sunset,next_rise FROM dates EXCEPT SELECT * FROM solar_day)
 OR EXISTS (SELECT id,method,engine,latitude,longitude,zone FROM places EXCEPT SELECT * FROM location)
 OR EXISTS (SELECT 1 FROM places WHERE jsonb_array_length(days)<>366)
 OR EXISTS (SELECT 1 FROM (SELECT starts,lag(ends) OVER(PARTITION BY location_id,civil_date ORDER BY starts) last_end FROM slots) q WHERE starts<>last_end)
 OR EXISTS (SELECT 1 FROM dates WHERE sunrise<sunset AND sunset<next_rise AND
  (to_timestamp((spans->0->>0)::bigint) IS DISTINCT FROM sunrise OR to_timestamp((spans-> -1 ->>1)::bigint) IS DISTINCT FROM next_rise))
 OR (SELECT count(*) FROM occasion,staging WHERE engine=doc->>'engine')<>(SELECT jsonb_array_length(doc->'rules'->'events') FROM staging)
 THEN RAISE EXCEPTION 'Source and imported calendar differ. Transaction aborted.'; END IF;
END $$;
SELECT location_id, count(DISTINCT civil_date) AS days_with_intervals,count(*) AS intervals FROM slots GROUP BY location_id;
