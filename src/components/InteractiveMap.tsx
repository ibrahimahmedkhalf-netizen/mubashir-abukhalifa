"use client";

import React, { useEffect, useRef } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { Project } from "@/types";

interface InteractiveMapProps {
  mode: "view" | "picker";
  projects?: Project[];
  focusId?: string;
  selectedLat?: number;
  selectedLng?: number;
  onSelectLocation?: (lat: number, lng: number) => void;
  heightClass?: string;
}

const DEFAULT_CENTER: [number, number] = [30.7867, 32.2667]; // أبو خليفة، الإسماعيلية

export default function InteractiveMap({
  mode,
  projects = [],
  focusId,
  selectedLat,
  selectedLng,
  onSelectLocation,
  heightClass = "h-[420px]",
}: InteractiveMapProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const markersLayerRef = useRef<L.LayerGroup | null>(null);
  const pickerMarkerRef = useRef<L.CircleMarker | null>(null);

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const initialCenter: [number, number] =
      selectedLat && selectedLng ? [selectedLat, selectedLng] : DEFAULT_CENTER;

    const map = L.map(containerRef.current, {
      center: initialCenter,
      zoom: 14,
    });

    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      attribution: "&copy; OpenStreetMap contributors",
    }).addTo(map);

    const layer = L.layerGroup().addTo(map);
    mapRef.current = map;
    markersLayerRef.current = layer;

    if (mode === "picker") {
      const marker = L.circleMarker(initialCenter, {
        radius: 10,
        color: "#0A192F",
        weight: 3,
        fillColor: "#D4AF37",
        fillOpacity: 1,
      }).addTo(map);
      pickerMarkerRef.current = marker;

      map.on("click", (e: L.LeafletMouseEvent) => {
        const { lat, lng } = e.latlng;
        marker.setLatLng([lat, lng]);
        onSelectLocation?.(Number(lat.toFixed(6)), Number(lng.toFixed(6)));
      });
    }

    return () => {
      map.remove();
      mapRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (mode !== "picker" || !mapRef.current || !pickerMarkerRef.current) return;
    if (selectedLat && selectedLng) {
      pickerMarkerRef.current.setLatLng([selectedLat, selectedLng]);
    }
  }, [mode, selectedLat, selectedLng]);

  useEffect(() => {
    if (mode !== "view" || !mapRef.current || !markersLayerRef.current) return;
    const layer = markersLayerRef.current;
    layer.clearLayers();

    let focusedProject: Project | undefined;

    projects.forEach((p) => {
      if (!p.lat || !p.lng) return;
      const marker = L.circleMarker([p.lat, p.lng], {
        radius: p.id === focusId ? 11 : 8,
        color: "#0A192F",
        weight: 2.5,
        fillColor: p.isFeatured ? "#D4AF37" : "#DC2626",
        fillOpacity: 0.95,
      });

      const popupHtml = `
        <div dir="rtl" style="min-width:200px;font-family:Cairo,sans-serif;">
          <img src="${p.logoUrl || "/images/demo-directory.svg"}" alt="${p.name}" style="width:100%;height:90px;object-fit:cover;border-radius:8px;margin-bottom:8px;" />
          <div style="font-weight:800;font-size:14px;color:#0A192F;">${p.name}</div>
          <div style="font-size:12px;color:#D4AF37;font-weight:700;margin:2px 0;">${p.categoryName}</div>
          <div style="font-size:12px;color:#475569;margin-bottom:8px;">📞 ${p.phone}</div>
          <div style="display:flex;gap:6px;">
            <a href="/directory/${p.id}" style="flex:1;text-align:center;background:#0A192F;color:#fff;padding:6px 8px;border-radius:6px;text-decoration:none;font-size:11px;font-weight:700;">صفحة المشروع</a>
            <a href="https://www.google.com/maps/dir/?api=1&destination=${p.lat},${p.lng}" target="_blank" rel="noopener noreferrer" style="flex:1;text-align:center;background:#D4AF37;color:#0A192F;padding:6px 8px;border-radius:6px;text-decoration:none;font-size:11px;font-weight:700;">الاتجاهات</a>
          </div>
        </div>
      `;

      marker.bindPopup(popupHtml);
      marker.addTo(layer);

      if (p.id === focusId) {
        focusedProject = p;
        setTimeout(() => marker.openPopup(), 250);
      }
    });

    if (focusedProject) {
      mapRef.current.setView([focusedProject.lat, focusedProject.lng], 16);
    }
  }, [mode, projects, focusId]);

  return (
    <div
      ref={containerRef}
      className={`w-full ${heightClass} rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-700 z-0`}
    />
  );
}
