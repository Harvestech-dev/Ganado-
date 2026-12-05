import React, { useState, useMemo } from 'react';

// ==========================================
// GANADO$ - MVP Dashboard & Modo Manga (React)
// ==========================================

// Datos simulados iniciales del lote de 30 terneros
const INITIAL_ANIMALS = [
  { id: 'TR-101', caravana: '101', pesoInicial: 180, pesoActual: 245, pesoEsperado: 250, gdpReal: 0.93, gdpEsperada: 1.0, estado: 'ok', diasEnFeedlot: 70 },
  { id: 'TR-102', caravana: '102', pesoInicial: 175, pesoActual: 220, pesoEsperado: 245, gdpReal: 0.64, gdpEsperada: 1.0, estado: 'alerta', diasEnFeedlot: 70 },
  { id: 'TR-103', caravana: '103', pesoInicial: 190, pesoActual: 262, pesoEsperado: 260, gdpReal: 1.03, gdpEsperada: 1.0, estado: 'excelente', diasEnFeedlot: 70 },
  { id: 'TR-104', caravana: '104', pesoInicial: 182, pesoActual: 238, pesoEsperado: 252, gdpReal: 0.80, gdpEsperada: 1.0, estado: 'ok', diasEnFeedlot: 70 },
  { id: 'TR-105', caravana: '105', pesoInicial: 168, pesoActual: 205, pesoEsperado: 238, gdpReal: 0.53, gdpEsperada: 1.0, estado: 'critico', diasEnFeedlot: 70 },
  { id: 'TR-106', caravana: '106', pesoInicial: 185, pesoActual: 258, pesoEsperado: 255, gdpReal: 1.04, gdpEsperada: 1.0, estado: 'excelente', diasEnFeedlot: 70 },
  { id: 'TR-107', caravana: '107', pesoInicial: 178, pesoActual: 240, pesoEsperado: 248, gdpReal: 0.89, gdpEsperada: 1.0, estado: 'ok', diasEnFeedlot: 70 },
  { id: 'TR-108', caravana: '108', pesoInicial: 192, pesoActual: 265, pesoEsperado: 262, gdpReal: 1.04, gdpEsperada: 1.0, estado: 'excelente', diasEnFeedlot: 70 },
];

export default function GanadoApp() {
  const [activeTab, setActiveTab] = useState('manga'); // 'dashboard' | 'manga' | 'simulador'
  const [animals, setAnimals] = useState(INITIAL_ANIMALS);

  // Estados del Modo Manga
  const [currentIndex, setCurrentIndex] = useState(0);
  const [currentWeightInput, setCurrentWeightInput] = useState('');
  const [lastSavedNotice, setLastSavedNotice] = useState(null);

  // Ternero activo en la manga
  const currentAnimal = animals[currentIndex] || animals[0];

  // Métricas del Dashboard
  const metrics = useMemo(() => {
    const totalAnimals = animals.length;
    const pesoPromedio = Math.round(animals.reduce((acc, a) => acc + a.pesoActual, 0) / totalAnimals);
    const gdpPromedio = (animals.reduce((acc, a) => acc + a.gdpReal, 0) / totalAnimals).toFixed(2);
    const alertasCount = animals.filter(a => a.estado === 'alerta' || a.estado === 'critico').length;
    const kilosTotalesGanados = animals.reduce((acc, a) => acc + (a.pesoActual - a.pesoInicial), 0);

    return { totalAnimals, pesoPromedio, gdpPromedio, alertasCount, kilosTotalesGanados };
  }, [animals]);

  // Manejo de Teclado del Modo Manga
  const handleKeyClick = (val) => {
    if (val === 'C') {
      setCurrentWeightInput('');
    } else if (val === 'DEL') {
      setCurrentWeightInput(prev => prev.slice(0, -1));
    } else {
      if (currentWeightInput.length < 4) {
        setCurrentWeightInput(prev => prev + val);
      }
    }
  };

  const handleSavePesada = () => {
    const pesoNum = parseFloat(currentWeightInput);
    if (!pesoNum || isNaN(pesoNum)) return;

    // Actualizar animal con nuevo peso
    const updatedAnimals = [...animals];
    const item = { ...updatedAnimals[currentIndex] };
    const dias = item.diasEnFeedlot || 70;
    const gdp = parseFloat(((pesoNum - item.pesoInicial) / dias).toFixed(2));

    item.pesoActual = pesoNum;
    item.gdpReal = gdp;
    item.estado = gdp >= 1.0 ? 'excelente' : gdp >= 0.85 ? 'ok' : gdp >= 0.7 ? 'alerta' : 'critico';

    updatedAnimals[currentIndex] = item;
    setAnimals(updatedAnimals);

    // Notificación visual de éxito
    setLastSavedNotice(`Caravana #${item.caravana} registrada: ${pesoNum} kg`);
    setTimeout(() => setLastSavedNotice(null), 3000);

    // Limpiar input y avanzar automáticamente al siguiente animal
    setCurrentWeightInput('');
    if (currentIndex < animals.length - 1) {
      setCurrentIndex(prev => prev + 1);
    }
  };

  return (
    <div className="min-h-screen bg-slate-900 text-slate-100 font-sans flex flex-col">
      {/* Header Navegación Principal */}
      <header className="bg-slate-800 border-b border-slate-700 p-4 sticky top-0 z-50 shadow-lg">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 bg-emerald-500 rounded-lg flex items-center justify-center font-black text-xl text-slate-950 shadow-emerald-500/20 shadow-lg">
              G$
            </div>
            <div>
              <h1 className="text-xl font-bold tracking-tight text-white">GANADO$</h1>
              <p className="text-xs text-emerald-400 font-medium">Control Económico & Registro Agilizado</p>
            </div>
          </div>

          <nav className="flex bg-slate-950 p-1 rounded-xl border border-slate-700/60">
            <button
              onClick={() => setActiveTab('manga')}
              className={`flex-1 sm:flex-none px-5 py-2.5 rounded-lg text-sm font-bold transition-all flex items-center justify-center space-x-2 ${
                activeTab === 'manga'
                  ? 'bg-emerald-500 text-slate-950 shadow-lg shadow-emerald-500/30'
                  : 'text-slate-400 hover:text-white hover:bg-slate-800'
              }`}
            >
              <span>🤠 Modo Manga</span>
            </button>
            <button
              onClick={() => setActiveTab('dashboard')}
              className={`flex-1 sm:flex-none px-5 py-2.5 rounded-lg text-sm font-bold transition-all flex items-center justify-center space-x-2 ${
                activeTab === 'dashboard'
                  ? 'bg-emerald-500 text-slate-950 shadow-lg shadow-emerald-500/30'
                  : 'text-slate-400 hover:text-white hover:bg-slate-800'
              }`}
            >
              <span>📊 Dashboard General</span>
            </button>
          </nav>
        </div>
      </header>

      {/* Notificación Flotante de Pesada Guardada */}
      {lastSavedNotice && (
        <div className="bg-emerald-500 text-slate-950 px-6 py-3 font-extrabold text-center shadow-2xl animate-bounce">
          ✓ {lastSavedNotice}
        </div>
      )}

      {/* CONTENIDO PRINCIPAL */}
      <main className="flex-1 max-w-7xl w-full mx-auto p-4 sm:p-6">
        
        {/* ========================================================= */}
        {/* VISTA 1: MODO MANGA / PLANILLA RÁPIDA (OPTIMIZADO PARA BARRO) */}
        {/* ========================================================= */}
        {activeTab === 'manga' && (
          <div className="max-w-3xl mx-auto space-y-6">
            
            {/* Banner de Selección de Animal en Fila */}
            <div className="bg-slate-800 border-2 border-emerald-500/50 rounded-2xl p-4 sm:p-6 shadow-xl">
              <div className="flex justify-between items-center mb-4 border-b border-slate-700 pb-3">
                <span className="text-xs uppercase font-extrabold tracking-wider bg-slate-700 text-slate-300 px-3 py-1 rounded-full">
                  Animal {currentIndex + 1} de {animals.length} en Manga
                </span>
                <div className="flex space-x-2">
                  <button
                    disabled={currentIndex === 0}
                    onClick={() => setCurrentIndex(prev => prev - 1)}
                    className="px-4 py-2 bg-slate-700 hover:bg-slate-600 disabled:opacity-30 rounded-lg text-sm font-bold"
                  >
                    ← Anterior
                  </button>
                  <button
                    disabled={currentIndex === animals.length - 1}
                    onClick={() => setCurrentIndex(prev => prev + 1)}
                    className="px-4 py-2 bg-slate-700 hover:bg-slate-600 disabled:opacity-30 rounded-lg text-sm font-bold"
                  >
                    Siguiente →
                  </button>
                </div>
              </div>

              {/* Ficha Visual del Ternero */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-center">
                <div className="bg-slate-900/80 p-3 rounded-xl border border-slate-700">
                  <span className="text-xs text-slate-400 block font-semibold">CARAVANA</span>
                  <span className="text-3xl font-black text-amber-400">#{currentAnimal.caravana}</span>
                </div>
                <div className="bg-slate-900/80 p-3 rounded-xl border border-slate-700">
                  <span className="text-xs text-slate-400 block font-semibold">PESO ANTERIOR</span>
                  <span className="text-2xl font-bold text-white">{currentAnimal.pesoActual} kg</span>
                </div>
                <div className="bg-slate-900/80 p-3 rounded-xl border border-slate-700">
                  <span className="text-xs text-slate-400 block font-semibold">PESO ESPERADO</span>
                  <span className="text-2xl font-bold text-slate-300">{currentAnimal.pesoEsperado} kg</span>
                </div>
                <div className="bg-slate-900/80 p-3 rounded-xl border border-slate-700">
                  <span className="text-xs text-slate-400 block font-semibold">GDP ACTUAL</span>
                  <span className={`text-2xl font-bold ${currentAnimal.gdpReal >= 0.9 ? 'text-emerald-400' : 'text-rose-400'}`}>
                    {currentAnimal.gdpReal} kg/d
                  </span>
                </div>
              </div>
            </div>

            {/* Teclado Gigante y Pantalla de Kilos */}
            <div className="bg-slate-800 border border-slate-700 rounded-3xl p-6 shadow-2xl space-y-6">
              
              {/* Display de Lectura */}
              <div className="bg-slate-950 border-2 border-emerald-500 rounded-2xl p-6 text-center shadow-inner">
                <span className="text-xs font-bold text-slate-500 uppercase tracking-widest block mb-1">
                  INGRESO DE PESO ACTUAL (KG)
                </span>
                <div className="text-6xl font-black tracking-wider text-emerald-400 min-h-[72px] flex items-center justify-center">
                  {currentWeightInput ? `${currentWeightInput} kg` : <span className="text-slate-700 animate-pulse">000 kg</span>}
                </div>
              </div>

              {/* Pad Numérico de Alta Accesibilidad */}
              <div className="grid grid-cols-3 gap-3">
                {['1', '2', '3', '4', '5', '6', '7', '8', '9', 'C', '0', 'DEL'].map((btn) => (
                  <button
                    key={btn}
                    onClick={() => handleKeyClick(btn)}
                    className={`py-6 text-3xl font-black rounded-2xl transition-all active:scale-95 shadow-lg ${
                      btn === 'C'
                        ? 'bg-rose-900/60 hover:bg-rose-800 text-rose-300 border border-rose-700'
                        : btn === 'DEL'
                        ? 'bg-amber-900/60 hover:bg-amber-800 text-amber-300 border border-amber-700'
                        : 'bg-slate-700 hover:bg-slate-600 text-white border border-slate-600 active:bg-emerald-600'
                    }`}
                  >
                    {btn}
                  </button>
                ))}
              </div>

              {/* Botón Gigante GUARDAR & AVANZAR */}
              <button
                disabled={!currentWeightInput}
                onClick={handleSavePesada}
                className="w-full py-6 bg-emerald-500 hover:bg-emerald-400 disabled:opacity-20 text-slate-950 text-2xl font-black rounded-2xl shadow-xl shadow-emerald-500/20 active:scale-98 transition-all flex items-center justify-center space-x-3"
              >
                <span>GUARDAR Y PASAR AL SIGUIENTE ➔</span>
              </button>
            </div>
          </div>
        )}

        {/* ========================================================= */}
        {/* VISTA 2: DASHBOARD GENERAL & INTELIGENCIA ECONÓMICA */}
        {/* ========================================================= */}
        {activeTab === 'dashboard' && (
          <div className="space-y-8">
            
            {/* Tarjetas KPI */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <div className="bg-slate-800 border border-slate-700 p-5 rounded-2xl shadow-lg">
                <span className="text-xs text-slate-400 font-bold uppercase tracking-wider">RODEO EN PILOTO</span>
                <div className="text-3xl font-black text-white mt-1">{metrics.totalAnimals} terneros</div>
                <span className="text-xs text-emerald-400 font-medium mt-1 block">Lote #1 Feedlot</span>
              </div>

              <div className="bg-slate-800 border border-slate-700 p-5 rounded-2xl shadow-lg">
                <span className="text-xs text-slate-400 font-bold uppercase tracking-wider">PESO PROMEDIO</span>
                <div className="text-3xl font-black text-emerald-400 mt-1">{metrics.pesoPromedio} kg</div>
                <span className="text-xs text-slate-400 mt-1 block">Ganancia total: +{metrics.kilosTotalesGanados} kg</span>
              </div>

              <div className="bg-slate-800 border border-slate-700 p-5 rounded-2xl shadow-lg">
                <span className="text-xs text-slate-400 font-bold uppercase tracking-wider">GDP PROMEDIO</span>
                <div className="text-3xl font-black text-amber-400 mt-1">{metrics.gdpPromedio} kg/día</div>
                <span className="text-xs text-slate-400 mt-1 block">Objetivo: 1.00 kg/día</span>
              </div>

              <div className="bg-slate-800 border border-slate-700 p-5 rounded-2xl shadow-lg">
                <span className="text-xs text-slate-400 font-bold uppercase tracking-wider">DESVÍOS / ALERTAS</span>
                <div className="text-3xl font-black text-rose-400 mt-1">{metrics.alertasCount} animales</div>
                <span className="text-xs text-rose-300 mt-1 block font-semibold">Requieren revisión dieta</span>
              </div>
            </div>

            {/* Tabla de Control de Pesaje por Animal */}
            <div className="bg-slate-800 border border-slate-700 rounded-2xl p-6 shadow-xl space-y-4">
              <div className="flex justify-between items-center">
                <div>
                  <h3 className="text-lg font-bold text-white">Detalle Individual de Animales</h3>
                  <p className="text-xs text-slate-400">Comparativa de Peso Real vs. Esperado y Desvíos de GDP</p>
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm text-slate-300">
                  <thead className="bg-slate-900 text-slate-400 uppercase text-xs font-bold">
                    <tr>
                      <th className="p-3">Caravana</th>
                      <th className="p-3">Peso Inicial</th>
                      <th className="p-3">Peso Actual</th>
                      <th className="p-3">Peso Esperado</th>
                      <th className="p-3">GDP Real</th>
                      <th className="p-3">Estado Performance</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-700">
                    {animals.map((a) => (
                      <tr key={a.id} className="hover:bg-slate-750 transition-colors">
                        <td className="p-3 font-bold text-amber-400">#{a.caravana}</td>
                        <td className="p-3">{a.pesoInicial} kg</td>
                        <td className="p-3 font-bold text-white">{a.pesoActual} kg</td>
                        <td className="p-3 text-slate-400">{a.pesoEsperado} kg</td>
                        <td className={`p-3 font-bold ${a.gdpReal >= 0.9 ? 'text-emerald-400' : 'text-rose-400'}`}>
                          {a.gdpReal} kg/día
                        </td>
                        <td className="p-3">
                          <span
                            className={`px-3 py-1 rounded-full text-xs font-extrabold ${
                              a.estado === 'excelente'
                                ? 'bg-emerald-900/60 text-emerald-300 border border-emerald-700'
                                : a.estado === 'ok'
                                ? 'bg-blue-900/60 text-blue-300 border border-blue-700'
                                : a.estado === 'alerta'
                                ? 'bg-amber-900/60 text-amber-300 border border-amber-700'
                                : 'bg-rose-900/60 text-rose-300 border border-rose-700'
                            }`}
                          >
                            {a.estado.toUpperCase()}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

          </div>
        )}
      </main>
    </div>
  );
}
