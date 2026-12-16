# Clientes e tarefas vinculadas
- [x] Garantir exclusão atômica das tarefas e registros vinculados ao excluir cliente, sem afrouxar permissões.
- [x] Ocultar tarefas de clientes arquivados nas centrais e contadores, preservando-as para desarquivar.
- [x] Cobrir exclusão e visibilidade: testes, testes transacionais no banco e prévia com dados simulados.
- [x] Preservar as 94 demandas antigas órfãs e apenas ocultá-las, conforme decisão do usuário.

# Achados dos agentes (16/12)
- [x] Cargas paginadas não podem tratar dados incompletos como totais: falha de página preserva o último conjunto completo.
- [x] Contratos de clientes arquivados ou inexistentes fora da lista e do contador.
- [ ] Histórico de tarefas (~9.700 linhas) carregado em todas as telas; mover para carregar só ao abrir a tarefa. Aguardando decisão do usuário.
- [ ] 57 avisos graves de permissão (RLS): quase toda tabela legível por qualquer conta criada. Adiado por decisão do usuário; não alterar permissões sem nova autorização.
- [ ] Publicar para levar as correções ao site ativo.
