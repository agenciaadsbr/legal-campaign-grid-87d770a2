import { visibleClientIds, filterClientRecords } from "@/lib/clientTaskVisibility";
import { useEffect, useMemo, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import { Plus } from "lucide-react";
import { useDemandas, useDemandasBootstrap, useDemandasStore, Demanda, getResponsaveisIds } from "@/store/demandas";
import { useCRM, useCRMBootstrap } from "@/store/crm";
import { useAuth } from "@/hooks/useAuth";
import { DemandasKanban } from "@/components/demandas/DemandasKanban";
import { DemandCard } from "@/components/demandas/DemandCard";
import { DemandaDetalheDialog } from "@/components/demandas/DemandaDetalheDialog";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogDescription,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import { RelatoriosDemandas } from "@/components/demandas/RelatoriosDemandas";
import { ClientesDemandasTable } from "@/components/demandas/ClientesDemandasTable";
import { STATUS_CLIENTE_OPCOES } from "@/components/StatusClienteBadge";
import {
  CATEGORIAS, CATEGORIA_LABEL, PRIORIDADES, PRIORIDADE_LABEL,
  STATUS_DEMANDA, STATUS_DEMANDA_LABEL,
} from "@/lib/demandas-categorias";
import { Calendar } from "@/components/ui/calendar";
import { Card, CardContent } from "@/components/ui/card";

type FiltroRapido = "todas" | "hoje" | "atrasadas" | "semana";

export default function Demandas() {
  useDemandasBootstrap();
  useCRMBootstrap();
  const demandasAll = useDemandas((s) => s.demandas);
  const { clientes, responsaveis } = useCRM();
  const demandas = useMemo(() => filterClientRecords(demandasAll, visibleClientIds(clientes)), [demandasAll, clientes]);
  const clientesOrdenados = useMemo(
    () => [...clientes].sort((a, b) => a.nome_cliente.localeCompare(b.nome_cliente, "pt-BR")),
    [clientes]
  );
  const { user } = useAuth();

  const [novaOpen, setNovaOpen] = useState(false);
  const [novaClienteId, setNovaClienteId] = useState<string>("");
  const [novaCategoria, setNovaCategoria] = useState<string>("Personalizado");
  const [criandoRascunho, setCriandoRascunho] = useState(false);
  const [selecionada, setSelecionada] = useState<Demanda | null>(null);
  const [rascunhoId, setRascunhoId] = useState<string | null>(null);

  const [busca, setBusca] = useState("");
  const [fCliente, setFCliente] = useState<string>("todos");
  const [fResp, setFResp] = useState<string>("todos");
  const [fCat, setFCat] = useState<string>("todas");
  const [fPrio, setFPrio] = useState<string>("todas");
  const [fStatus, setFStatus] = useState<string>("todos");
  const [fStatusGlobal, setFStatusGlobal] = useState<string>("todos");
  const [fRapido, setFRapido] = useState<FiltroRapido>("todas");
  const [calMonth, setCalMonth] = useState<Date>(new Date());

  const filtradas = useMemo(() => {
    const hojeIni = new Date(); hojeIni.setHours(0, 0, 0, 0);
    const hojeFim = new Date(); hojeFim.setHours(23, 59, 59, 999);
    const semana = new Date(); semana.setDate(semana.getDate() + 7);

    const clientesPorStatus = new Map(
      clientes.map((c) => [c.id, c.status_global ?? "Onboarding"]),
    );

    return demandas.filter((d) => {
      if (busca && !d.titulo.toLowerCase().includes(busca.toLowerCase())) return false;
      if (fCliente !== "todos" && d.cliente_id !== fCliente) return false;
      if (fResp !== "todos" && !getResponsaveisIds(d).includes(fResp)) return false;
      if (fCat !== "todas" && d.categoria !== fCat) return false;
      if (fPrio !== "todas" && d.prioridade !== fPrio) return false;
      if (fStatus !== "todos" && d.status !== fStatus) return false;
      if (
        fStatusGlobal !== "todos" &&
        clientesPorStatus.get(d.cliente_id) !== fStatusGlobal
      )
        return false;
      if (fRapido === "atrasadas" && d.status !== "Atrasado") return false;
      if (fRapido === "hoje") {
        if (!d.data_limite) return false;
        const dl = new Date(d.data_limite);
        if (dl < hojeIni || dl > hojeFim) return false;
      }
      if (fRapido === "semana") {
        if (!d.data_limite) return false;
        const dl = new Date(d.data_limite);
        if (dl < hojeIni || dl > semana) return false;
      }
      return true;
    });
  }, [demandas, clientes, busca, fCliente, fResp, fCat, fPrio, fStatus, fStatusGlobal, fRapido]);

  const [meuResponsavelId, setMeuResponsavelId] = useState<string | null>(null);
  useEffect(() => {
    if (!user?.id) { setMeuResponsavelId(null); return; }
    supabase
      .from("profiles")
      .select("responsavel_id")
      .eq("id", user.id)
      .maybeSingle()
      .then(({ data }) => setMeuResponsavelId(data?.responsavel_id ?? null));
  }, [user?.id]);

  const minhas = useMemo(
    () =>
      filtradas.filter((d) => {
        const ids = getResponsaveisIds(d);
        return (
          (user?.id && ids.includes(user.id)) ||
          (meuResponsavelId && ids.includes(meuResponsavelId)) ||
          (d.criado_por && d.criado_por === user?.id)
        );
      }),
    [filtradas, user, meuResponsavelId]
  );

  const novasSolicitacoes = useMemo(() => {
    const limite = Date.now() - 48 * 60 * 60 * 1000;
    return filtradas.filter(
      (d) => d.status === "Planejamento" || new Date(d.created_at).getTime() > limite
    );
  }, [filtradas]);

  const datasComDemanda = useMemo(() => {
    const map = new Map<string, number>();
    filtradas.forEach((d) => {
      if (!d.data_limite) return;
      const k = new Date(d.data_limite).toDateString();
      map.set(k, (map.get(k) ?? 0) + 1);
    });
    return map;
  }, [filtradas]);

  return (
    <div className="p-3 space-y-2 animate-fade-in">
      <div>
        <h1 className="text-2xl font-bold leading-tight">Demandas</h1>
        <p className="text-xs text-muted-foreground">
          Tarefas operacionais por cliente — separadas dos posts
        </p>
      </div>

      {/* Filtros */}
      <Card>
        <CardContent className="p-2 flex flex-wrap items-center gap-1.5">
          <Input
            value={busca}
            onChange={(e) => setBusca(e.target.value)}
            placeholder="Buscar por título..."
            className="w-56 h-9"
          />
          <Select value={fCliente} onValueChange={setFCliente}>
            <SelectTrigger className="h-9 w-44"><SelectValue placeholder="Cliente" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="todos">Todos clientes</SelectItem>
              {clientesOrdenados.map((c) => <SelectItem key={c.id} value={c.id}>{c.nome_cliente}</SelectItem>)}
            </SelectContent>
          </Select>
          <Select value={fResp} onValueChange={setFResp}>
            <SelectTrigger className="h-9 w-56"><SelectValue placeholder="Responsável da Demanda" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="todos">Todos responsáveis da demanda</SelectItem>
              {responsaveis.map((r) => <SelectItem key={r.id} value={r.id}>{r.nome}</SelectItem>)}
            </SelectContent>
          </Select>
          <Select value={fCat} onValueChange={setFCat}>
            <SelectTrigger className="h-9 w-44"><SelectValue placeholder="Categoria" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="todas">Todas categorias</SelectItem>
              {CATEGORIAS.map((c) => <SelectItem key={c} value={c}>{CATEGORIA_LABEL[c]}</SelectItem>)}
            </SelectContent>
          </Select>
          <Select value={fPrio} onValueChange={setFPrio}>
            <SelectTrigger className="h-9 w-44"><SelectValue placeholder="Prioridade" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="todas">Todas prioridades</SelectItem>
              {PRIORIDADES.map((p) => <SelectItem key={p} value={p}>{PRIORIDADE_LABEL[p]}</SelectItem>)}
            </SelectContent>
          </Select>
          <Select value={fStatus} onValueChange={setFStatus}>
            <SelectTrigger className="h-9 w-40"><SelectValue placeholder="Status" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="todos">Todos status</SelectItem>
              {STATUS_DEMANDA.map((s) => <SelectItem key={s} value={s}>{STATUS_DEMANDA_LABEL[s]}</SelectItem>)}
            </SelectContent>
          </Select>
          <Select value={fStatusGlobal} onValueChange={setFStatusGlobal}>
            <SelectTrigger className="h-9 w-44"><SelectValue placeholder="Status do cliente" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="todos">Todos os status</SelectItem>
              {STATUS_CLIENTE_OPCOES.map((s) => <SelectItem key={s} value={s}>{s}</SelectItem>)}
            </SelectContent>
          </Select>
          <div className="flex items-center gap-1.5">
            <Button
              size="sm"
              className="h-9"
              onClick={() => {
                // Pré-seleciona o cliente do filtro, se houver
                setNovaClienteId(fCliente !== "todos" ? fCliente : "");
                setNovaCategoria(fCat !== "todas" ? fCat : "Personalizado");
                setNovaOpen(true);
              }}
            >
              <Plus className="h-4 w-4 mr-1" /> Nova Tarefa
            </Button>
          </div>
        </CardContent>
      </Card>

      <Tabs defaultValue="clientes">
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <TabsList>
            <TabsTrigger value="clientes">Clientes</TabsTrigger>
            <TabsTrigger value="quadro">Quadro Geral</TabsTrigger>
            <TabsTrigger value="minhas">Minhas Demandas</TabsTrigger>
            <TabsTrigger value="novas">Novas Solicitações</TabsTrigger>
            <TabsTrigger value="calendario">Calendário</TabsTrigger>
            <TabsTrigger value="relatorios">Relatórios</TabsTrigger>
          </TabsList>
          <div className="flex gap-1">
            {(["todas", "hoje", "atrasadas", "semana"] as FiltroRapido[]).map((f) => (
              <Button
                key={f}
                size="sm"
                variant={fRapido === f ? "default" : "outline"}
                onClick={() => setFRapido(f)}
                className="capitalize"
              >
                {f}
              </Button>
            ))}
          </div>
        </div>

        <TabsContent value="quadro" className="mt-2">
          <DemandasKanban demandas={filtradas} onOpen={setSelecionada} />
        </TabsContent>

        <TabsContent value="clientes" className="mt-2">
          <ClientesDemandasTable
            filtroResp={fResp}
            filtroStatus={fStatus}
            filtroPrio={fPrio}
            filtroBusca={busca}
            filtroStatusGlobal={fStatusGlobal}
          />
        </TabsContent>

        <TabsContent value="minhas" className="mt-2">
          {minhas.length === 0 ? (
            <Card><CardContent className="p-8 text-center text-sm text-muted-foreground">
              Nenhuma demanda atribuída a você
            </CardContent></Card>
          ) : (
            <div className="grid grid-cols-[repeat(auto-fill,minmax(260px,1fr))] gap-2 items-start">
              {minhas.map((d) => (
                <DemandCard key={d.id} demanda={d} onClick={() => setSelecionada(d)} />
              ))}
            </div>
          )}
        </TabsContent>

        <TabsContent value="novas" className="mt-2">
          {novasSolicitacoes.length === 0 ? (
            <Card><CardContent className="p-8 text-center text-sm text-muted-foreground">
              Nenhuma nova solicitação
            </CardContent></Card>
          ) : (
            <div className="grid grid-cols-[repeat(auto-fill,minmax(260px,1fr))] gap-2 items-start">
              {novasSolicitacoes.map((d) => (
                <DemandCard key={d.id} demanda={d} onClick={() => setSelecionada(d)} />
              ))}
            </div>
          )}
        </TabsContent>

        <TabsContent value="calendario" className="mt-2">
          <Card>
            <CardContent className="p-4 flex flex-col md:flex-row gap-6">
              <Calendar
                mode="single"
                month={calMonth}
                onMonthChange={setCalMonth}
                modifiers={{
                  hasDemand: (date) => datasComDemanda.has(date.toDateString()),
                }}
                modifiersStyles={{
                  hasDemand: { fontWeight: 700, textDecoration: "underline", color: "hsl(var(--primary))" },
                }}
              />
              <div className="flex-1 max-h-96 overflow-y-auto">
                <div className="text-xs text-muted-foreground mb-2">
                  Demandas com data limite no mês:
                </div>
                <div className="grid grid-cols-[repeat(auto-fill,minmax(260px,1fr))] gap-2 items-start">
                  {filtradas
                    .filter((d) => d.data_limite && new Date(d.data_limite).getMonth() === calMonth.getMonth() && new Date(d.data_limite).getFullYear() === calMonth.getFullYear())
                    .sort((a, b) => +new Date(a.data_limite!) - +new Date(b.data_limite!))
                    .map((d) => (
                      <DemandCard key={d.id} demanda={d} onClick={() => setSelecionada(d)} />
                    ))}
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="relatorios" className="mt-2">
          <RelatoriosDemandas demandas={demandas} />
        </TabsContent>
      </Tabs>

      {/* Modal seletor de cliente — abre antes do formulário detalhado */}
      <Dialog open={novaOpen} onOpenChange={(v) => !criandoRascunho && setNovaOpen(v)}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Nova tarefa</DialogTitle>
            <DialogDescription>
              Selecione o cliente para abrir a tarefa. Você poderá ajustar
              categoria, responsáveis, anexos e tudo mais dentro do card.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-3">
            <div>
              <Label>Cliente *</Label>
              <Select value={novaClienteId} onValueChange={setNovaClienteId}>
                <SelectTrigger>
                  <SelectValue placeholder="Selecione o cliente" />
                </SelectTrigger>
                <SelectContent>
                  {clientesOrdenados.map((c) => (
                    <SelectItem key={c.id} value={c.id}>
                      {c.nome_cliente}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label>Categoria</Label>
              <Select value={novaCategoria} onValueChange={setNovaCategoria}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {CATEGORIAS.map((c) => (
                    <SelectItem key={c} value={c}>
                      {CATEGORIA_LABEL[c]}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <p className="text-[11px] text-muted-foreground mt-1">
                Você pode trocar depois dentro do card.
              </p>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setNovaOpen(false)} disabled={criandoRascunho}>
              Cancelar
            </Button>
            <Button
              disabled={!novaClienteId || criandoRascunho}
              onClick={async () => {
                if (!novaClienteId) {
                  toast.error("Selecione um cliente");
                  return;
                }
                setCriandoRascunho(true);
                const novo = await useDemandasStore.getState().createRascunho({
                  cliente_id: novaClienteId,
                  categoria: novaCategoria as any,
                });
                setCriandoRascunho(false);
                if (novo) {
                  setNovaOpen(false);
                  setSelecionada(novo);
                  setRascunhoId(novo.id);
                }
              }}
            >
              {criandoRascunho ? "Abrindo..." : "Continuar"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <DemandaDetalheDialog
        demanda={selecionada}
        isRascunho={!!selecionada && selecionada.id === rascunhoId}
        onOpenChange={(v) => {
          if (!v) {
            setSelecionada(null);
            setRascunhoId(null);
          }
        }}
      />
    </div>
  );
}
