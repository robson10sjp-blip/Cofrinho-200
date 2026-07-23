import { useMemo, useState } from 'react';
import { PiggyBank, Shuffle, CheckCircle2, RotateCcw, History, X, BarChart3, Download } from 'lucide-react';

const MAX_NUMBER = 200;
const GOAL = (MAX_NUMBER * (MAX_NUMBER + 1)) / 2;
const STORAGE_KEY = 'cofrinho-200-v2';
const today = () => new Date().toISOString().slice(0, 10);

function loadData() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}');
    return {
      deposits: Array.isArray(saved.deposits) ? saved.deposits : [],
      pending: Number.isInteger(saved.pending) ? saved.pending : null,
      lastDrawDate: saved.lastDrawDate || null,
    };
  } catch {
    return { deposits: [], pending: null, lastDrawDate: null };
  }
}

function money(value) {
  return value.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}

export default function App() {
  const initial = useMemo(loadData, []);
  const [deposits, setDeposits] = useState(initial.deposits);
  const [pending, setPending] = useState(initial.pending);
  const [lastDrawDate, setLastDrawDate] = useState(initial.lastDrawDate);
  const [showHistory, setShowHistory] = useState(false);
  const [showStats, setShowStats] = useState(false);
  const [message, setMessage] = useState('');

  const deposited = useMemo(() => new Set(deposits.map(d => d.number)), [deposits]);
  const total = useMemo(() => deposits.reduce((s, d) => s + d.number, 0), [deposits]);
  const remaining = GOAL - total;
  const progress = Math.min(100, total / GOAL * 100);
  const values = deposits.map(d => d.number);
  const average = deposits.length ? total / deposits.length : 0;
  const largest = values.length ? Math.max(...values) : 0;
  const smallest = values.length ? Math.min(...values) : 0;
  const canDraw = !lastDrawDate || lastDrawDate !== today();

  function save(nextDeposits, nextPending, nextDate) {
    setDeposits(nextDeposits);
    setPending(nextPending);
    setLastDrawDate(nextDate);
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ deposits: nextDeposits, pending: nextPending, lastDrawDate: nextDate }));
  }

  function drawNumber() {
    if (pending !== null) return setMessage('Confirme ou cancele o número atual.');
    if (!canDraw) return setMessage('Você já realizou o sorteio de hoje.');
    const available = Array.from({ length: MAX_NUMBER }, (_, i) => i + 1).filter(n => !deposited.has(n));
    if (!available.length) return setMessage('Parabéns! Você completou o desafio.');
    const selected = available[Math.floor(Math.random() * available.length)];
    save(deposits, selected, today());
    setMessage('');
  }

  function confirmDeposit() {
    if (pending === null) return;
    if (!window.confirm(`Confirmar depósito de ${money(pending)}?`)) return;
    const next = [{ number: pending, date: new Date().toISOString() }, ...deposits];
    save(next, null, lastDrawDate);
    setMessage(`Depósito de ${money(pending)} confirmado!`);
  }

  function cancelPending() {
    if (!window.confirm('Cancelar este sorteio?')) return;
    save(deposits, null, null);
    setMessage('Sorteio cancelado.');
  }

  function undoLast() {
    if (!deposits.length) return setMessage('Ainda não existe depósito para desfazer.');
    const [last, ...rest] = deposits;
    if (!window.confirm(`Desfazer o depósito de ${money(last.number)}?`)) return;
    save(rest, pending, null);
    setMessage(`Depósito de ${money(last.number)} desfeito.`);
  }

  function exportCsv() {
    if (!deposits.length) return setMessage('Ainda não existem depósitos para exportar.');
    const csv = 'Número,Valor,Data\n' + deposits.slice().reverse().map(d => `${d.number},${d.number},${new Date(d.date).toLocaleDateString('pt-BR')}`).join('\n');
    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = 'historico-cofrinho-200.csv';
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <main className="app-shell">
      <section className="hero-card">
        <div className="brand"><div className="brand-icon"><PiggyBank size={28}/></div><div><p className="eyebrow">DESAFIO DE ECONOMIA</p><h1>Cofrinho 200</h1></div></div>
        <div className="goal-row"><div><span>Guardado</span><strong>{money(total)}</strong></div><div className="goal-right"><span>Meta</span><strong>{money(GOAL)}</strong></div></div>
        <div className="progress-track"><div className="progress-fill" style={{ width: `${progress}%` }}/></div>
        <div className="progress-info"><span>{progress.toFixed(1)}% concluído</span><span>{deposits.length}/200 números</span></div>
      </section>

      <section className="draw-card">
        {pending === null ? <><p className="draw-label">{canDraw ? 'Pronto para economizar hoje?' : 'Sorteio de hoje já realizado'}</p><button className="primary-button" onClick={drawNumber} disabled={!canDraw}><Shuffle size={22}/>Sortear número</button></> : <><p className="draw-label">Número sorteado hoje</p><div className="draw-number">{pending}</div><p className="deposit-text">Deposite {money(pending)}</p><div className="button-grid"><button className="confirm-button" onClick={confirmDeposit}><CheckCircle2 size={21}/>Confirmar depósito</button><button className="secondary-button" onClick={cancelPending}><X size={20}/>Cancelar</button></div></>}
        {message && <p className="message">{message}</p>}
      </section>

      <section className="stats-grid"><article className="stat-card"><span>Falta guardar</span><strong>{money(remaining)}</strong></article><article className="stat-card"><span>Números restantes</span><strong>{MAX_NUMBER - deposits.length}</strong></article><article className="stat-card"><span>Média por depósito</span><strong>{money(average)}</strong></article><article className="stat-card"><span>Maior depósito</span><strong>{money(largest)}</strong></article></section>

      <section className="quick-actions"><button onClick={() => setShowStats(true)}><BarChart3 size={20}/>Estatísticas</button><button onClick={() => setShowHistory(true)}><History size={20}/>Histórico</button><button onClick={exportCsv}><Download size={20}/>Exportar</button></section>

      <section className="numbers-card"><div className="section-header"><div><p className="eyebrow">SEUS DEPÓSITOS</p><h2>Números de 1 a 200</h2></div><button className="icon-button" onClick={undoLast}><RotateCcw size={21}/></button></div><div className="numbers-grid">{Array.from({ length: MAX_NUMBER }, (_, i) => i + 1).map(number => <div key={number} className={`number-box ${deposited.has(number) ? 'done' : ''} ${pending === number ? 'pending' : ''}`}>{number}</div>)}</div></section>

      {showHistory && <div className="modal-backdrop" onClick={() => setShowHistory(false)}><section className="modal" onClick={e => e.stopPropagation()}><div className="section-header"><div><p className="eyebrow">HISTÓRICO</p><h2>Depósitos realizados</h2></div><button className="icon-button" onClick={() => setShowHistory(false)}><X size={21}/></button></div>{!deposits.length ? <p className="empty-state">Nenhum depósito confirmado.</p> : <div className="history-list">{deposits.map((d, i) => <div className="history-item" key={`${d.number}-${d.date}`}><div><strong>Depósito #{deposits.length - i}</strong><span>{new Date(d.date).toLocaleDateString('pt-BR')} às {new Date(d.date).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}</span></div><b>{money(d.number)}</b></div>)}</div>}</section></div>}

      {showStats && <div className="modal-backdrop" onClick={() => setShowStats(false)}><section className="modal" onClick={e => e.stopPropagation()}><div className="section-header"><div><p className="eyebrow">DESEMPENHO</p><h2>Estatísticas</h2></div><button className="icon-button" onClick={() => setShowStats(false)}><X size={21}/></button></div><div className="stats-modal-grid"><article><span>Total guardado</span><strong>{money(total)}</strong></article><article><span>Maior depósito</span><strong>{money(largest)}</strong></article><article><span>Menor depósito</span><strong>{money(smallest)}</strong></article><article><span>Média</span><strong>{money(average)}</strong></article><article><span>Depósitos</span><strong>{deposits.length}</strong></article><article><span>Progresso</span><strong>{progress.toFixed(1)}%</strong></article></div></section></div>}
    </main>
  );
}
