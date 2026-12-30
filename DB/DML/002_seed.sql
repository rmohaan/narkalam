INSERT INTO release SELECT doc->>'engine',(doc->>'schema')::int,doc->'rules',
 (doc->>'start')::bigint,doc->'positions' FROM staging
ON CONFLICT(engine) DO UPDATE SET rules=excluded.rules,epoch=excluded.epoch,positions=excluded.positions;
INSERT INTO occasion
SELECT doc->>'engine',(e->>'id')::int,e->>'en',e->>'ta',e-'id'-'en'-'ta'
FROM staging, LATERAL jsonb_array_elements(doc->'rules'->'events') e
ON CONFLICT(engine,id) DO UPDATE SET en=excluded.en,ta=excluded.ta,preferences=excluded.preferences;
