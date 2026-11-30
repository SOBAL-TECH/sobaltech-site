"use client";

import * as React from "react";
import { CheckCircle2, Edit3, KeyRound, List, Loader2, Map, MapPin, MoreHorizontal, RefreshCw, Search, ShieldAlert, ShieldOff, Store } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { ShopsMap, type ShopMapItem } from "@/components/admin/shops-map";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

type Shop = ShopMapItem & {
  licenseNumber: string;
  installationId: string;
  activationCode?: string | null;
  startsAt: string;
  expiresAt: string;
  features: string[];
  createdAt: string;
  licenseFile: {
    payload: Record<string, unknown>;
    signature: string;
  };
};

const plans = ["ALL", "REGULAR", "PREMIUM", "ENTERPRISE", "CUSTOM"];
const statuses = ["ALL", "ACTIVE", "SUSPENDED", "REVOKED"];

function badgeClass(value: string) {
  if (value === "ACTIVE" || value === "PREMIUM") return "border-emerald-500/20 bg-emerald-500/10 text-emerald-600";
  if (value === "SUSPENDED" || value === "REGULAR") return "border-amber-500/20 bg-amber-500/10 text-amber-600";
  return "border-muted-foreground/20 bg-muted text-muted-foreground";
}

function formatDate(value: string) {
  return new Intl.DateTimeFormat("en-GH", { dateStyle: "medium" }).format(new Date(value));
}

async function copyActivationCode(value: string) {
  if (navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(value);
      return true;
    } catch {
      // Fall back for browsers or contexts that deny the async clipboard API.
    }
  }

  const textArea = document.createElement("textarea");
  textArea.value = value;
  textArea.setAttribute("readonly", "");
  textArea.style.position = "fixed";
  textArea.style.opacity = "0";
  document.body.appendChild(textArea);
  textArea.select();
  try {
    return document.execCommand("copy");
  } catch {
    return false;
  } finally {
    document.body.removeChild(textArea);
  }
}

export function ShopsManager() {
  const [shops, setShops] = React.useState<Shop[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState("");
  const [query, setQuery] = React.useState("");
  const [plan, setPlan] = React.useState("ALL");
  const [status, setStatus] = React.useState("ALL");
  const [view, setView] = React.useState<"list" | "map">("list");
  const [editing, setEditing] = React.useState<Shop | null>(null);
  const [editForm, setEditForm] = React.useState({ shopName: "", plan: "REGULAR", expiresAt: "" });
  const [saving, setSaving] = React.useState(false);
  const [notice, setNotice] = React.useState("");

  const loadShops = React.useCallback(async () => {
    setLoading(true);
    try {
      const response = await fetch("/api/licensing/licenses", { cache: "no-store" });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error ?? "Could not load shops.");
      setShops(result.data);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Could not load shops.");
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    void loadShops();
  }, [loadShops]);

  function beginEdit(shop: Shop) {
    setEditing(shop);
    setEditForm({
      shopName: shop.shopName,
      plan: shop.plan,
      expiresAt: shop.expiresAt.slice(0, 10),
    });
  }

  async function updateShop(shop: Shop, update: Record<string, unknown>) {
    setSaving(true);
    setError("");
    setNotice("");
    try {
      const response = await fetch(`/api/licensing/licenses/${shop.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(update),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error ?? "Could not update shop.");
      setEditing(null);
      if (result.data?.activationCode) {
        const packageValue = result.data.licenseFile?.activationCode
          ? JSON.stringify(result.data.licenseFile, null, 2)
          : result.data.activationCode;
        const copied = await copyActivationCode(packageValue);
        setNotice(copied
          ? "Complete activation package copied. Use it on the new machine."
          : "Clipboard access was blocked; copy the activation package manually.");
      }
      await loadShops();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Could not update shop.");
    } finally {
      setSaving(false);
    }
  }

  const filtered = shops.filter((shop) => {
    const normalizedQuery = query.trim().toLowerCase();
    const matchesQuery =
      !normalizedQuery ||
      [shop.shopName, shop.licenseNumber, shop.installationId, shop.locationAddress ?? ""]
        .join(" ")
        .toLowerCase()
        .includes(normalizedQuery);
    return matchesQuery && (plan === "ALL" || shop.plan === plan) && (status === "ALL" || shop.status === status);
  });

  return (
    <div className="space-y-8">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <div className="flex items-center gap-2">
            <Store className="h-5 w-5 text-brand-500" />
            <h1 className="text-2xl font-bold tracking-tight">Shops</h1>
          </div>
          <p className="mt-1 text-sm text-muted-foreground">
            Browse licensed shops, inspect their locations, and find them on the map.
          </p>
        </div>
        <div className="flex rounded-lg border p-1">
          <Button type="button" size="sm" variant={view === "list" ? "secondary" : "ghost"} onClick={() => setView("list")}>
            <List className="mr-2 h-4 w-4" /> List
          </Button>
          <Button type="button" size="sm" variant={view === "map" ? "secondary" : "ghost"} onClick={() => setView("map")}>
            <Map className="mr-2 h-4 w-4" /> Map
          </Button>
        </div>
      </div>

      <Card>
        <CardContent className="flex flex-col gap-3 p-4 lg:flex-row">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input className="pl-9" placeholder="Search shops, licenses, or addresses" value={query} onChange={(event) => setQuery(event.target.value)} />
          </div>
          <select className="h-10 rounded-md border border-input bg-background px-3 text-sm" value={plan} onChange={(event) => setPlan(event.target.value)}>
            {plans.map((item) => <option key={item} value={item}>{item === "ALL" ? "All plans" : item}</option>)}
          </select>
          <select className="h-10 rounded-md border border-input bg-background px-3 text-sm" value={status} onChange={(event) => setStatus(event.target.value)}>
            {statuses.map((item) => <option key={item} value={item}>{item === "ALL" ? "All statuses" : item}</option>)}
          </select>
        </CardContent>
      </Card>

      {error && <div className="rounded-lg border border-destructive/30 bg-destructive/5 px-4 py-3 text-sm text-destructive">{error}</div>}
      {notice && <div className="rounded-lg border border-emerald-500/30 bg-emerald-500/5 px-4 py-3 text-sm text-emerald-700">{notice}</div>}
      {loading ? (
        <div className="flex justify-center py-16"><Loader2 className="h-6 w-6 animate-spin text-muted-foreground" /></div>
      ) : view === "map" ? (
        <ShopsMap shops={filtered} />
      ) : (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">All shops</CardTitle>
            <CardDescription>{filtered.length} of {shops.length} shop(s)</CardDescription>
          </CardHeader>
          <CardContent>
            {filtered.length === 0 ? (
              <p className="py-12 text-center text-sm text-muted-foreground">No shops match the current filters.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[760px] text-left text-sm">
                  <thead className="border-b text-xs text-muted-foreground">
                    <tr>
                      <th className="pb-3 font-medium">Shop</th>
                      <th className="pb-3 font-medium">Plan</th>
                      <th className="pb-3 font-medium">Status</th>
                      <th className="pb-3 font-medium">Validity</th>
                      <th className="pb-3 font-medium">Location</th>
                      <th className="pb-3 text-right font-medium">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y">
                    {filtered.map((shop) => (
                      <tr key={shop.id}>
                        <td className="py-4">
                          <p className="font-medium">{shop.shopName}</p>
                          <p className="font-mono text-xs text-muted-foreground">{shop.licenseNumber}</p>
                        </td>
                        <td className="py-4"><Badge variant="outline" className={badgeClass(shop.plan)}>{shop.plan}</Badge></td>
                        <td className="py-4"><Badge variant="outline" className={badgeClass(shop.status)}>{shop.status}</Badge></td>
                        <td className="py-4 text-xs text-muted-foreground">{formatDate(shop.startsAt)} – {formatDate(shop.expiresAt)}</td>
                        <td className="py-4 text-xs text-muted-foreground">
                          {shop.locationAddress || (typeof shop.latitude === "number" && typeof shop.longitude === "number"
                            ? `${shop.latitude.toFixed(5)}, ${shop.longitude.toFixed(5)}`
                            : "Not selected")}
                          {typeof shop.latitude === "number" && typeof shop.longitude === "number" && (
                            <span className="mt-1 flex items-center gap-1"><MapPin className="h-3 w-3" /> Mapped</span>
                          )}
                        </td>
                        <td className="py-4">
                          <div className="flex justify-end">
                            <DropdownMenu>
                              <DropdownMenuTrigger asChild>
                                <Button type="button" size="icon" variant="outline" aria-label={`Actions for ${shop.shopName}`} disabled={saving}>
                                  <MoreHorizontal className="h-4 w-4" />
                                </Button>
                              </DropdownMenuTrigger>
                              <DropdownMenuContent align="end">
                                <DropdownMenuItem onSelect={() => beginEdit(shop)}>
                                  <Edit3 /> Edit shop
                                </DropdownMenuItem>
                                <DropdownMenuItem onSelect={() => {
                                  if (!shop.activationCode) {
                                    void updateShop(shop, { reissue: true });
                                    return;
                                  }
                                  void copyActivationCode(JSON.stringify(shop.licenseFile, null, 2)).then((copied) => {
                                    setNotice(copied ? "License package copied." : "Clipboard access was blocked; select the license package manually.");
                                  });
                                }}>
                                  <KeyRound /> Copy license file
                                </DropdownMenuItem>
                                {shop.status === "ACTIVE" ? (
                                  <DropdownMenuItem onSelect={() => void updateShop(shop, { status: "SUSPENDED" })}>
                                    <ShieldAlert /> Suspend shop
                                  </DropdownMenuItem>
                                ) : shop.status === "SUSPENDED" ? (
                                  <DropdownMenuItem onSelect={() => void updateShop(shop, { status: "ACTIVE" })}>
                                    <CheckCircle2 /> Reactivate shop
                                  </DropdownMenuItem>
                                ) : shop.status === "REVOKED" ? (
                                  <DropdownMenuItem onSelect={() => {
                                    if (window.confirm(`Restore ${shop.shopName}? A new activation code will be generated.`)) {
                                      void updateShop(shop, { restore: true });
                                    }
                                  }}>
                                    <CheckCircle2 /> Restore license
                                  </DropdownMenuItem>
                                ) : null}
                                {shop.status !== "REVOKED" && (
                                  <>
                                    <DropdownMenuItem onSelect={() => {
                                      if (window.confirm(`Generate a new activation code for ${shop.shopName}?`)) {
                                        void updateShop(shop, { reissue: true });
                                      }
                                    }}>
                                      <KeyRound /> Generate activation package
                                    </DropdownMenuItem>
                                    <DropdownMenuItem onSelect={() => {
                                      const expiry = new Date(shop.expiresAt);
                                      expiry.setFullYear(expiry.getFullYear() + 1);
                                      void updateShop(shop, { expiresAt: expiry.toISOString().slice(0, 10) });
                                    }}>
                                      <RefreshCw /> Renew one year
                                    </DropdownMenuItem>
                                    <DropdownMenuSeparator />
                                    <DropdownMenuItem className="text-destructive focus:text-destructive" onSelect={() => {
                                      if (window.confirm(`Revoke ${shop.shopName}?`)) void updateShop(shop, { status: "REVOKED" });
                                    }}>
                                      <ShieldOff /> Revoke shop
                                    </DropdownMenuItem>
                                  </>
                                )}
                              </DropdownMenuContent>
                            </DropdownMenu>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </CardContent>
        </Card>
      )}
      <Dialog open={editing !== null} onOpenChange={(open) => !open && setEditing(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Edit shop</DialogTitle>
            <DialogDescription>Update the shop record and license plan.</DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <Input value={editForm.shopName} onChange={(event) => setEditForm({ ...editForm, shopName: event.target.value })} placeholder="Shop name" />
            <select className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm" value={editForm.plan} onChange={(event) => setEditForm({ ...editForm, plan: event.target.value })}>
              {plans.filter((item) => item !== "ALL").map((item) => <option key={item} value={item}>{item}</option>)}
            </select>
            <Input type="date" value={editForm.expiresAt} onChange={(event) => setEditForm({ ...editForm, expiresAt: event.target.value })} />
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setEditing(null)}>Cancel</Button>
            <Button type="button" disabled={saving || !editing} onClick={() => editing && void updateShop(editing, editForm)}>
              {saving ? "Saving..." : "Save changes"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
