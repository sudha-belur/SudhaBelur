-- Optional baseline site settings row (placeholders until owner updates in Admin Settings)
insert into site_settings (business_name, contact_phone, contact_email, address, map_url, opening_hours_text)
select
    'SudhaBelur',
    'Owner contact number — configure in Admin Settings',
    'Owner email — configure in Admin Settings',
    'Belur, Hassan District, Karnataka, India (Full street address pending owner confirmation)',
    '',
    'Visit & tailoring hours confirmed manually upon appointment approval.'
where not exists (select 1 from site_settings);
