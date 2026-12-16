import { describe, expect, it } from "vitest";
import { buildUnifiedTasks } from "@/lib/minhasTarefas";
import type { Card, Cliente } from "@/store/crm";

const bianca = "a1c70ff0-18ad-48f8-a7ad-adc633977cc2";
const card = (id: string, status: string): Card => ({
  id, cliente_id: "santos-araujo", titulo_card: id, status_card: status,
  mes_referencia: 1, numero_semana: 1, responsaveis: [bianca],
  responsaveis_postagem: ["andrei"], created_at: "2026-12-01T12:00:00Z",
  approval_waiting_since: status === "Revisar" ? "2026-12-15T12:00:00Z" : null,
});
const build = (cards: Card[], responsavelId = bianca) => buildUnifiedTasks({
  responsavelId, authUserId: null, cards, demandas: [], planejamento: [],
  documentacao: [], clientes: [{ id: "santos-araujo", nome_cliente: "Santos Araújo", oculto: false } as Cliente],
});

describe("visibilidade de posts por colaborador", () => {
  it("mantém Revisar em aprovação mesmo quando o cliente tem posts em Criar", () => {
    const tasks = build([card("criacao", "Criar"), card("aprovacao", "Revisar")]);
    const approval = tasks.filter((t) => t.status === "aprovacao");
    expect(approval).toHaveLength(1);
    expect(approval[0].origem_id).toBe("aprovacao");
    expect(approval[0].approval_waiting_since).toBe("2026-12-15T12:00:00Z");
    expect(tasks.filter((t) => t.status === "pendente")).toHaveLength(1);
  });

  it("reconhece aprovação do cliente escrita por extenso sem misturar com Criar", () => {
    const tasks = build([card("criacao", "Criar"), card("cliente", "Aguardando aprovação do cliente")]);
    expect(tasks.find((t) => t.origem_id === "cliente")?.status).toBe("aprovacao");
  });

  it("mantém espera interna separada dos posts em criação", () => {
    const tasks = build([card("criacao", "Criar"), card("interna", "Aguardando etapa interna")]);
    expect(tasks.find((t) => t.origem_id === "interna")?.status).toBe("aguardando_etapa_interna");
  });

  it("não mostra posts de criação da Bianca para outro responsável", () => {
    expect(build([card("aprovacao", "Revisar")], "outro")).toEqual([]);
  });

  it("preserva a passagem para o responsável pela postagem após aprovação", () => {
    const cards = [card("aprovado", "Agendar")];
    expect(build(cards)).toEqual([]);
    expect(build(cards, "andrei")[0].post_ciclo).toBe("postagem");
  });

  it("ações em massa recebem apenas os cards do grupo de aprovação selecionado", () => {
    const tasks = build([card("criacao", "Criar"), card("revisao-1", "Revisar"), card("revisao-2", "Revisar")]);
    expect(tasks.find((t) => t.status === "aprovacao")?.post_card_ids).toEqual(["revisao-1", "revisao-2"]);
    expect(tasks.find((t) => t.status === "pendente")?.post_card_ids).toEqual(["criacao"]);
    expect(new Set(tasks.map((t) => t.id)).size).toBe(2);
  });
});