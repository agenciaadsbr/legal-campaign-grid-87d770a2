ALTER TABLE public.demandas ADD CONSTRAINT demandas_cliente_id_fkey FOREIGN KEY (cliente_id) REFERENCES public.clientes(id) ON DELETE CASCADE NOT VALID;
ALTER TABLE public.tarefas_sugeridas ADD CONSTRAINT tarefas_sugeridas_cliente_id_fkey FOREIGN KEY (cliente_id) REFERENCES public.clientes(id) ON DELETE CASCADE NOT VALID;
ALTER TABLE public.meeting_tasks ADD CONSTRAINT meeting_tasks_client_id_fkey FOREIGN KEY (client_id) REFERENCES public.clientes(id) ON DELETE CASCADE NOT VALID;
CREATE INDEX IF NOT EXISTS idx_demandas_cliente_id ON public.demandas(cliente_id);
CREATE INDEX IF NOT EXISTS idx_tarefas_sugeridas_cliente_id ON public.tarefas_sugeridas(cliente_id);
CREATE INDEX IF NOT EXISTS idx_meeting_tasks_client_id ON public.meeting_tasks(client_id);
DO $$
BEGIN
  BEGIN
    INSERT INTO public.demandas(cliente_id,titulo,categoria,status,prioridade) VALUES(gen_random_uuid(),'Teste vínculo inexistente','Personalizado','Criar','Media');
    RAISE EXCEPTION 'Falha: demanda órfã foi aceita';
  EXCEPTION WHEN foreign_key_violation THEN RAISE NOTICE 'PASS: novas demandas órfãs bloqueadas'; END;
  BEGIN
    INSERT INTO public.tarefas_sugeridas(cliente_id,titulo) VALUES(gen_random_uuid(),'Teste sugestão órfã');
    RAISE EXCEPTION 'Falha: sugestão órfã foi aceita';
  EXCEPTION WHEN foreign_key_violation THEN RAISE NOTICE 'PASS: novas sugestões órfãs bloqueadas'; END;
  BEGIN
    INSERT INTO public.meeting_tasks(client_id,meeting_id,title) VALUES(gen_random_uuid(),gen_random_uuid(),'Teste delegação órfã');
    RAISE EXCEPTION 'Falha: delegação órfã foi aceita';
  EXCEPTION WHEN foreign_key_violation THEN RAISE NOTICE 'PASS: novas delegações órfãs bloqueadas'; END;
END $$;