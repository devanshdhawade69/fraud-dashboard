import { useState } from 'react';
import axios from 'axios';
import { Play, Square, FastForward, Navigation2, CreditCard, Activity, Users, DatabaseZap, Trash2 } from 'lucide-react';

export default function SimControls() {
  const [isRunning, setIsRunning] = useState(false);
  const [tps, setTps] = useState(1);
  const [numAccounts, setNumAccounts] = useState(3);
  const [maxTx, setMaxTx] = useState(10);
  const BASE_URL = 'http://localhost:5000/api';

  const toggleSimulator = async () => {
    try {
      const action = isRunning ? 'stop' : 'start';
      await axios.post(`${BASE_URL}/simulator/control`, { action, tps, max_transactions_per_account: maxTx });
      setIsRunning(!isRunning);
    } catch (err) {
      console.error(err);
    }
  };

  const updateTps = async (newTps: number) => {
    setTps(newTps);
    if (isRunning) {
      await axios.post(`${BASE_URL}/simulator/control`, { action: 'start', tps: newTps, max_transactions_per_account: maxTx });
    }
  };

  const seedDatabase = async () => {
      try {
          await axios.post(`${BASE_URL}/seed`, { num_accounts: numAccounts });
          alert(`Database initialized with ${numAccounts} persona(s).`);
      } catch (err) {
          console.error(err);
      }
  };

  const wipeDatabase = async () => {
      if(!window.confirm("Are you sure you want to clear all database entries?")) return;
      try {
          await axios.delete(`${BASE_URL}/database`);
          if (isRunning) {
            setIsRunning(false); // halt traffic instantly if running
            await axios.post(`${BASE_URL}/simulator/control`, { action: 'stop' });
          }
          alert("Database wiped clean.");
      } catch (err) {
          console.error(err);
      }
  };

  const injectAttack = async (type: 'card-testing' | 'impossible-travel') => {
    try {
      // For simplicity in demo, fetch the first SAFE account to attack
      const res = await axios.get(`${BASE_URL}/accounts`);
      const accounts = res.data;
      const target = accounts.find((a: any) => a.fsm_status === 'SAFE');
      
      if (!target) {
        alert("No safe accounts available to attack. Restart simulation.");
        return;
      }

      await axios.post(`${BASE_URL}/attacks/${type}`, { account_id: target.id });
    } catch (err) {
      console.error(err);
    }
  };

  return (
    <div className="flex flex-col h-full gap-4">
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-bold flex items-center gap-2 text-white">
          <Activity className="w-6 h-6 text-indigo-400" />
          Simulation Engine
        </h2>
        <div className="flex gap-2">
            <button
                onClick={wipeDatabase}
                className="px-4 py-2 bg-red-950 hover:bg-red-900 border border-red-800 text-red-200 rounded-md text-sm font-semibold transition-colors flex items-center gap-2"
                title="Erase all data from the MySQL target database."
            >
                <Trash2 className="w-4 h-4" />
                Clear Database
            </button>
            <button
                onClick={seedDatabase}
                className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-md text-sm font-semibold transition-colors shadow-lg flex items-center gap-2"
            >
                Initialize Target DB
            </button>
            <button
              onClick={toggleSimulator}
              className={`px-6 py-2 rounded-md text-sm font-bold flex items-center gap-2 transition-all shadow-lg ${
                isRunning 
                  ? 'bg-red-500 hover:bg-red-600 text-white' 
                  : 'bg-emerald-500 hover:bg-emerald-600 text-white'
              }`}
            >
              {isRunning ? <Square className="w-4 h-4 fill-current" /> : <Play className="w-4 h-4 fill-current" />}
              {isRunning ? 'Halt Traffic' : 'Start Baseline'}
            </button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-end mt-2">
        <div className="flex flex-col gap-2">
          <label className="text-sm font-medium text-slate-400 flex justify-between">
            <span>Transaction Throughput</span>
            <span className="text-slate-200 font-mono">{tps} / sec</span>
          </label>
          <div className="flex items-center gap-3">
            <FastForward className="w-5 h-5 text-slate-500" />
            <input 
              type="range" 
              min="1" 
              max="20" 
              value={tps}
              onChange={(e) => updateTps(parseInt(e.target.value))}
              className="flex-1 h-2 bg-slate-700 rounded-lg appearance-none cursor-pointer accent-indigo-500"
            />
          </div>
        </div>

        <div className="flex flex-col gap-2">
          <label className="text-sm font-medium text-slate-400 flex justify-between">
            <span>Configuration Params</span>
          </label>
          <div className="flex gap-2">
            <div className="flex-1 bg-slate-800 border border-slate-700 rounded-md flex items-center px-2 py-1 gap-2">
                <Users className="w-4 h-4 text-slate-400 shrink-0" />
                <input 
                    type="number" min="1" max="100" title="Number of Accounts"
                    className="bg-transparent border-none outline-none text-sm text-slate-200 w-full"
                    value={numAccounts} onChange={e => setNumAccounts(parseInt(e.target.value) || 1)}
                />
            </div>
            <div className="flex-1 bg-slate-800 border border-slate-700 rounded-md flex items-center px-2 py-1 gap-2">
                <DatabaseZap className="w-4 h-4 text-slate-400 shrink-0" />
                <input 
                    type="number" min="1" max="1000" title="Max Transactions per Account"
                    className="bg-transparent border-none outline-none text-sm text-slate-200 w-full"
                    value={maxTx} onChange={e => setMaxTx(parseInt(e.target.value) || 1)}
                />
            </div>
          </div>
        </div>

        <div className="flex flex-col gap-2">
          <label className="text-sm font-medium text-slate-400">Chaos Engineering (Injectors)</label>
          <div className="flex gap-2">
            <button
              onClick={() => injectAttack('card-testing')}
              className="flex-1 bg-slate-800 hover:bg-indigo-900/50 border border-slate-700 hover:border-indigo-500/50 text-slate-200 py-2 rounded-md text-sm font-medium transition-all flex items-center justify-center gap-2"
            >
              <CreditCard className="w-4 h-4 text-indigo-400" />
              Card Testing
            </button>
            <button
              onClick={() => injectAttack('impossible-travel')}
              className="flex-1 bg-slate-800 hover:bg-amber-900/50 border border-slate-700 hover:border-amber-500/50 text-slate-200 py-2 rounded-md text-sm font-medium transition-all flex items-center justify-center gap-2"
            >
              <Navigation2 className="w-4 h-4 text-amber-400" />
              Geo Anomaly
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
