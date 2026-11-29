"use client";

import * as React from "react";
import { importLibrary, setOptions } from "@googlemaps/js-api-loader";
import { LocateFixed, MapPin, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

type Props = {
  address: string;
  latitude: number | null;
  longitude: number | null;
  onChange: (value: { address: string; latitude: number; longitude: number }) => void;
};

export function ShopLocationPicker({ address, latitude, longitude, onChange }: Props) {
  const mapElement = React.useRef<HTMLDivElement>(null);
  const inputElement = React.useRef<HTMLInputElement>(null);
  const map = React.useRef<google.maps.Map | null>(null);
  const marker = React.useRef<google.maps.Marker | null>(null);
  const geocoder = React.useRef<google.maps.Geocoder | null>(null);
  const autocomplete = React.useRef<google.maps.places.Autocomplete | null>(null);
  const [query, setQuery] = React.useState(address);
  const [error, setError] = React.useState("");
  const queryRef = React.useRef(query);
  const defaultCenter = { lat: 5.6037, lng: -0.187 };

  const setLocation = React.useCallback(
    (position: google.maps.LatLngLiteral, formattedAddress?: string) => {
      if (!map.current || !marker.current) return;
      marker.current.setPosition(position);
      map.current.panTo(position);
      map.current.setZoom(16);
      const nextAddress = formattedAddress ?? queryRef.current;
      setQuery(nextAddress);
      onChange({ address: nextAddress, latitude: position.lat, longitude: position.lng });
    },
    [onChange]
  );

  queryRef.current = query;

  React.useEffect(() => {
    let active = true;
    const apiKey = process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY;
    if (!apiKey) {
      setError("NEXT_PUBLIC_GOOGLE_MAPS_API_KEY is not configured.");
      return;
    }

    setOptions({ key: apiKey, v: "weekly" });
    Promise.all([importLibrary("maps"), importLibrary("places")])
      .then(() => {
        if (!active || !mapElement.current) return;
        const center = latitude !== null && longitude !== null
          ? { lat: latitude, lng: longitude }
          : defaultCenter;
        map.current = new google.maps.Map(mapElement.current, {
          center,
          zoom: latitude !== null && longitude !== null ? 16 : 12,
          mapTypeControl: false,
          streetViewControl: false,
          fullscreenControl: false,
        });
        marker.current = new google.maps.Marker({ map: map.current, position: center, draggable: true });
        geocoder.current = new google.maps.Geocoder();
        if (inputElement.current) {
          autocomplete.current = new google.maps.places.Autocomplete(inputElement.current, {
            fields: ["formatted_address", "geometry", "name"],
          });
          autocomplete.current.addListener("place_changed", () => {
            const place = autocomplete.current?.getPlace();
            const position = place?.geometry?.location;
            if (!position) {
              setError("Select a location with a map position from the suggestions.");
              return;
            }
            setError("");
            setLocation(
              position.toJSON(),
              place.formatted_address ?? place.name ?? queryRef.current
            );
          });
        }
        map.current.addListener("click", (event: google.maps.MapMouseEvent) => {
          if (event.latLng) setLocation(event.latLng.toJSON());
        });
        marker.current.addListener("dragend", () => {
          const position = marker.current?.getPosition();
          if (position) setLocation(position.toJSON());
        });
      })
      .catch(() => setError("Google Maps could not be loaded."));

    return () => {
      active = false;
    autocomplete.current = null;
    };
  }, [latitude, longitude, setLocation]);

  async function searchLocation(event: React.FormEvent) {
    event.preventDefault();
    if (!geocoder.current || !query.trim()) return;
    const result = await geocoder.current.geocode({ address: query.trim() });
    const first = result.results[0];
    if (!first) {
      setError("Location not found. Try a more specific address.");
      return;
    }
    setError("");
    setLocation(first.geometry.location.toJSON(), first.formatted_address);
  }

  function useCurrentLocation() {
    if (!navigator.geolocation) {
      setError("This browser does not support location detection.");
      return;
    }
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        setError("");
        setLocation({ lat: coords.latitude, lng: coords.longitude });
      },
      () => setError("Current location could not be detected.")
    );
  }

  return (
    <div className="space-y-3">
      <Label>Shop location</Label>
      <form className="flex gap-2" onSubmit={searchLocation}>
        <Input ref={inputElement} value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search address or landmark" />
        <Button type="submit" variant="outline" size="icon" title="Search location">
          <Search className="h-4 w-4" />
        </Button>
        <Button type="button" variant="outline" size="icon" title="Use current location" onClick={useCurrentLocation}>
          <LocateFixed className="h-4 w-4" />
        </Button>
      </form>
      <div ref={mapElement} className="h-64 rounded-lg border bg-muted" />
      {latitude !== null && longitude !== null ? (
        <p className="flex items-center gap-1 text-xs text-muted-foreground">
          <MapPin className="h-3.5 w-3.5" />
          {latitude.toFixed(6)}, {longitude.toFixed(6)}
        </p>
      ) : (
        <p className="text-xs text-muted-foreground">Search, use your location, or click the map to select the shop.</p>
      )}
      {error && <p className="text-xs text-destructive">{error}</p>}
    </div>
  );
}
