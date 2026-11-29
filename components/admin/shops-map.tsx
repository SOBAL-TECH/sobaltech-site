"use client";

import * as React from "react";
import { importLibrary, setOptions } from "@googlemaps/js-api-loader";
import { MapPin } from "lucide-react";

export type ShopMapItem = {
  id: string;
  shopName: string;
  plan: string;
  status: string;
  latitude?: number | null;
  longitude?: number | null;
  locationAddress?: string | null;
};

function markerColor(status: string) {
  if (status === "ACTIVE") return "#16a34a";
  if (status === "SUSPENDED") return "#d97706";
  return "#64748b";
}

function shopMarkerIcon(status: string) {
  const color = markerColor(status);
  const svg = `
    <svg xmlns="http://www.w3.org/2000/svg" width="48" height="56" viewBox="0 0 48 56">
      <path d="M24 2C11.85 2 2 11.85 2 24c0 16.5 22 30 22 30s22-13.5 22-30C46 11.85 36.15 2 24 2Z" fill="${color}" stroke="#fff" stroke-width="3"/>
      <path d="M14 21.5 24 16l10 5.5v13H14v-13Zm4 2.4v7.2h4v-7.2h-4Zm8 0v7.2h4v-7.2h-4ZM13 35h22v3H13v-3Z" fill="#fff"/>
    </svg>`;
  return `data:image/svg+xml;charset=UTF-8,${encodeURIComponent(svg)}`;
}

export function ShopsMap({ shops }: { shops: ShopMapItem[] }) {
  const mapElement = React.useRef<HTMLDivElement>(null);
  const map = React.useRef<google.maps.Map | null>(null);
  const markers = React.useRef<google.maps.Marker[]>([]);
  const infoWindow = React.useRef<google.maps.InfoWindow | null>(null);
  const [error, setError] = React.useState("");

  React.useEffect(() => {
    let active = true;
    const apiKey = process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY;
    if (!apiKey) {
      setError("NEXT_PUBLIC_GOOGLE_MAPS_API_KEY is not configured.");
      return;
    }

    setOptions({ key: apiKey, v: "weekly" });
    importLibrary("maps")
      .then(() => {
        if (!active || !mapElement.current) return;
        const locatedShops = shops.filter(
          (shop): shop is ShopMapItem & { latitude: number; longitude: number } =>
            typeof shop.latitude === "number" && typeof shop.longitude === "number"
        );
        const center = locatedShops[0]
          ? { lat: locatedShops[0].latitude, lng: locatedShops[0].longitude }
          : { lat: 5.6037, lng: -0.187 };
        map.current = new google.maps.Map(mapElement.current, {
          center,
          zoom: locatedShops.length ? 11 : 6,
          mapTypeControl: false,
          streetViewControl: false,
          fullscreenControl: false,
        });
        infoWindow.current = new google.maps.InfoWindow();
        markers.current = locatedShops.map((shop) => {
          const marker = new google.maps.Marker({
            map: map.current,
            position: { lat: shop.latitude, lng: shop.longitude },
            title: shop.shopName,
            icon: {
              url: shopMarkerIcon(shop.status),
              scaledSize: new google.maps.Size(42, 49),
              anchor: new google.maps.Point(21, 49),
            },
          });
          marker.addListener("click", () => {
            const content = document.createElement("div");
            content.style.width = "260px";
            content.style.padding = "4px";
            content.style.fontFamily = "Arial, sans-serif";
            const title = document.createElement("strong");
            title.textContent = shop.shopName;
            title.style.display = "block";
            title.style.fontSize = "16px";
            title.style.marginBottom = "8px";
            const details = document.createElement("div");
            details.textContent = `${shop.plan} plan  •  ${shop.status}`;
            details.style.color = markerColor(shop.status);
            details.style.fontWeight = "600";
            details.style.fontSize = "12px";
            details.style.marginBottom = "8px";
            const address = document.createElement("small");
            address.textContent =
              shop.locationAddress ?? `${shop.latitude}, ${shop.longitude}`;
            address.style.display = "block";
            address.style.color = "#64748b";
            address.style.lineHeight = "1.4";
            address.style.marginBottom = "12px";
            const directions = document.createElement("a");
            directions.href = `https://www.google.com/maps/dir/?api=1&destination=${shop.latitude},${shop.longitude}`;
            directions.target = "_blank";
            directions.rel = "noopener noreferrer";
            directions.textContent = "Get directions";
            directions.style.display = "inline-block";
            directions.style.background = "#2563eb";
            directions.style.color = "#fff";
            directions.style.padding = "7px 10px";
            directions.style.borderRadius = "6px";
            directions.style.fontSize = "12px";
            directions.style.fontWeight = "600";
            directions.style.textDecoration = "none";
            content.append(title, details, address, directions);
            infoWindow.current?.setContent(content);
            infoWindow.current?.open({ map: map.current, anchor: marker });
          });
          return marker;
        });
      })
      .catch(() => setError("Google Maps could not be loaded."));

    return () => {
      active = false;
      markers.current.forEach((marker) => marker.setMap(null));
      markers.current = [];
    };
  }, [shops]);

  const locatedCount = shops.filter(
    (shop) => typeof shop.latitude === "number" && typeof shop.longitude === "number"
  ).length;

  return (
    <div className="relative overflow-hidden rounded-xl border bg-muted">
      <div ref={mapElement} className="h-[520px] w-full" />
      {error ? (
        <div className="absolute inset-0 flex items-center justify-center bg-background/90 p-6 text-center text-sm text-destructive">
          {error}
        </div>
      ) : locatedCount === 0 ? (
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-background/70 text-center">
          <MapPin className="h-8 w-8 text-muted-foreground" />
          <p className="text-sm font-medium">No shops have coordinates yet</p>
          <p className="text-xs text-muted-foreground">Select a location when creating a license.</p>
        </div>
      ) : null}
    </div>
  );
}
