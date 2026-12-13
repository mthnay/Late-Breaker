-- The site covers cars only for now (src/lib/features.ts).

-- The starter track-day template no longer invites motorcycles. Only the untouched default wording changes.
UPDATE post_templates
   SET body_tr = replace(body_tr, 'motosiklet ve otomobil sürücülerine açık bir pist günü', 'otomobil sürücülerine açık bir pist günü'),
       body_en = replace(body_en, 'a track day for motorcycle and car drivers', 'a track day for car drivers')
 WHERE body_tr LIKE '%motosiklet ve otomobil sürücülerine açık bir pist günü%'
    OR body_en LIKE '%a track day for motorcycle and car drivers%';

-- The two starter motorcycle programmes (from an earlier seed) are hidden, not deleted:
-- switch them back on in /admin/services when motorcycles return.
UPDATE services SET is_active = false
 WHERE slug IN ('motosiklet-pist-gunu', 'motosiklet-akademisi');
