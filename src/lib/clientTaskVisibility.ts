/** Shared visibility rule for central lists; never deletes archived client data. */
export interface ClientVisibility {
  id: string;
  oculto?: boolean;
}

export function visibleClientIds(clientes: readonly ClientVisibility[]): Set<string> {
  return new Set(clientes.filter((c) => !c.oculto).map((c) => c.id));
}

export function filterClientRecords<T extends { cliente_id: string }>(
  records: readonly T[], ids: ReadonlySet<string>,
): T[] {
  return records.filter((record) => ids.has(record.cliente_id));
}
