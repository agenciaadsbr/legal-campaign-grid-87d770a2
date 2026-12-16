# Task visibility
- Group Central de Tarefas posts by client, responsible, contract, cycle and monitored status; approval/waiting posts must not be masked by active creation posts.
- Store exact post card IDs on unified groups and use them for bulk actions; reconstructing membership from client and responsible can mutate unrelated statuses or contracts.
- Central task lists and counters must scope every source to existing, non-hidden clients via clientTaskVisibility; archived project data remains available for restoration.
- Client deletion uses one checked DELETE on clientes and its transactional cleanup trigger; never pre-delete children in the browser, to avoid partial data loss.