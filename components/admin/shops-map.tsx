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
          });
          marker.addListener("click", () => {
            const content = document.createElement("div");
            content.style.minWidth = "180px";
            const title = document.createElement("strong");
            title.textContent = shop.shopName;
            const details = document.createElement("div");
            details.textContent = `${shop.plan} · ${shop.status}`;
            const address = document.createElement("small");
            address.textContent =
              shop.locationAddress ?? `${shop.latitude}, ${shop.longitude}`;
            content.append(title, document.createElement("br"), details, document.createElement("br"), address);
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
