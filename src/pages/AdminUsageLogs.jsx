import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { fetchUsageLogs } from '../api';
import LoadingScreen from '../components/LoadingScreen';
import { AdminIcon, ContactIcon, CenterIcon, RadiologyIcon, PathologyIcon, AppointmentIcon, DoctorIcon, ReferrerIcon, ReceptionistIcon, CreateIcon, EditIcon, DeleteIcon } from '../components/Icons';

// Stable stringify with sorted object keys so diffs are stable
function stableStringify(obj) {
  const seen = new WeakSet();
  function sortKeys(val) {
    if (val && typeof val === 'object' && !Array.isArray(val)) {
      const entries = Object.keys(val).sort().map(k => [k, sortKeys(val[k])]);
      return Object.fromEntries(entries);
    }
    if (Array.isArray(val)) return val.map(sortKeys);
    return val;
  }
  try {
    const v = sortKeys(obj);
    return JSON.stringify(v, null, 2);
  } catch (e) {
    // Fallback
    try { return JSON.stringify(obj); } catch (e2) { return String(obj); }
  }
}

// Simple LCS-based diff for arrays of lines. Returns array of { type: ' '|'+'|'-', line }
function computeLineDiff(aLines, bLines) {
  const n = aLines.length, m = bLines.length;
  const dp = Array(n+1).fill(null).map(() => Array(m+1).fill(0));
  for (let i = n-1; i >= 0; --i) {
    for (let j = m-1; j >= 0; --j) {
      if (aLines[i] === bLines[j]) dp[i][j] = 1 + dp[i+1][j+1];
      else dp[i][j] = Math.max(dp[i+1][j], dp[i][j+1]);
    }
  }
  const out = [];
  let i = 0, j = 0;
  while (i < n || j < m) {
    if (i < n && j < m && aLines[i] === bLines[j]) {
      out.push({ type: ' ', line: aLines[i] }); i++; j++;
    } else if (j < m && (i === n || dp[i][j+1] >= dp[i+1][j])) {
      out.push({ type: '+', line: bLines[j] }); j++;
    } else if (i < n) {
      out.push({ type: '-', line: aLines[i] }); i++;
    }
  }
  return out;
}

function unifiedDiffText(beforeObj, afterObj) {
  const beforeStr = beforeObj ? stableStringify(beforeObj) : '';
  const afterStr = afterObj ? stableStringify(afterObj) : '';
  const aLines = beforeStr.split('\n');
  const bLines = afterStr.split('\n');
  const diffs = computeLineDiff(aLines, bLines);
  return diffs;
}

export default function AdminUsageLogs(){
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(false);
  const [page, setPage] = useState(1);
  const [limit] = useState(50);
  const [total, setTotal] = useState(0);
  const [filters, setFilters] = useState({ entityTypes: ['Appointment','Doctor','Center','Receptionist','Referrer','RadiologyTest','PathologyTest'], actions: ['create','update','delete'] });
  // track expanded log entries; store a Set of ids
  const [expanded, setExpanded] = useState(() => new Set());

  async function load(){
    setLoading(true);
    try{
  const entityParam = (filters.entityTypes && filters.entityTypes.length) ? filters.entityTypes.join(',') : undefined;
  const actionParam = (filters.actions && filters.actions.length) ? filters.actions.join(',') : undefined;
  const res = await fetchUsageLogs({ page, limit, entityType: entityParam, action: actionParam });
      setLogs(res.logs || []);
      setTotal(res.total || 0);
    }catch(e){
      console.error(e);
    }finally{ setLoading(false); }
  }

  useEffect(() => { load(); }, [page, filters]);

  // pick a small icon component based on entity type
  function getIconFor(entityType) {
    if (!entityType) return ContactIcon;
    const t = String(entityType).toLowerCase();
    if (t.includes('center')) return CenterIcon;
    if (t.includes('radiology') || t.includes('radiologytest')) return RadiologyIcon;
    if (t.includes('pathology') || t.includes('pathologytest')) return PathologyIcon;
    if (t.includes('appointment')) return AppointmentIcon;
    if (t.includes('doctor')) return DoctorIcon;
    if (t.includes('receptionist')) return ReceptionistIcon;
    if (t.includes('referrer')) return ReferrerIcon;
    if (t.includes('patient')) return ContactIcon;
    return ContactIcon;
  }

  function getActionIcon(action) {
    if (!action) return null;
    const a = String(action).toLowerCase();
    if (a === 'create') return CreateIcon;
    if (a === 'update') return EditIcon;
    if (a === 'delete') return DeleteIcon;
    return null;
  }

  function getActionColor(action) {
    if (!action) return 'bg-gray-400';
    const a = String(action).toLowerCase();
    if (a === 'create') return 'bg-green-500';
    if (a === 'update') return 'bg-yellow-500';
    if (a === 'delete') return 'bg-red-500';
    return 'bg-gray-400';
  }

  function getItemBg(action) {
    if (!action) return 'bg-white border-gray-200';
    const a = String(action).toLowerCase();
    if (a === 'create') return 'bg-green-100 border-l-4 border-green-300';
    if (a === 'update') return 'bg-yellow-100 border-l-4 border-yellow-300';
    if (a === 'delete') return 'bg-red-100 border-l-4 border-red-300';
    return 'bg-white border-gray-200';
  }

  return (
    <div>
      <header className="bg-blue-600 text-white px-6 py-4 flex justify-between items-center">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-full bg-white/10 flex items-center justify-center">
            <AdminIcon className="w-5 h-5 text-white" />
          </div>
          <div>
            <h1 className="text-xl font-semibold">Usage Logs</h1>
            <div className="text-sm opacity-90">Append-only Audit Logs</div>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button
            className="btn bg-white text-blue-600 border"
            onClick={() => setExpanded(new Set(logs.map(l => l._id)))}
            disabled={logs.length === 0}
            title="Expand all"
          >
            Expand all
          </button>
          <button
            className="btn bg-white text-gray-600 border"
            onClick={() => setExpanded(new Set())}
            disabled={logs.length === 0}
            title="Collapse all"
          >
            Collapse all
          </button>
          <Link to="/admin" className="btn bg-white text-blue-600">Admin Panel</Link>
          <Link to="/" className="btn bg-white text-blue-600">Dashboard</Link>
        </div>
      </header>

      <main className="p-4 pb-28">
          <div className="mb-4 flex justify-between items-start gap-3">
            {/* Left: entity type checkboxes */}
            <div className="flex items-center gap-4 flex-wrap">
              <div className="text-sm md:text-base mr-2 flex items-center gap-2"><span className="font-medium">Entity</span></div>
              {[
                        { key: 'Appointment', label: 'Appointment', Icon: AppointmentIcon },
                          { key: 'Doctor', label: 'Doctor', Icon: DoctorIcon },
                          { key: 'Center', label: 'Center', Icon: CenterIcon },
                          { key: 'Receptionist', label: 'Receptionist', Icon: ReceptionistIcon },
                          { key: 'Referrer', label: 'Referrer', Icon: ReferrerIcon },
                          { key: 'RadiologyTest', label: 'Radiology', Icon: RadiologyIcon },
                          { key: 'PathologyTest', label: 'Pathology', Icon: PathologyIcon },
              ].map(opt => {
                const checked = (filters.entityTypes || []).includes(opt.key);
                return (
                  <label key={opt.key} className="inline-flex items-center gap-2 text-sm md:text-base">
                    <input type="checkbox" className="accent-blue-600" checked={checked} onChange={e => {
                      setFilters(f => {
                        const prev = new Set(f.entityTypes || []);
                        if (e.target.checked) prev.add(opt.key); else prev.delete(opt.key);
                        return { ...f, entityTypes: Array.from(prev) };
                      });
                    }} />
                    <opt.Icon className="text-blue-600" size={16} />
                    <span>{opt.label}</span>
                  </label>
                );
              })}
            </div>

            {/* Right: action checkboxes and total */}
            <div className="flex items-center gap-4">
              <div className="flex items-center gap-3">
                <div className="text-sm md:text-base mr-2 flex items-center gap-2"><span className="font-medium">Action</span></div>
                  {['create','update','delete'].map(act => {
                    const checked = (filters.actions || []).includes(act);
                    const ActionIcon = getActionIcon(act);
                    const iconColor = act === 'create' ? 'text-green-600' : (act === 'update' ? 'text-yellow-600' : 'text-red-600');
                    return (
                      <label key={act} className="inline-flex items-center gap-2 text-sm md:text-base">
                        <input type="checkbox" className="accent-blue-600" checked={checked} onChange={e => {
                          setFilters(f => {
                            const prev = new Set(f.actions || []);
                            if (e.target.checked) prev.add(act); else prev.delete(act);
                            return { ...f, actions: Array.from(prev) };
                          });
                        }} />
                        {ActionIcon ? <ActionIcon className={iconColor} size={16} /> : null}
                        <span>{act}</span>
                      </label>
                    );
                  })}
              </div>

              <div className="text-sm md:text-base">Total: {total}</div>
            </div>
          </div>

        {loading ? <LoadingScreen message="Loading logs…" /> : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {logs.length === 0 ? <div className="p-4 bg-white border rounded col-span-1 md:col-span-2">No logs</div> : logs.map(l => {
              const isExpanded = expanded.has(l._id);

              // helper to produce a compact one-line preview of object JSON
              const compactOneLine = (obj, maxLen = 300) => {
                if (!obj) return '';
                let s = stableStringify(obj);
                s = s.replace(/\s+/g, ' ');
                if (s.length > maxLen) s = s.slice(0, maxLen-3) + '...';
                return s;
              };

              const date = new Date(l.createdAt).toLocaleString();
              const actor = l.actor && (l.actor.name || l.actor.id || '') + (l.actor && l.actor.role ? ` (${l.actor.role})` : '');
              const id = String(l.entityId || '');
              const oneLineSummary = () => {
                // collapsed: actor (highlight) · entityType (badge) · entity id
                return (
                  <div className="min-w-0 flex items-center gap-2">
                    <span className="font-semibold text-gray-900 truncate">{actor}</span>
                    <span className="inline-block px-2 py-0.5 rounded bg-blue-100 text-blue-800 text-xs font-medium">{l.entityType}</span>
                    <span className="text-xs text-gray-600">{id}</span>
                  </div>
                );
              };

              const EntityIcon = getIconFor(l.entityType);

              const itemBg = getItemBg(l.action);
              return (
                <div key={l._id} className={`${itemBg} border border-gray-200 rounded p-1`}> 
                  {/* Collapsed header: single-line summary with icon; click or Enter/Space to toggle */}
                  <div
                    role="button"
                    tabIndex={0}
                    onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setExpanded(prev => { const s = new Set(prev); if (s.has(l._id)) s.delete(l._id); else s.add(l._id); return s; }); } }}
                    className="flex items-center justify-between gap-3 cursor-pointer px-3 py-2 hover:bg-gray-50 rounded"
                    onClick={() => setExpanded(prev => { const s = new Set(prev); if (s.has(l._id)) s.delete(l._id); else s.add(l._id); return s; })}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="relative">
                        <div className="flex-none w-10 h-10 rounded-md bg-blue-50 flex items-center justify-center">
                          <EntityIcon className="text-blue-600" size={18} />
                        </div>
                        {/* action badge */}
                        {(() => {
                          const ActionIcon = getActionIcon(l.action);
                          if (!ActionIcon) return null;
                          const color = getActionColor(l.action);
                          return (
                            <div className={`absolute -top-1 -right-1 w-5 h-5 rounded-full flex items-center justify-center text-white ${color}`}>
                              <ActionIcon size={12} />
                            </div>
                          );
                        })()}
                      </div>
                      <div className="text-sm text-gray-800 truncate min-w-0">{oneLineSummary()}</div>
                    </div>
                    <div className="flex items-center gap-3">
                      <div className="text-xs text-gray-500">{date}</div>
                      <div className="text-xs text-gray-500">{isExpanded ? '▾' : '▸'}</div>
                    </div>
                  </div>

                  {/* Expanded area: previous detailed layout + diff */}
                  {isExpanded && (
                    <div className="mt-3">
                          <div>
                            <div className="mt-2">
                              {/* show entity id and center/actor context in expanded view */}
                              <div className="mb-2 text-xs text-gray-700">
                                <span className="font-medium">Entity ID:</span> <span className="ml-2">{String(l.entityId || '—')}</span>
                              </div>
                              <div className="border p-2 bg-gray-50">
                            <pre className="text-xs max-h-80 overflow-auto whitespace-pre-wrap">
                              {(() => {
                                if (l.action === 'create') {
                                  const after = l.after ? JSON.stringify(l.after, null, 2).split('\n') : [];
                                  return after.map((ln, idx) => <div key={idx} className="text-green-700">+ {ln}</div>);
                                }
                                if (l.action === 'delete') {
                                  const before = l.before ? JSON.stringify(l.before, null, 2).split('\n') : [];
                                  return before.map((ln, idx) => <div key={idx} className="text-red-700">- {ln}</div>);
                                }
                                const diffs = unifiedDiffText(l.before, l.after);
                                return diffs.map((d, i) => {
                                  const cls = d.type === ' ' ? 'text-gray-700' : (d.type === '+' ? 'text-green-700' : 'text-red-700');
                                  return <div key={i} className={cls}>{d.type} {d.line}</div>;
                                });
                              })()}
                            </pre>
                          </div>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}

        {/* pagination placeholder moved to sticky footer */}
      </main>
      <footer className="sticky bottom-0 bg-white border-t p-3">
        <div className="max-w-[90vw] mx-auto flex justify-center">
          <div className="flex items-center gap-3">
            <button className="btn" onClick={() => setPage(p => Math.max(1, p-1))} disabled={page <= 1}>Prev</button>
            <div>Page {page}</div>
            <button className="btn" onClick={() => setPage(p => p+1)} disabled={logs.length < limit}>Next</button>
          </div>
        </div>
      </footer>
    </div>
  );
}
