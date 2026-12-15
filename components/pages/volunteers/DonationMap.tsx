"use client";

import { LocateFixed, MapPin, Minus, Plus } from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { BackendDonation } from "@/types/volunteerTypes";

const TILE_SIZE = 256;
const INITIAL_ZOOM = 12;

function isValidCoordinate(coordinates?: { lat: number; lng: number }) {
  return Boolean(
    coordinates &&
    Number.isFinite(coordinates.lat) &&
    Number.isFinite(coordinates.lng) &&
    coordinates.lat >= -85.0511 &&
    coordinates.lat <= 85.0511 &&
    coordinates.lng >= -180 &&
    coordinates.lng <= 180,
  );
}

function worldPoint(lat: number, lng: number, zoom: number) {
  const scale = TILE_SIZE * 2 ** zoom;
  const safeLat = Math.max(-85.0511, Math.min(85.0511, lat));
  const sin = Math.sin((safeLat * Math.PI) / 180);
  return {
    x: ((lng + 180) / 360) * scale,
    y: (0.5 - Math.log((1 + sin) / (1 - sin)) / (4 * Math.PI)) * scale,
  };
}

export default function DonationMap({
  donations,
  selectedDonationId,
  onSelect,
}: {
  donations: BackendDonation[];
  selectedDonationId: string | null;
  onSelect: (donationId: string) => void;
}) {
  const mapRef = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ width: 0, height: 0 });
  const [zoom, setZoom] = useState(INITIAL_ZOOM);
  const [mapCenter, setMapCenter] = useState<{ lat: number; lng: number } | null>(null);
  const locations = useMemo(
    () => donations.filter((donation) => isValidCoordinate(donation.pickupCoordinates)),
    [donations],
  );
  const selected = locations.find((donation) => donation._id === selectedDonationId) ?? locations[0];
  const center = mapCenter ?? selected?.pickupCoordinates;
  const centerPoint = center ? worldPoint(center.lat, center.lng, zoom) : null;
  const originX = centerPoint ? centerPoint.x - size.width / 2 : 0;
  const originY = centerPoint ? centerPoint.y - size.height / 2 : 0;
  const tileCount = 2 ** zoom;
  const minTileX = Math.floor(originX / TILE_SIZE) - 1;
  const maxTileX = Math.floor((originX + size.width) / TILE_SIZE) + 1;
  const minTileY = Math.max(0, Math.floor(originY / TILE_SIZE) - 1);
  const maxTileY = Math.min(tileCount - 1, Math.floor((originY + size.height) / TILE_SIZE) + 1);
  const tiles = centerPoint
    ? Array.from({ length: maxTileX - minTileX + 1 }, (_, x) => minTileX + x)
      .flatMap((tileX) =>
        Array.from({ length: maxTileY - minTileY + 1 }, (_, y) => minTileY + y)
          .map((tileY) => ({
            x: ((tileX % tileCount) + tileCount) % tileCount,
            y: tileY,
            left: tileX * TILE_SIZE - originX,
            top: tileY * TILE_SIZE - originY,
          })),
      )
    : [];
  const fitAllLocations = useCallback(() => {
    if (locations.length === 0 || size.width === 0 || size.height === 0) return;

    const points = locations.flatMap((donation) => {
      const coordinates = donation.pickupCoordinates;
      return coordinates ? [worldPoint(coordinates.lat, coordinates.lng, 0)] : [];
    });
    if (points.length === 0) return;

    const minX = Math.min(...points.map((point) => point.x));
    const maxX = Math.max(...points.map((point) => point.x));
    const minY = Math.min(...points.map((point) => point.y));
    const maxY = Math.max(...points.map((point) => point.y));
    const spanX = Math.max(maxX - minX, 1 / TILE_SIZE);
    const spanY = Math.max(maxY - minY, 1 / TILE_SIZE);
    const availableWidth = Math.max(size.width - 144, TILE_SIZE);
    const availableHeight = Math.max(size.height - 144, TILE_SIZE);
    const fitZoom = Math.floor(Math.log2(Math.min(availableWidth / spanX, availableHeight / spanY)));
    const nextZoom = Math.max(0, Math.min(18, fitZoom));
    const scale = TILE_SIZE * 2 ** nextZoom;
    const midpointX = (minX + maxX) / 2 * 2 ** nextZoom;
    const midpointY = (minY + maxY) / 2 * 2 ** nextZoom;
    const mercator = Math.PI - (2 * Math.PI * midpointY) / scale;

    setZoom(nextZoom);
    setMapCenter({
      lat: (180 / Math.PI) * Math.atan(Math.sinh(mercator)),
      lng: (midpointX / scale) * 360 - 180,
    });
  }, [locations, size.height, size.width]);

  useEffect(() => {
    const element = mapRef.current;
    if (!element) return;
    const observer = new ResizeObserver(([entry]) => {
      setSize({ width: entry.contentRect.width, height: entry.contentRect.height });
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const frame = window.requestAnimationFrame(fitAllLocations);
    return () => window.cancelAnimationFrame(frame);
  }, [fitAllLocations]);

  useEffect(() => {
    const selectedLocation = locations.find((donation) => donation._id === selectedDonationId)?.pickupCoordinates;
    if (!selectedLocation) return;
    const frame = window.requestAnimationFrame(() => setMapCenter(selectedLocation));
    return () => window.cancelAnimationFrame(frame);
  }, [locations, selectedDonationId]);

  const selectDonation = (donation: BackendDonation) => {
    onSelect(donation._id);
    if (donation.pickupCoordinates) setMapCenter(donation.pickupCoordinates);
  };

  return (
    <div ref={mapRef} className="relative min-h-[480px] flex-1 overflow-hidden bg-slate-100">
      {tiles.map((tile, index) => (
        // Map tiles are served directly by OpenStreetMap rather than through Next's image optimizer.
        // eslint-disable-next-line @next/next/no-img-element
        <img
          key={`${tile.x}-${tile.y}-${index}`}
          src={`https://tile.openstreetmap.org/${zoom}/${tile.x}/${tile.y}.png`}
          alt=""
          draggable={false}
          className="pointer-events-none absolute max-w-none"
          style={{ width: TILE_SIZE, height: TILE_SIZE, left: tile.left, top: tile.top }}
        />
      ))}

      {centerPoint && locations.map((donation) => {
        const coordinates = donation.pickupCoordinates;
        if (!coordinates) return null;
        const point = worldPoint(coordinates.lat, coordinates.lng, zoom);
        const left = point.x - originX;
        const top = point.y - originY;
        if (left < 0 || left > size.width || top < 0 || top > size.height) return null;
        const isSelected = selected?._id === donation._id;

        return (
          <div
            key={donation._id}
            className="absolute z-10 -translate-x-1/2 -translate-y-full"
            style={{ left, top }}
          >
            {isSelected && (
              <button
                type="button"
                onClick={() => selectDonation(donation)}
                className="mb-1 max-w-56 rounded-xl bg-white px-3 py-2 text-left text-xs shadow-lg ring-1 ring-slate-200"
              >
                <span className="block truncate font-semibold text-slate-900">{donation.itemName}</span>
                <span className="block truncate text-slate-500">{donation.pickupLocation}</span>
              </button>
            )}
            <button
              type="button"
              aria-label={`Show ${donation.itemName} on map`}
              onClick={() => selectDonation(donation)}
              className={`flex h-9 w-9 items-center justify-center rounded-full border-2 border-white shadow-lg transition-transform hover:scale-110 ${
                isSelected ? "bg-rose-600 text-white" : "bg-indigo-700 text-white"
              }`}
            >
              <MapPin className="h-5 w-5" fill="currentColor" />
            </button>
          </div>
        );
      })}

      {locations.length === 0 && (
        <div className="absolute inset-0 flex items-center justify-center bg-slate-100 p-8 text-center">
          <div className="max-w-sm rounded-2xl bg-white/90 p-6 shadow-sm">
            <MapPin className="mx-auto mb-3 h-7 w-7 text-indigo-600" />
            <p className="font-semibold text-slate-800">No verified pickup locations yet</p>
            <p className="mt-1 text-sm text-slate-500">Verified donations will appear here with map pins.</p>
          </div>
        </div>
      )}

      {centerPoint && (
        <div className="absolute right-4 top-4 z-20 flex flex-col gap-2">
          <button
            type="button"
            onClick={fitAllLocations}
            className="inline-flex items-center gap-2 rounded-xl bg-white px-3 py-2 text-xs font-semibold text-slate-700 shadow-md hover:bg-slate-50"
          >
            <LocateFixed className="h-4 w-4 text-indigo-700" />
            Show all donations ({locations.length})
          </button>
          <div className="ml-auto flex flex-col overflow-hidden rounded-xl bg-white shadow-md">
            <button
              type="button"
              aria-label="Zoom in"
              disabled={zoom >= 18}
              onClick={() => setZoom((value) => Math.min(18, value + 1))}
              className="p-2 text-slate-700 hover:bg-slate-50 disabled:text-slate-300"
            >
              <Plus className="h-4 w-4" />
            </button>
            <button
              type="button"
              aria-label="Zoom out"
              disabled={zoom <= 0}
              onClick={() => setZoom((value) => Math.max(0, value - 1))}
              className="border-t border-slate-100 p-2 text-slate-700 hover:bg-slate-50 disabled:text-slate-300"
            >
              <Minus className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}

      <a
        href="https://www.openstreetmap.org/copyright"
        target="_blank"
        rel="noreferrer"
        className="absolute bottom-0 right-0 z-20 bg-white/85 px-2 py-1 text-[10px] text-slate-600"
      >
        © OpenStreetMap contributors
      </a>
    </div>
  );
}
