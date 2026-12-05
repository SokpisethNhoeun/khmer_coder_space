"use client";

import { Fragment, useMemo, useState } from "react";
import { Save, Search, Undo2 } from "lucide-react";
import { sileo } from "sileo";
import type { ResellerPriceRow } from "@shop/core/client";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { money } from "@/lib/client/format";
import { fetcher } from "@/lib/client/fetcher";
import { cn } from "@/lib/utils";
import { draftProfit, priceError } from "./price-validation";

export type PricesTableProps = { initialRows: ResellerPriceRow[]; readOnly: boolean };

type Group = { gameSlug: string; gameName: string; rows: ResellerPriceRow[] };

function groupByGame(rows: ResellerPriceRow[]): Group[] {
  const map = new Map<string, Group>();
  for (const r of rows) {
    const g = map.get(r.gameSlug) ?? { gameSlug: r.gameSlug, gameName: r.gameName, rows: [] };
    g.rows.push(r);
    map.set(r.gameSlug, g);
  }
  return [...map.values()];
}

/** Editable reseller prices (§4.1, §4.6): live profit in integer cents, per-row range errors, bulk save of changed rows. */
export function PricesTable({ initialRows, readOnly }: PricesTableProps) {
  const [rows, setRows] = useState<ResellerPriceRow[]>(initialRows);
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const [query, setQuery] = useState("");
  const [saving, setSaving] = useState(false);

  const draftOf = (r: ResellerPriceRow): string => drafts[r.productId] ?? r.price;

  const changed = useMemo(
    () => rows.filter((r) => drafts[r.productId] !== undefined && drafts[r.productId].trim() !== r.price),
    [rows, drafts],
  );
  const invalidCount = useMemo(
    () => changed.filter((r) => priceError(r, drafts[r.productId] ?? r.price) !== null).length,
    [changed, drafts],
  );

  const groups = useMemo(() => {
    const q = query.trim().toLowerCase();
    const visible = q
      ? rows.filter((r) => r.gameName.toLowerCase().includes(q) || r.productName.toLowerCase().includes(q))
      : rows;
    return groupByGame(visible);
  }, [rows, query]);

  function setDraft(productId: string, value: string) {
    setDrafts((d) => ({ ...d, [productId]: value }));
  }

  async function save() {
    if (changed.length === 0 || invalidCount > 0) return;
    setSaving(true);
    try {
      const body = { rows: changed.map((r) => ({ productId: r.productId, price: (drafts[r.productId] ?? r.price).trim() })) };
      const next = await fetcher<ResellerPriceRow[]>("/api/reseller/prices", { method: "PUT", body });
      setRows(next);
      setDrafts({});
      sileo.success({ title: `Saved ${body.rows.length} price${body.rows.length === 1 ? "" : "s"}` });
    } catch {
      // fetcher already showed the error toast (e.g. PRICE_OUT_OF_RANGE); nothing was saved
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative w-full sm:max-w-xs">
          <Search className="text-muted-foreground pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2" />
          <Input
            className="pl-8"
            placeholder="Search game or package"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            aria-label="Search prices"
          />
        </div>
        <div className="flex items-center gap-2">
          {changed.length > 0 ? (
            <span className="text-muted-foreground text-sm">
              {changed.length} changed{invalidCount > 0 ? `, ${invalidCount} invalid` : ""}
            </span>
          ) : null}
          <Button
            type="button"
            variant="outline"
            onClick={() => setDrafts({})}
            disabled={readOnly || saving || changed.length === 0}
          >
            <Undo2 className="size-4" />
            Discard
          </Button>
          <Button type="button" onClick={save} disabled={readOnly || saving || changed.length === 0 || invalidCount > 0}>
            <Save className="size-4" />
            Save changes
          </Button>
        </div>
      </div>

      <Card className="py-0 shadow-none">
        <CardContent className="px-0">
          {groups.length === 0 ? (
            <p className="text-muted-foreground p-6 text-center text-sm">
              {rows.length === 0 ? "No products yet." : "No packages match your search."}
            </p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="pl-4">Package</TableHead>
                  <TableHead className="text-right">Base</TableHead>
                  <TableHead className="w-44">Your price</TableHead>
                  <TableHead className="text-right">Profit</TableHead>
                  <TableHead className="pr-4 text-right">Allowed range</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {groups.map((g) => (
                  <Fragment key={g.gameSlug}>
                    <TableRow className="bg-muted/50 hover:bg-muted/50">
                      <TableCell colSpan={5} className="pl-4 font-semibold">
                        {g.gameName}
                      </TableCell>
                    </TableRow>
                    {g.rows.map((r) => {
                      const draft = draftOf(r);
                      const isChanged = drafts[r.productId] !== undefined && draft.trim() !== r.price;
                      const error = isChanged ? priceError(r, draft) : null;
                      const profit = draftProfit(r, draft);
                      return (
                        <TableRow key={r.productId}>
                          <TableCell className="pl-4">{r.productName}</TableCell>
                          <TableCell className="text-right tabular-nums">{money(r.basePrice)}</TableCell>
                          <TableCell className="align-top">
                            <Input
                              inputMode="decimal"
                              aria-label={`Your price for ${r.productName}`}
                              aria-invalid={!!error}
                              className={cn("h-8 tabular-nums", isChanged && !error && "border-primary")}
                              value={draft}
                              disabled={readOnly || saving}
                              onChange={(e) => setDraft(r.productId, e.target.value)}
                            />
                            {error ? <p className="text-destructive mt-1 text-xs">{error}</p> : null}
                          </TableCell>
                          <TableCell className="text-right tabular-nums">{profit === null ? "-" : money(profit)}</TableCell>
                          <TableCell className="text-muted-foreground pr-4 text-right whitespace-nowrap tabular-nums">
                            {money(r.minPrice)} – {money(r.maxPrice)}
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </Fragment>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
