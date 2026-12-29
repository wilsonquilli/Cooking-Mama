-- Calls the Render server every 3 minutes, because the free plan puts it to sleep
-- after 15 minutes without a visit.
--
-- Run this in Supabase's SQL Editor once the server is on Render. First replace the
-- address below with yours. Running it again just updates the address.
--
-- To stop it:   select cron.unschedule('keep-server-awake');
-- To check it:  select status_code, error_msg, created from net._http_response order by created desc limit 5;

create extension if not exists pg_cron with schema pg_catalog;
create extension if not exists pg_net with schema extensions;

do $setup$
declare
  server text := 'https://YOUR-SERVER.onrender.com';
begin
  server := rtrim(trim(server), '/');
  if server !~ '^https://[a-z0-9.-]+$' then
    raise exception 'Replace the server address near the top with your Render address, like https://cooking-mama-server.onrender.com';
  end if;

  -- The long wait covers the server waking up after a deploy.
  perform cron.schedule('keep-server-awake', '*/3 * * * *', format(
    'select net.http_get(url := %L, timeout_milliseconds := 60000)', server || '/health'));

  -- Each run leaves a row behind, so clear the old ones every night.
  perform cron.schedule('clear-old-cron-runs', '0 4 * * *',
    $$delete from cron.job_run_details where end_time < now() - interval '3 days'$$);
end
$setup$;
