import type { Transaction } from '../App';
import { ShieldCheck, ShieldAlert, Clock, Info } from 'lucide-react';

export default function LedgerFeed({ transactions }: { transactions: Transaction[] }) {
  if (transactions.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center p-8 text-slate-500 gap-2 h-full">
        <Info className="w-8 h-8 opacity-50" />
        <p className="text-sm">Awaiting transaction data...</p>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-2">
      {transactions.map((tx) => {
        const isAlert = tx.status !== 'APPROVED' && tx.status !== 'PENDING';
        return (
          <div 
            key={tx.id} 
            className={`p-3 rounded-lg border text-sm flex flex-col gap-1 transition-all ${
              isAlert 
                ? 'bg-red-950/30 border-red-900/50 hover:bg-red-900/40 text-red-100' 
                : 'bg-slate-800/40 border-slate-700 hover:bg-slate-800/60 text-slate-300'
            }`}
          >
            <div className="flex justify-between items-center">
              <span className="font-mono text-xs opacity-70 flex items-center gap-1">
                <Clock className="w-3 h-3" />
                {new Date(tx.timestamp).toLocaleTimeString()}
              </span>
              <span className="font-semibold">${tx.amount.toFixed(2)}</span>
            </div>
            <div className="flex justify-between items-center mt-1">
              <span className="truncate max-w-[150px]" title={tx.account_id}>
                Acc: {tx.account_id.substring(0, 8)}...
              </span>
              <span className="flex items-center gap-1 text-xs px-2 py-0.5 rounded-full bg-black/20">
                {isAlert ? <ShieldAlert className="w-3 h-3 text-red-400" /> : <ShieldCheck className="w-3 h-3 text-emerald-400" />}
                {tx.status}
              </span>
            </div>
            <div className="text-xs opacity-60 flex justify-between mt-1">
              <span>{tx.city}</span>
            </div>
          </div>
        );
      })}
    </div>
  );
}
