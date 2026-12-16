import { beforeEach, describe, expect, it, vi } from "vitest";
const { from, single, eq, select, deleteRow, update } = vi.hoisted(() => ({
  from: vi.fn(), single: vi.fn(), eq: vi.fn(), select: vi.fn(), deleteRow: vi.fn(), update: vi.fn(),
}));
vi.mock("@/integrations/supabase/client", () => ({ supabase: { from } }));
import { useCRM, type Cliente } from "@/store/crm";

beforeEach(() => {
  vi.clearAllMocks();
  const chain = { delete: deleteRow, update, eq, select, single };
  from.mockReturnValue(chain); deleteRow.mockReturnValue(chain); update.mockReturnValue(chain);
  eq.mockReturnValue(chain); select.mockReturnValue(chain);
  single.mockResolvedValue({ data: { id: "cliente" }, error: null });
  useCRM.setState({ clientes: [{ id: "cliente", oculto: false }, { id: "outro", oculto: false }] as Cliente[], cards: [], posts: [], contratos: [], alertas: [], _scheduleReload: vi.fn() });
});

describe("operações de cliente", () => {
  it("exclui por uma única operação atômica, sem pré-excluir filhos", async () => {
    await useCRM.getState().deleteCliente("cliente");
    expect(from.mock.calls).toEqual([["clientes"]]);
    expect(eq).toHaveBeenCalledWith("id", "cliente");
    expect(select).toHaveBeenCalledWith("id");
    expect(single).toHaveBeenCalledOnce();
    expect(useCRM.getState().clientes.map(c => c.id)).toEqual(["outro"]);
  });
  it("falha de exclusão não remove o cliente localmente nem anuncia sucesso", async () => {
    single.mockResolvedValue({ data: null, error: new Error("Sem permissão") });
    await expect(useCRM.getState().deleteCliente("cliente")).rejects.toThrow("Sem permissão");
    expect(useCRM.getState().clientes).toHaveLength(2);
    expect(useCRM.getState()._scheduleReload).not.toHaveBeenCalled();
  });
  it("arquivamento e desarquivamento confirmados atualizam imediatamente a visibilidade", async () => {
    await useCRM.getState().updateCliente("cliente", { oculto: true });
    expect(useCRM.getState().clientes[0].oculto).toBe(true);
    expect(deleteRow).not.toHaveBeenCalled();
    await useCRM.getState().updateCliente("cliente", { oculto: false });
    expect(useCRM.getState().clientes[0].oculto).toBe(false);
  });
  it("erro ao arquivar mantém o cliente visível", async () => {
    single.mockResolvedValue({ data: null, error: new Error("Falha ao salvar") });
    await expect(useCRM.getState().updateCliente("cliente", { oculto: true })).rejects.toThrow("Falha ao salvar");
    expect(useCRM.getState().clientes[0].oculto).toBe(false);
  });
});
