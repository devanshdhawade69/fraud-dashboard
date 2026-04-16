import { useEffect, useState } from 'react';
import { io, type Socket } from 'socket.io-client';
import LiveMap from './components/LiveMap';
import LedgerFeed from './components/LedgerFeed';
import IncidentPane from './components/IncidentPane';
import SimControls from './components/SimControls';
import { ShieldAlert } from 'lucide-react';

export type Transaction = {
  id: string;
  account_id: string;
  amount: number;
  timestamp: string;
  lat: number;
  lng: number;
  city: string;
  status: string;
  fsm_status: string;
};

export type FraudAlert = {
  account_id: string;
  fsm_status: string;
  alerts: string[];
};

function App() {
  const [socket, setSocket] = useState<Socket | null>(null);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [alerts, setAlerts] = useState<FraudAlert[]>([]);

  useEffect(() => {
    // Connect to backend WS
    const newSocket = io('http://localhost:5000');
    setSocket(newSocket);

    newSocket.on('new_transaction', (tx: Transaction) => {
      setTransactions((prev) => [tx, ...prev].slice(0, 50)); // Keep last 50
    });

    newSocket.on('fraud_alert', (alert: FraudAlert) => {
      setAlerts((prev) => [alert, ...prev].slice(0, 10)); // Keep last 10
    });

    newSocket.on('state_update', (data: any) => {
      if (data.message === 'wipe') {
        setTransactions([]);
        setAlerts([]);
      }
    });

    return () => {
      newSocket.close();
    };
  }, []);

  return (
    <div className="h-screen w-full bg-slate-950 text-slate-200 flex flex-col font-sans overflow-hidden">
      <header className="bg-slate-900 border-b border-slate-800 p-4 flex items-center justify-between z-10 shadow-md shrink-0">
        <div className="flex items-center space-x-3">
          <div className="bg-red-500/20 p-2 rounded-lg">
            <ShieldAlert className="w-6 h-6 text-red-500" />
          </div>
          <h1 className="text-xl font-bold tracking-tight text-white">
            Algorithmic <span className="text-red-400">Fraud Simulator</span>
          </h1>
        </div>
        <div className="flex items-center space-x-4">
          <div className="flex items-center space-x-2 text-sm text-slate-400">
            <div className={`w-2 h-2 rounded-full ${socket?.connected ? 'bg-emerald-500 animate-pulse' : 'bg-red-500'}`} />
            <span>{socket?.connected ? 'Live Data Stream Active' : 'Disconnected'}</span>
          </div>
        </div>
      </header>

      <main className="flex-1 overflow-hidden p-4 grid grid-cols-12 gap-4">
        {/* Left Column: Map and Controls */}
        <div className="col-span-12 lg:col-span-8 flex flex-col gap-4 overflow-hidden">
          <div className="flex-1 bg-slate-900 rounded-xl border border-slate-800 shadow-sm relative min-h-0 flex">
            <div className="absolute top-4 left-4 z-[400] bg-slate-900/90 backdrop-blur border border-slate-700 px-3 py-1.5 rounded-md shadow-lg text-sm font-semibold pointer-events-none">
              Global Transaction Monitoring
            </div>
            <div className="w-full h-full relative isolate">
              <LiveMap transactions={transactions} />
            </div>
          </div>
          <div className="bg-slate-900 justify-center rounded-xl p-4 border border-slate-800 shadow-sm shrink-0">
            <SimControls />
          </div>
        </div>

        {/* Right Column: Ledger and Incidents */}
        <div className="col-span-12 lg:col-span-4 flex flex-col gap-4 overflow-hidden">
          <div className="flex-1 bg-slate-900 rounded-xl border border-slate-800 shadow-sm flex flex-col min-h-0">
            <div className="p-4 border-b border-slate-800 flex items-center justify-between bg-slate-900/50 shrink-0">
              <h2 className="font-semibold flex items-center gap-2">
                Real-Time Ledger
              </h2>
            </div>
            <div className="flex-1 overflow-y-auto p-2 min-h-0">
              <LedgerFeed transactions={transactions} />
            </div>
          </div>

          <div className="flex-1 bg-slate-900 rounded-xl border border-slate-800 shadow-sm flex flex-col min-h-0">
            <div className="p-4 border-b border-slate-800 flex items-center justify-between bg-red-950/20 shrink-0">
              <h2 className="font-semibold text-red-400 flex items-center gap-2">
                Incident Response
              </h2>
            </div>
            <div className="flex-1 overflow-y-auto p-2 min-h-0">
              <IncidentPane alerts={alerts} />
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}

export default App;
