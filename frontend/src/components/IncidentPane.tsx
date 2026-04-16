import type { FraudAlert } from '../App';
import { AlertCircle, FileWarning } from 'lucide-react';

export default function IncidentPane({ alerts }: { alerts: FraudAlert[] }) {
  if (alerts.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center p-8 text-slate-500 gap-2 h-full">
        <AlertCircle className="w-8 h-8 opacity-50 text-emerald-500" />
        <p className="text-sm">No Active Incidents</p>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-2">
      {alerts.map((alert, i) => (
        <div key={i} className="p-3 bg-red-950/40 border border-red-900/50 rounded-lg flex gap-3 text-sm animate-in fade-in slide-in-from-right-4 duration-300">
          <FileWarning className="w-5 h-5 text-red-500 shrink-0 mt-0.5" />
          <div className="flex flex-col gap-1 w-full">
            <div className="flex justify-between w-full">
              <strong className="text-red-400">Account Flagged</strong>
              <span className="text-xs font-mono bg-red-900/50 text-red-200 px-2 py-0.5 rounded-full">
                {alert.fsm_status}
              </span>
            </div>
            <div className="text-xs font-mono text-red-300/70 mb-1">
              ID: {alert.account_id}
            </div>
            <ul className="text-red-200/90 text-xs list-disc list-inside space-y-0.5">
              {alert.alerts.map((reason, j) => (
                <li key={j}>{reason}</li>
              ))}
            </ul>
          </div>
        </div>
      ))}
    </div>
  );
}
