ALTER TABLE public.demandas DROP CONSTRAINT demandas_cliente_id_fkey;
ALTER TABLE public.demandas ADD CONSTRAINT demandas_cliente_id_fkey FOREIGN KEY(cliente_id) REFERENCES public.clientes(id) ON DELETE NO ACTION DEFERRABLE INITIALLY DEFERRED NOT VALID;
DO $$
DECLARE c uuid := gen_random_uuid(); d uuid := gen_random_uuid();
BEGIN
  BEGIN
    INSERT INTO public.clientes(id,nome) VALUES(c,'Teste temporário exclusão');
    INSERT INTO public.demandas(id,cliente_id,titulo,categoria,status,prioridade) VALUES(d,c,'Teste exclusão completa','Personalizado','Criar','Media');
    INSERT INTO public.ia_tarefa_consultas(demanda_id,pergunta,resposta) VALUES(d,'Teste','Teste');
    INSERT INTO public.task_meeting_summary_views(demanda_id,user_id) VALUES(d,gen_random_uuid());
    DELETE FROM public.clientes WHERE id=c;
    IF EXISTS(SELECT 1 FROM public.demandas WHERE id=d) OR EXISTS(SELECT 1 FROM public.ia_tarefa_consultas WHERE demanda_id=d) OR EXISTS(SELECT 1 FROM public.task_meeting_summary_views WHERE demanda_id=d) THEN RAISE EXCEPTION 'Limpeza deixou registros auxiliares'; END IF;
    SET CONSTRAINTS demandas_cliente_id_fkey IMMEDIATE;
    RAISE EXCEPTION USING ERRCODE='ZX001', MESSAGE='Testes concluídos; descartar fixtures';
  EXCEPTION WHEN SQLSTATE 'ZX001' THEN RAISE NOTICE 'PASS: exclusão completa remove demandas, consultas IA e leituras; fixtures revertidas'; END;
  BEGIN
    INSERT INTO public.demandas(cliente_id,titulo,categoria,status,prioridade) VALUES(gen_random_uuid(),'Teste vínculo inexistente','Personalizado','Criar','Media');
    SET CONSTRAINTS demandas_cliente_id_fkey IMMEDIATE;
    RAISE EXCEPTION 'Demanda órfã foi aceita';
  EXCEPTION WHEN foreign_key_violation THEN RAISE NOTICE 'PASS: novo vínculo inexistente rejeitado ao concluir operação'; END;
END $$;