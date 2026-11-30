"use client";

import * as React from "react";
import {
  CheckCircle2,
  Copy,
  Download,
  KeyRound,
  Loader2,
  MapPin,
  MoreHorizontal,
  Plus,
  RefreshCw,
  ShieldAlert,
  ShieldOff,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ShopLocationPicker } from "@/components/admin/shop-location-picker";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

type LicenseStatus = "ACTIVE" | "SUSPENDED" | "REVOKED";
type LicensePlan = "REGULAR" | "PREMIUM" | "ENTERPRISE" | "CUSTOM";

type License = {
  id: string;
  licenseNumber: string;
  shopName: string;
  plan: LicensePlan;
  planPrice: number;
  currency: string;
  installationId: string | null;
  activationCode?: string | null;
  startsAt: string;
  expiresAt: string;
  locationAddress?: string | null;
  latitude?: number | null;
  longitude?: number | null;
  features: string[];
  status: LicenseStatus;
  createdAt: string;
  licenseFile: {
    payload: Record<string, unknown>;
    signature: string;
    activationCode?: string;
  };
};

type CreatedLicense = {
  licenseNumber: string;
  activationCode?: string;
  licenseFile: {
    payload: Record<string, unknown>;
    signature: string;
    activationCode?: string;
  };
};

const FEATURES = ["sales", "inventory", "receipts", "reports", "purchases", "pharmacy"];

function formatDate(value: string) {
  return new Intl.DateTimeFormat("en-GH", {
    dateStyle: "medium",
  }).format(new Date(value));
}

function statusClass(status: LicenseStatus) {
  if (status === "ACTIVE") return "border-emerald-500/20 bg-emerald-500/10 text-emerald-600";
  if (status === "SUSPENDED") return "border-amber-500/20 bg-amber-500/10 text-amber-600";
  return "border-destructive/20 bg-destructive/10 text-destructive";
}

export function LicensingManager() {
  const [licenses, setLicenses] = React.useState<License[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [saving, setSaving] = React.useState(false);
  const [error, setError] = React.useState("");
  const [notice, setNotice] = React.useState("");
  const [created, setCreated] = React.useState<CreatedLicense | null>(null);
  const [pricing, setPricing] = React.useState<Record<LicensePlan, { price: number; currency: string }>>({
    REGULAR: { price: 0, currency: "GHS" },
    PREMIUM: { price: 0, currency: "GHS" },
    ENTERPRISE: { price: 0, currency: "GHS" },
    CUSTOM: { price: 0, currency: "GHS" },
  });
  const [pricingSaving, setPricingSaving] = React.useState("");
  const [form, setForm] = React.useState({
    shopName: "",
    plan: "REGULAR" as LicensePlan,
    startsAt: new Date().toISOString().slice(0, 10),
    expiresAt: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000)
      .toISOString()
      .slice(0, 10),
    locationAddress: "",
    latitude: null as number | null,
    longitude: null as number | null,
    features: ["sales", "inventory", "receipts", "reports"],
  });

  const loadLicenses = React.useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const response = await fetch("/api/licensing/licenses", { cache: "no-store" });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error ?? "Could not load licenses.");
      setLicenses(result.data);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Could not load licenses.");
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    void loadLicenses();
  }, [loadLicenses]);

  React.useEffect(() => {
    fetch("/api/licensing/plans", { cache: "no-store" })
      .then((response) => response.json())
      .then((result) => {
        if (result.data) {
          setPricing(
            Object.fromEntries(
              result.data.map((item: { plan: LicensePlan; price: number; currency: string }) => [
                item.plan,
                { price: item.price, currency: item.currency },
              ])
            ) as Record<LicensePlan, { price: number; currency: string }>
          );
        }
      })
      .catch(() => undefined);
  }, []);

  async function savePricing(plan: LicensePlan) {
    setPricingSaving(plan);
    try {
      await fetch("/api/licensing/plans", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ plan, ...pricing[plan] }),
      });
    } finally {
      setPricingSaving("");
    }
  }

  function toggleFeature(feature: string) {
    setForm((current) => ({
      ...current,
      features: current.features.includes(feature)
        ? current.features.filter((item) => item !== feature)
        : [...current.features, feature],
    }));
  }

  function selectPlan(plan: LicensePlan) {
    const featuresByPlan: Record<LicensePlan, string[]> = {
      REGULAR: ["sales", "inventory", "receipts", "reports"],
      PREMIUM: ["sales", "inventory", "receipts", "reports", "purchases", "pharmacy"],
      ENTERPRISE: FEATURES,
      CUSTOM: form.features,
    };
    setForm((current) => ({ ...current, plan, features: featuresByPlan[plan] }));
  }

  async function createLicense(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setError("");
    setNotice("");
    try {
      const response = await fetch("/api/licensing/licenses", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error ?? "Could not create license.");
      setCreated(result.data);
      setNotice("License created. Copy the activation code and give it to the shop owner.");
      setForm((current) => ({
        ...current,
        shopName: "",
        locationAddress: "",
        latitude: null,
        longitude: null,
      }));
      await loadLicenses();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Could not create license.");
    } finally {
      setSaving(false);
    }
  }

  async function updateLicense(
    license: License,
    update: { status?: LicenseStatus; expiresAt?: string; reissue?: boolean; restore?: boolean }
  ) {
    setSaving(true);
    setError("");
    setNotice("");
    try {
      const response = await fetch(`/api/licensing/licenses/${license.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(update),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error ?? "Could not update license.");
      if (result.data?.licenseFile) {
        setCreated({
          licenseNumber: result.data.licenseNumber,
          activationCode: result.data.activationCode,
          licenseFile: result.data.licenseFile,
        });
      }
      if (result.data?.activationCode) {
        await copy(
          result.data.licenseFile?.activationCode
            ? JSON.stringify(result.data.licenseFile, null, 2)
            : result.data.activationCode,
          "Complete activation package copied."
        );
      } else {
        setNotice(`${license.licenseNumber} updated.`);
      }
      await loadLicenses();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Could not update license.");
    } finally {
      setSaving(false);
    }
  }

  function downloadLicense() {
    if (!created) return;
    const blob = new Blob([JSON.stringify(created.licenseFile, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = `${created.licenseNumber}.json`;
    anchor.click();
    URL.revokeObjectURL(url);
  }

  async function copy(value: string, message: string) {
      try {
        await navigator.clipboard.writeText(value);
        setNotice(message);
        return;
      } catch {
        const textArea = document.createElement("textarea");
        textArea.value = value;
        textArea.setAttribute("readonly", "");
        textArea.style.position = "fixed";
        textArea.style.opacity = "0";
        document.body.appendChild(textArea);
        textArea.select();
        try {
          if (document.execCommand("copy")) {
            setNotice(message);
          } else {
            setNotice("Clipboard access was blocked. Select the license text and copy it manually.");
          }
        } finally {
          document.body.removeChild(textArea);
        }
      }
  }

  return (
    <div className="space-y-8">
      <div>
        <div className="flex items-center gap-2">
          <KeyRound className="h-5 w-5 text-brand-500" />
          <h1 className="text-2xl font-bold tracking-tight">Licensing</h1>
        </div>
        <p className="mt-1 text-sm text-muted-foreground">
          Create and manage activations for Shopee customer installations.
        </p>
      </div>

      {error && (
        <div className="rounded-lg border border-destructive/30 bg-destructive/5 px-4 py-3 text-sm text-destructive">
          {error}
        </div>
      )}
      {notice && (
        <div className="rounded-lg border border-emerald-500/30 bg-emerald-500/5 px-4 py-3 text-sm text-emerald-700">
          {notice}
        </div>
      )}

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_minmax(0,1.3fr)]">
        <Card className="xl:col-span-2">
          <CardHeader>
            <CardTitle className="text-base">Plan pricing</CardTitle>
            <CardDescription>Set the price used when new licenses are created. Existing licenses keep their original price.</CardDescription>
          </CardHeader>
          <CardContent className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {(["REGULAR", "PREMIUM", "ENTERPRISE", "CUSTOM"] as LicensePlan[]).map((plan) => (
              <div key={plan} className="space-y-2 rounded-lg border p-3">
                <p className="text-sm font-medium">{plan}</p>
                <div className="flex gap-2">
                  <Input
                    type="number"
                    min="0"
                    step="0.01"
                    value={pricing[plan].price}
                    onChange={(event) =>
                      setPricing((current) => ({
                        ...current,
                        [plan]: { ...current[plan], price: Number(event.target.value) },
                      }))
                    }
                  />
                  <Input
                    className="w-20"
                    maxLength={3}
                    value={pricing[plan].currency}
                    onChange={(event) =>
                      setPricing((current) => ({
                        ...current,
                        [plan]: { ...current[plan], currency: event.target.value.toUpperCase() },
                      }))
                    }
                  />
                </div>
                <Button type="button" size="sm" variant="outline" onClick={() => void savePricing(plan)} disabled={pricingSaving === plan}>
                  {pricingSaving === plan ? "Saving..." : "Save price"}
                </Button>
              </div>
            ))}
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <Plus className="h-4 w-4" />
              Create shop license
            </CardTitle>
            <CardDescription>
              Create the shop license. Shopee binds the machine automatically during first online activation.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form className="space-y-4" onSubmit={createLicense}>
              <div className="space-y-2">
                <Label htmlFor="shopName">Shop name</Label>
                <Input
                  id="shopName"
                  required
                  value={form.shopName}
                  onChange={(event) => setForm({ ...form, shopName: event.target.value })}
                  placeholder="Accra Family Pharmacy"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="plan">Plan</Label>
                <select
                  id="plan"
                  className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                  value={form.plan}
                  onChange={(event) => selectPlan(event.target.value as LicensePlan)}
                >
                  <option value="REGULAR">Regular</option>
                  <option value="PREMIUM">Premium</option>
                  <option value="ENTERPRISE">Enterprise</option>
                  <option value="CUSTOM">Custom</option>
                </select>
                <p className="text-xs text-muted-foreground">
                  The plan controls the default features included in the Shopee license.
                </p>
                <p className="text-sm font-medium text-brand-600">
                  {pricing[form.plan].currency} {pricing[form.plan].price.toFixed(2)}
                </p>
              </div>
              <ShopLocationPicker
                address={form.locationAddress}
                latitude={form.latitude}
                longitude={form.longitude}
                onChange={(location) =>
                  setForm((current) => ({
                    ...current,
                    locationAddress: location.address,
                    latitude: location.latitude,
                    longitude: location.longitude,
                  }))
                }
              />
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-2">
                  <Label htmlFor="startsAt">Starts</Label>
                  <Input
                    id="startsAt"
                    type="date"
                    required
                    value={form.startsAt}
                    onChange={(event) => setForm({ ...form, startsAt: event.target.value })}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="expiresAt">Expires</Label>
                  <Input
                    id="expiresAt"
                    type="date"
                    required
                    value={form.expiresAt}
                    onChange={(event) => setForm({ ...form, expiresAt: event.target.value })}
                  />
                </div>
              </div>
              <div className="space-y-2">
                <Label>Enabled features</Label>
                <div className="flex flex-wrap gap-2">
                  {FEATURES.map((feature) => {
                    const selected = form.features.includes(feature);
                    return (
                      <button
                        key={feature}
                        type="button"
                        onClick={() => toggleFeature(feature)}
                        className={`rounded-full border px-3 py-1 text-xs transition ${
                          selected
                            ? "border-brand-500 bg-brand-500/10 text-brand-600"
                            : "border-border text-muted-foreground hover:bg-muted"
                        }`}
                      >
                        {feature}
                      </button>
                    );
                  })}
                </div>
              </div>
              <Button
                className="w-full gap-2"
                disabled={saving || form.latitude === null || form.longitude === null}
              >
                {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <KeyRound className="h-4 w-4" />}
                Generate license
              </Button>
            </form>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex-row items-start justify-between space-y-0">
            <div>
              <CardTitle className="text-base">Latest activation package</CardTitle>
              <CardDescription>
                Send the activation code to the shop owner. No installation ID is required.
              </CardDescription>
            </div>
            {created && (
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button type="button" size="icon" variant="outline" aria-label="License actions">
                    <MoreHorizontal className="h-4 w-4" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  {created.activationCode && (
                    <DropdownMenuItem onSelect={() => void copy(created.activationCode!, "Activation code copied.")}>
                      <Copy /> Copy activation
                    </DropdownMenuItem>
                  )}
                  <DropdownMenuItem onSelect={() => void copy(JSON.stringify(created.licenseFile, null, 2), "License file copied.")}>
                    <Copy /> Copy license file
                  </DropdownMenuItem>
                  <DropdownMenuItem onSelect={downloadLicense}>
                    <Download /> Download license
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            )}
          </CardHeader>
          <CardContent>
            {created ? (
              <div className="space-y-4">
                <div className="rounded-lg border bg-muted/40 p-4">
                  <p className="text-xs text-muted-foreground">License number</p>
                  <p className="mt-1 font-mono text-sm">{created.licenseNumber}</p>
                </div>
                {created.activationCode && (
                  <div className="space-y-2">
                    <Label>Activation code</Label>
                    <Input readOnly value={created.activationCode} className="font-mono" />
                  </div>
                )}
              </div>
            ) : (
              <div className="flex min-h-48 flex-col items-center justify-center rounded-lg border border-dashed text-center">
                <KeyRound className="mb-3 h-8 w-8 text-muted-foreground/50" />
                <p className="text-sm font-medium">No license generated yet</p>
                <p className="mt-1 max-w-xs text-xs text-muted-foreground">
                  Generate a license, then copy its activation code into Shopee.
                </p>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader className="flex-row items-center justify-between space-y-0">
          <div>
            <CardTitle className="text-base">Customer installations</CardTitle>
            <CardDescription>{licenses.length} license(s) registered</CardDescription>
          </div>
          <Button type="button" variant="outline" size="sm" onClick={() => void loadLicenses()} disabled={loading}>
            <RefreshCw className={`mr-2 h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
            Refresh
          </Button>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="flex justify-center py-10">
              <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
            </div>
          ) : licenses.length === 0 ? (
            <p className="py-10 text-center text-sm text-muted-foreground">No licenses created yet.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[760px] text-left text-sm">
                <thead className="border-b text-xs text-muted-foreground">
                  <tr>
                    <th className="pb-3 font-medium">Shop</th>
                    <th className="pb-3 font-medium">Plan</th>
                    <th className="pb-3 font-medium">License</th>
                    <th className="pb-3 font-medium">Validity</th>
                    <th className="pb-3 font-medium">Status</th>
                    <th className="pb-3 text-right font-medium">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {licenses.map((license) => (
                    <tr key={license.id}>
                      <td className="py-4">
                        <p className="font-medium">{license.shopName}</p>
                        <p className="text-xs text-muted-foreground">
                          {license.installationId ? "Activated" : "Awaiting first activation"}
                        </p>
                        {typeof license.latitude === "number" &&
                          typeof license.longitude === "number" && (
                          <p className="mt-1 flex items-center gap-1 text-xs text-muted-foreground">
                            <MapPin className="h-3 w-3" />
                            {license.latitude.toFixed(4)}, {license.longitude.toFixed(4)}
                          </p>
                        )}
                      </td>
                      <td className="py-4 text-xs font-medium">
                        {license.plan} · {license.currency} {license.planPrice.toFixed(2)}
                      </td>
                      <td className="py-4 font-mono text-xs">{license.licenseNumber}</td>
                      <td className="py-4 text-xs text-muted-foreground">
                        {formatDate(license.startsAt)} – {formatDate(license.expiresAt)}
                      </td>
                      <td className="py-4">
                        <Badge variant="outline" className={statusClass(license.status)}>
                          {license.status}
                        </Badge>
                      </td>
                      <td className="py-4">
                        <div className="flex justify-end">
                          <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                              <Button type="button" size="icon" variant="outline" aria-label={`Actions for ${license.shopName}`} disabled={saving}>
                                <MoreHorizontal className="h-4 w-4" />
                              </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end">
                              <DropdownMenuItem onSelect={() => {
                                if (!license.activationCode) {
                                  void updateLicense(license, { reissue: true });
                                  return;
                                }
                                void copy(JSON.stringify({
                                  ...license.licenseFile,
                                  activationCode: license.activationCode,
                                }, null, 2), "License package copied.");
                              }}>
                                <Copy /> Copy license file
                              </DropdownMenuItem>
                              {license.status === "ACTIVE" ? (
                                <DropdownMenuItem onSelect={() => void updateLicense(license, { status: "SUSPENDED" })}>
                                  <ShieldAlert /> Suspend
                                </DropdownMenuItem>
                              ) : license.status === "SUSPENDED" ? (
                                <DropdownMenuItem onSelect={() => void updateLicense(license, { status: "ACTIVE" })}>
                                  <CheckCircle2 /> Activate
                                </DropdownMenuItem>
                              ) : (
                                <DropdownMenuItem onSelect={() => void updateLicense(license, { restore: true })}>
                                  <CheckCircle2 /> Restore and reissue
                                </DropdownMenuItem>
                              )}
                              {license.status !== "REVOKED" && (
                                <>
                                  <DropdownMenuItem onSelect={() => void updateLicense(license, { reissue: true })}>
                                    <KeyRound /> Generate activation package
                                  </DropdownMenuItem>
                                  <DropdownMenuItem onSelect={() => {
                                    const nextExpiry = new Date(license.expiresAt);
                                    nextExpiry.setFullYear(nextExpiry.getFullYear() + 1);
                                    void updateLicense(license, { expiresAt: nextExpiry.toISOString().slice(0, 10) });
                                  }}>
                                    <RefreshCw /> Renew
                                  </DropdownMenuItem>
                                  <DropdownMenuItem className="text-destructive focus:text-destructive" onSelect={() => void updateLicense(license, { status: "REVOKED" })}>
                                    <ShieldOff /> Revoke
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
    </div>
  );
}
