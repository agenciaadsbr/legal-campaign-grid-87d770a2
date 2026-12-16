import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";

// A página lê tudo do store useCRM; simulamos apenas o que ela consome.
const { state } = vi.hoisted(() => ({
  state: { contratos: [] as any[], clientes: [] as any[] },
}));
vi.mock("@/store/crm", () => ({ useCRM: () => state }));

const { default: Contratos } = await import("@/pages/Contratos");

const contrato = (id: string, cliente_id: string) => ({
  id,
  cliente_id,
  data_inicio: "2026-01-01",
  data_fim: "2026-12-31",
  posts_concluidos: 1,
  total_posts: 2,
});

describe("Página Contratos", () => {
  it("exclui contratos de clientes arquivados da lista e do contador", () => {
    state.clientes = [
      { id: "c-ativo", nome_cliente: "Cliente Ativo", oculto: false },
      { id: "c-arq", nome_cliente: "Cliente Arquivado", oculto: true },
    ];
    state.contratos = [contrato("t1", "c-ativo"), contrato("t2", "c-arq")];

    render(
      <MemoryRouter>
        <Contratos />
      </MemoryRouter>,
    );

    expect(screen.getByText("1 contratos ativos")).toBeTruthy();
    expect(screen.getByText("Cliente Ativo")).toBeTruthy();
    expect(screen.queryByText("Cliente Arquivado")).toBeNull();
  });

  it("exclui contratos órfãos, de clientes que já não existem", () => {
    state.clientes = [{ id: "c-ativo", nome_cliente: "Cliente Ativo", oculto: false }];
    state.contratos = [contrato("t1", "c-ativo"), contrato("t2", "c-removido")];

    render(
      <MemoryRouter>
        <Contratos />
      </MemoryRouter>,
    );

    expect(screen.getByText("1 contratos ativos")).toBeTruthy();
  });
});
