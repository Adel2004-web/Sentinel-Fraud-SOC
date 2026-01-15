import React, { useState, useEffect, useReducer } from 'react';
import { Shield, AlertTriangle, CheckCircle, Ban, Activity } from 'lucide-react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import toast, { Toaster } from 'react-hot-toast';

// Configuration de l'API
// On utilise 127.0.0.1 car c'est ton navigateur (Windows) 
// qui doit "entrer" dans le réseau Docker par le port exposé.
const API_BASE_URL = 'http://127.0.0.1:8000';
const WS_URL = 'ws://127.0.0.1:8000/ws/transactions';

// Gestion de l'état global (Transactions & Statistiques)
const initialState = {
    transactions: [],
    stats: { total: 0, critical: 0, secured: 0 },
    graphData: []
};

function reducer(state, action) {
    switch (action.type) {
        case 'ADD_TRANSACTION':
            const newTx = action.payload;
            const isCritical = newTx.score > 75;

            const updatedStats = {
                total: state.stats.total + 1,
                critical: isCritical ? state.stats.critical + 1 : state.stats.critical,
                secured: !isCritical ? state.stats.secured + 1 : state.stats.secured
            };

            if (isCritical) {
                toast.error(`Alerte Critique : ${newTx.id} (Score: ${newTx.score}%)`, {
                    duration: 4000,
                    position: 'top-right',
                });
            }

            return {
                ...state,
                transactions: [newTx, ...state.transactions].slice(0, 10),
                stats: updatedStats,
                graphData: [...state.graphData, { time: newTx.time, score: newTx.score }].slice(-20)
            };

        case 'UPDATE_LOCAL_STATUS':
            return {
                ...state,
                transactions: state.transactions.map(tx =>
                    tx.id === action.payload.id ? { ...tx, status: action.payload.status } : tx
                )
            };

        default:
            return state;
    }
}

const FraudDashboard = () => {
    const [state, dispatch] = useReducer(reducer, initialState);
    const [isConnected, setIsConnected] = useState(false);

    // Connexion WebSocket au Backend FastAPI
    useEffect(() => {
        const socket = new WebSocket(WS_URL);

        socket.onopen = () => setIsConnected(true);
        socket.onmessage = (event) => {
            const data = JSON.parse(event.data);
            dispatch({ type: 'ADD_TRANSACTION', payload: data });
        };
        socket.onclose = () => setIsConnected(false);
        socket.onerror = () => setIsConnected(false);

        return () => socket.close();
    }, []);

    // Fonction pour envoyer l'action (Bloquer/Valider) à la base de données
    const handleAction = async (txId, newStatus) => {
        try {
            const response = await fetch(`${API_BASE_URL}/update_status/${txId}`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ status: newStatus }),
            });

            if (response.ok) {
                dispatch({ type: 'UPDATE_LOCAL_STATUS', payload: { id: txId, status: newStatus } });
                toast.success(`Transaction ${txId} mise à jour : ${newStatus}`);
            }
        } catch (error) {
            toast.error("Erreur de connexion au serveur");
        }
    };

    return (
        <div className="min-h-screen bg-slate-900 text-white p-6 font-sans">
            <Toaster />

            {/* Header */}
            <div className="flex justify-between items-center mb-8">
                <div>
                    <h1 className="text-3xl font-bold text-blue-400 flex items-center gap-2">
                        <Shield className="w-8 h-8" />
                        Sentinel <span className="text-white">Fraud</span>
                    </h1>
                    <p className="text-slate-400 text-sm">INPT Security Operations Center</p>
                </div>
                <div className={`px-4 py-2 rounded-full flex items-center gap-2 text-sm font-medium ${isConnected ? 'bg-green-500/10 text-green-400 border border-green-500/50' : 'bg-red-500/10 text-red-400 border border-red-500/50'}`}>
                    <div className={`w-2 h-2 rounded-full ${isConnected ? 'bg-green-400 animate-pulse' : 'bg-red-400'}`}></div>
                    {isConnected ? 'Système Opérationnel' : 'Serveur Déconnecté'}
                </div>
            </div>

            {/* Stats Cards */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
                <StatCard title="Total Transactions" value={state.stats.total} icon={<Activity size={24} />} color="blue" />
                <StatCard title="Alertes Critiques" value={state.stats.critical} icon={<AlertTriangle size={24} />} color="red" />
                <StatCard title="Sécurisées" value={state.stats.secured} icon={<CheckCircle size={24} />} color="green" />
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                {/* Table de Flux Temps Réel */}
                <div className="lg:col-span-2 bg-slate-800/50 border border-slate-700 rounded-xl p-6">
                    <h3 className="text-xl font-semibold mb-6 flex items-center gap-2">
                        <Activity className="text-blue-400" /> Flux Temps Réel
                    </h3>
                    <div className="overflow-x-auto">
                        <table className="w-full text-left">
                            <thead>
                                <tr className="text-slate-400 border-b border-slate-700 pb-4">
                                    <th className="pb-4">ID</th>
                                    <th className="pb-4">Montant</th>
                                    <th className="pb-4">Score Risque</th>
                                    <th className="pb-4">Statut</th>
                                    <th className="pb-4 text-right">Actions</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-700">
                                {state.transactions.length === 0 ? (
                                    <tr>
                                        <td colSpan="5" className="py-8 text-center text-slate-500">
                                            En attente de transactions...
                                        </td>
                                    </tr>
                                ) : (
                                    state.transactions.map((tx) => (
                                        <tr key={tx.id} className="hover:bg-slate-700/30 transition-colors animate-fadeIn">
                                            <td className="py-4 font-mono text-sm">{tx.id}</td>
                                            <td className="py-4 font-semibold">{tx.amount} €</td>
                                            <td className="py-4">
                                                <span className={`px-2 py-1 rounded text-xs font-bold ${tx.score > 75 ? 'bg-red-500/20 text-red-400' : tx.score > 40 ? 'bg-yellow-500/20 text-yellow-400' : 'bg-green-500/20 text-green-400'}`}>
                                                    {tx.score}%
                                                </span>
                                            </td>
                                            <td className="py-4">
                                                <span className={`text-xs uppercase font-medium ${tx.status === 'BLOCKED' ? 'text-red-400' :
                                                        tx.status === 'VALIDATED' ? 'text-green-400' :
                                                            'text-slate-400'
                                                    }`}>
                                                    {tx.status}
                                                </span>
                                            </td>
                                            <td className="py-4 text-right flex justify-end gap-2">
                                                <button
                                                    onClick={() => handleAction(tx.id, 'BLOCKED')}
                                                    className="p-2 hover:bg-red-500/20 rounded-lg text-slate-400 hover:text-red-400 transition-colors"
                                                    title="Bloquer"
                                                    disabled={tx.status !== 'PENDING'}
                                                >
                                                    <Ban size={18} />
                                                </button>
                                                <button
                                                    onClick={() => handleAction(tx.id, 'VALIDATED')}
                                                    className="p-2 hover:bg-green-500/20 rounded-lg text-slate-400 hover:text-green-400 transition-colors"
                                                    title="Valider"
                                                    disabled={tx.status !== 'PENDING'}
                                                >
                                                    <CheckCircle size={18} />
                                                </button>
                                            </td>
                                        </tr>
                                    ))
                                )}
                            </tbody>
                        </table>
                    </div>
                </div>

                {/* Graphique d'Analyse IA */}
                <div className="bg-slate-800/50 border border-slate-700 rounded-xl p-6">
                    <h3 className="text-xl font-semibold mb-6 flex items-center gap-2">
                        <Shield className="text-purple-400" /> Analyse IA (Random Forest)
                    </h3>
                    <div className="h-[300px] w-full">
                        <ResponsiveContainer width="100%" height="100%">
                            <LineChart data={state.graphData}>
                                <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
                                <XAxis dataKey="time" hide />
                                <YAxis stroke="#94a3b8" fontSize={12} domain={[0, 100]} />
                                <Tooltip contentStyle={{ backgroundColor: '#1e293b', border: 'none', borderRadius: '8px' }} />
                                <Line type="monotone" dataKey="score" stroke="#3b82f6" strokeWidth={3} dot={{ fill: '#3b82f6', r: 4 }} />
                            </LineChart>
                        </ResponsiveContainer>
                    </div>
                    <div className="mt-6 p-4 bg-blue-500/10 border border-blue-500/20 rounded-lg">
                        <p className="text-xs text-blue-300 leading-relaxed">
                            Le modèle Random Forest analyse actuellement les flux de transactions. Un score supérieur à 75% déclenche automatiquement une alerte critique.
                        </p>
                    </div>
                </div>
            </div>
        </div>
    );
};

const StatCard = ({ title, value, icon, color }) => {
    const colors = {
        blue: 'border-blue-500 text-blue-400',
        red: 'border-red-500 text-red-400',
        green: 'border-green-500 text-green-400'
    };
    return (
        <div className={`bg-slate-800/50 p-6 rounded-xl border-l-4 ${colors[color]} shadow-lg`}>
            <div className="flex justify-between items-center">
                <div>
                    <p className="text-slate-400 text-sm mb-1">{title}</p>
                    <p className="text-3xl font-bold">{value}</p>
                </div>
                <div className="opacity-20">{icon}</div>
            </div>
        </div>
    );
};

export default FraudDashboard;
