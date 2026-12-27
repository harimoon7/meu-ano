-- Relógio dos avisos: a cada minuto o Supabase chama o app, que envia as notificações do horário.
-- Rode depois de publicar o app. Para desligar: select cron.unschedule('meuano-avisos');
create extension if not exists pg_cron;
create extension if not exists pg_net;
select cron.schedule('meuano-avisos', '* * * * *', $$
  select net.http_post(
    url := 'https://meu-ano-murex.vercel.app/api/push/tick',
    headers := jsonb_build_object('content-type', 'application/json', 'authorization', 'Bearer ' || (select value from public.app_secrets where key = 'cron')),
    body := '{}'::jsonb, timeout_milliseconds := 20000);
$$);
-- limpa o registro das execuções antigas
select cron.schedule('meuano-limpeza', '0 5 * * *', $$ delete from cron.job_run_details where end_time < now() - interval '2 days' $$);
