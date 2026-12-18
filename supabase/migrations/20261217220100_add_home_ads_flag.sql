/*
# Feature flag `home_ads`

Switches the AdSense ads on the home page on and off without a deploy
(openspec change show-ads-on-home, docs/ads.md). Off by default; an admin turns
it on in the admin panel once the ad units, the slot id env vars and Google's
consent message are set up. Running it again changes nothing.
*/

INSERT INTO feature_flags (key, enabled) VALUES ('home_ads', false)
ON CONFLICT (key) DO NOTHING;
