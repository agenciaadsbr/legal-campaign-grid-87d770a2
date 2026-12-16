import { describe, expect, it } from "vitest";
import { filterClientRecords, visibleClientIds } from "@/lib/clientTaskVisibility";
import { buildUnifiedTasks } from "@/lib/minhasTarefas";
import type { Cliente, Card } from "@/store/crm";
import type { Demanda } from "@/store/demandas";
import type { PlanItem } from "@/store/planejamento";
import type { DocumentacaoItem } from "@/store/documentacao";

const cliente = (id: string, oculto = false) => ({ id, oculto, nome_cliente: id } as Cliente);
const records = [{ cliente_id: "ativo" }, { cliente_id: "oculto" }, { cliente_id: "excluido" }];

describe("clientes e tarefas nas centrais", () => {
  it("ocultar retira tarefas dos contadores sem alterar os registros originais", () => {
    const ids = visibleClientIds([cliente("ativo"), cliente("oculto", true)]);
    expect(filterClientRecords(records, ids)).toEqual([{ cliente_id: "ativo" }]);
    expect(records).toHaveLength(3);
  });
  it("desarquivar restaura as tarefas preservadas", () => {
    const clients = [cliente("ativo"), cliente("oculto", true)];
    expect(filterClientRecords(records, visibleClientIds(clients))).toHaveLength(1);
    expect(filterClientRecords(records, visibleClientIds(clients.map(c => ({ ...c, oculto: false }))))).toHaveLength(2);
  });
  it("tarefas órfãs não aparecem quando seu cliente deixou de existir", () => {
    expect(filterClientRecords([{ cliente_id: "excluido" }], visibleClientIds([cliente("ativo")]))).toEqual([]);
  });
  it.each(["minhas", "todos"])("aplica a regra às quatro fontes na visão %s", (scope) => {
    const args = {
      responsavelId: "resp", authUserId: "user",
      ...(scope === "todos" ? { scopeResponsaveisIds: "all" as const, scopeAuthUserIds: "all" as const } : {}),
      demandas: [{ id: "d", cliente_id: "ativo", titulo: "Demanda", categoria: "Personalizado", status: "Criar", prioridade: "Media", responsaveis_ids: ["resp"], data_inicio: "2026-12-16", created_at: "2026-12-16T12:00:00Z" } as Demanda],
      cards: [{ id: "c", cliente_id: "ativo", titulo_card: "Post", status_card: "Criar", responsaveis: ["resp"], mes_referencia: 12, numero_semana: 1 } as Card],
      planejamento: [{ id: "p", cliente_id: "ativo", titulo: "Planejamento", responsavel_id: "resp", status: "pendente", situacao: "precisa_criar", prioridade: "media" } as PlanItem],
      documentacao: [{ id: "a", cliente_id: "ativo", titulo: "Documento", enviado_por: "user", enviado: false } as DocumentacaoItem],
    };
    const original = JSON.stringify(args);
    const tasks = buildUnifiedTasks({ ...args, clientes: [cliente("ativo")] });
    expect(new Set(tasks.map(t => t.fonte))).toEqual(new Set(["demanda", "post", "planejamento", "documentacao"]));
    expect(buildUnifiedTasks({ ...args, clientes: [cliente("ativo", true)] })).toEqual([]);
    expect(buildUnifiedTasks({ ...args, clientes: [] })).toEqual([]);
    expect(buildUnifiedTasks({ ...args, clientes: [cliente("ativo")] })).toHaveLength(tasks.length);
    expect(JSON.stringify(args)).toBe(original);
  });
});
