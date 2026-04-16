import { useEffect, useState } from 'react';
import { MapContainer, TileLayer, CircleMarker, Popup, useMap } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import type { Transaction } from '../App';

function MapUpdater({ center }: { center: [number, number] }) {
  const map = useMap();
  useEffect(() => {
    map.flyTo(center, map.getZoom(), { duration: 1.5 });
  }, [center, map]);
  return null;
}

export default function LiveMap({ transactions }: { transactions: Transaction[] }) {
  const defaultCenter: [number, number] = [19.0760, 72.8777]; // Mumbai
  const [center, setCenter] = useState<[number, number]>(defaultCenter);

  useEffect(() => {
    if (transactions.length > 0) {
      const latest = transactions[0];
      setCenter([latest.lat, latest.lng]);
    }
  }, [transactions]);

  return (
    <MapContainer 
      center={defaultCenter} 
      zoom={4} 
      scrollWheelZoom={true}
      className="w-full h-full z-0"
    >
      <TileLayer
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
        url="https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png"
      />
      <MapUpdater center={center} />
      {transactions.map((tx) => {
        const isAlert = tx.status !== 'APPROVED' && tx.status !== 'PENDING';
        return (
          <CircleMarker
            key={tx.id}
            center={[tx.lat, tx.lng]}
            radius={isAlert ? 12 : 6}
            pathOptions={{
              color: isAlert ? '#ef4444' : '#10b981',
              fillColor: isAlert ? '#ef4444' : '#10b981',
              fillOpacity: 0.6,
            }}
          >
            <Popup className="bg-slate-900 border border-slate-700 text-slate-200">
              <div className="p-1">
                <strong>${tx.amount.toFixed(2)}</strong> - {tx.city}
                <br />
                <span className={isAlert ? 'text-red-400' : 'text-emerald-400'}>
                  {tx.status}
                </span>
              </div>
            </Popup>
          </CircleMarker>
        );
      })}
    </MapContainer>
  );
}
