CREATE OR REPLACE FUNCTION public.delete_cliente_related_records()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  DELETE FROM public.ia_tarefa_consultas WHERE demanda_id IN (SELECT id FROM public.demandas WHERE cliente_id = OLD.id);
  DELETE FROM public.task_meeting_summary_views WHERE demanda_id IN (SELECT id FROM public.demandas WHERE cliente_id = OLD.id) OR meeting_id IN (SELECT id FROM public.reunioes WHERE cliente_id = OLD.id);
  DELETE FROM public.meeting_tasks WHERE client_id = OLD.id OR task_id IN (SELECT id FROM public.demandas WHERE cliente_id = OLD.id) OR meeting_id IN (SELECT id FROM public.reunioes WHERE cliente_id = OLD.id);
  DELETE FROM public.tarefas_sugeridas WHERE cliente_id = OLD.id OR demanda_id IN (SELECT id FROM public.demandas WHERE cliente_id = OLD.id) OR reuniao_id IN (SELECT id FROM public.reunioes WHERE cliente_id = OLD.id);
  DELETE FROM public.ia_logs WHERE cliente_id = OLD.id OR demanda_id IN (SELECT id FROM public.demandas WHERE cliente_id = OLD.id) OR reuniao_id IN (SELECT id FROM public.reunioes WHERE cliente_id = OLD.id);
  DELETE FROM public.cadencias_operacionais WHERE cliente_id = OLD.id;
  DELETE FROM public.demandas WHERE cliente_id = OLD.id;
  DELETE FROM public.card_pai WHERE cliente_id = OLD.id;
  DELETE FROM public.cliente_planejamento_itens WHERE cliente_id = OLD.id;
  DELETE FROM public.cliente_documentacao WHERE cliente_id = OLD.id;
  DELETE FROM public.cliente_briefing WHERE cliente_id = OLD.id;
  DELETE FROM public.reunioes WHERE cliente_id = OLD.id;
  DELETE FROM public.project_notes WHERE client_id = OLD.id;
  DELETE FROM public.cards WHERE cliente_id = OLD.id;
  DELETE FROM public.contratos WHERE cliente_id = OLD.id;
  DELETE FROM public.alertas WHERE cliente_id = OLD.id;
  DELETE FROM public.comentarios WHERE cliente_id = OLD.id;
  DELETE FROM public.atividade_cliente WHERE cliente_id = OLD.id;
  RETURN OLD;
END;
$$;
REVOKE ALL ON FUNCTION public.delete_cliente_related_records() FROM PUBLIC, anon, authenticated;
CREATE TRIGGER trg_delete_cliente_related_records AFTER DELETE ON public.clientes FOR EACH ROW EXECUTE FUNCTION public.delete_cliente_related_records();
DO $$
DECLARE c uuid := gen_random_uuid(); other_c uuid := gen_random_uuid(); d uuid := gen_random_uuid(); other_d uuid := gen_random_uuid(); post_card uuid := gen_random_uuid();
BEGIN
  BEGIN
    INSERT INTO public.clientes(id,nome) VALUES(c,'Teste temporário exclusão'),(other_c,'Teste temporário preservação');
    INSERT INTO public.demandas(id,cliente_id,titulo,categoria,status,prioridade) VALUES(d,c,'Teste exclusão','Personalizado','Criar','Media'),(other_d,other_c,'Teste preservação','Personalizado','Criar','Media');
    INSERT INTO public.cards(id,cliente_id,titulo,status) VALUES(post_card,c,'Teste post','Criar');
    INSERT INTO public.posts(card_id,titulo,status) VALUES(post_card,'Teste post','Criar');
    INSERT INTO public.cliente_planejamento_itens(cliente_id,bloco,secao,titulo) VALUES(c,'teste','teste','Teste planejamento');
    INSERT INTO public.comentarios_demandas(demanda_id,usuario_id,texto) VALUES(d,gen_random_uuid(),'Teste histórico');
    UPDATE public.clientes SET oculto=true WHERE id=c;
    IF NOT EXISTS(SELECT 1 FROM public.demandas WHERE id=d) THEN RAISE EXCEPTION 'Arquivar apagou tarefas'; END IF;
    UPDATE public.clientes SET oculto=false WHERE id=c;
    IF NOT EXISTS(SELECT 1 FROM public.demandas WHERE id=d) THEN RAISE EXCEPTION 'Desarquivar não preservou tarefas'; END IF;
    DELETE FROM public.clientes WHERE id=c;
    IF EXISTS(SELECT 1 FROM public.demandas WHERE cliente_id=c) OR EXISTS(SELECT 1 FROM public.cards WHERE cliente_id=c) OR EXISTS(SELECT 1 FROM public.posts WHERE card_id=post_card) OR EXISTS(SELECT 1 FROM public.cliente_planejamento_itens WHERE cliente_id=c) OR EXISTS(SELECT 1 FROM public.comentarios_demandas WHERE demanda_id=d) OR EXISTS(SELECT 1 FROM public.atividade_cliente WHERE cliente_id=c) THEN RAISE EXCEPTION 'Exclusão deixou registros vinculados'; END IF;
    IF NOT EXISTS(SELECT 1 FROM public.demandas WHERE id=other_d) THEN RAISE EXCEPTION 'Exclusão afetou outro cliente'; END IF;
    RAISE EXCEPTION USING ERRCODE='ZX001', MESSAGE='Testes concluídos; descartar fixtures';
  EXCEPTION WHEN SQLSTATE 'ZX001' THEN RAISE NOTICE 'PASS: arquivar e desarquivar preservam; excluir limpa vínculos sem afetar outro cliente; fixtures revertidas';
  END;
END $$;