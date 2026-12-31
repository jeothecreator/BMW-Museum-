import { useEffect, useMemo } from 'react';
import { useSearchParams } from 'react-router-dom';
import { DRIVE, FUEL, LAYOUT, VEHICLES, type Vehicle } from '../data/vehicles';
import { useStage } from '../state/stage';
import { Foot, Go, Icon, useTitle } from '../ui/parts';
import { Card } from './Vehicle';

const uniq = (f: (v: Vehicle) => string | null) => [...new Set(VEHICLES.map(f).filter(Boolean) as string[])];
const PACES = ['Very fast', 'Fast', 'Brisk', 'Gentle', 'Unrated'];
const PACE: Record<string, string> = { 'Very fast': 'Under 4.6 s to 100', Fast: '4.6 to 6.5 s', Brisk: '6.6 to 9.9 s', Gentle: '10 s and over', Unrated: 'No time on record' };
const FILTERS: { key: string; label: string; of: (v: Vehicle) => string | null; opts: [string, string][] }[] = [
  { key: 'series', label: 'Series', of: (v) => v.series, opts: uniq((v) => v.series).sort((a, b) => a.localeCompare(b, 'en', { numeric: true })).map((q) => [q, q]) },
  { key: 'era', label: 'Period', of: (v) => v.era, opts: uniq((v) => v.era).map((q) => [q, q]) },
  { key: 'body', label: 'Body', of: (v) => v.body, opts: uniq((v) => v.body).sort().map((q) => [q, q]) },
  { key: 'layout', label: 'Engine', of: (v) => v.layout, opts: Object.entries(LAYOUT) },
  { key: 'fuel', label: 'Energy', of: (v) => v.fuel, opts: Object.entries(FUEL) },
  { key: 'drive', label: 'Drive', of: (v) => v.drive, opts: Object.entries(DRIVE) },
  { key: 'pace', label: 'Performance', of: (v) => v.pace, opts: PACES.map((p) => [p, PACE[p]]) },
];
const SORTS: Record<string, [string, (v: Vehicle) => number | string | null, 1 | -1]> = {
  year: ['Oldest first', (v) => v.from, 1], '-year': ['Newest first', (v) => v.from, -1], name: ['Name', (v) => v.name, 1],
  ps: ['Most power', (v) => v.ps, -1], nm: ['Most torque', (v) => v.nm, -1], t100: ['Quickest to 100 km/h', (v) => v.t100, 1], vmax: ['Highest top speed', (v) => v.vmax, -1], kg: ['Lightest', (v) => v.kg, 1],
};
const GROUPS: Record<string, [string, (v: Vehicle) => string]> = {
  era: ['Period', (v) => v.era], series: ['Series', (v) => v.series], gen: ['Generation', (v) => (v.gen ? `${v.series} ${v.gen}` : v.series)], year: ['Model year', (v) => String(v.from)],
  body: ['Body', (v) => v.body], layout: ['Engine', (v) => LAYOUT[v.layout]], pace: ['Performance', (v) => PACE[v.pace]], none: ['No groups', () => ''],
};

export default function Collection() {
  useTitle('Collection');
  useEffect(() => useStage.getState().enter('none'), []);
  const [sp, setSp] = useSearchParams();
  const get = (k: string) => {
    // an address someone mistyped should not hide every car
    const x = sp.get(k) ?? '', f = FILTERS.find((o) => o.key === k);
    return f && !f.opts.some(([o]) => o === x) ? '' : x;
  };
  const put = (k: string, v: string) =>
    setSp((p) => {
      if (v) p.set(k, v);
      else p.delete(k);
      return p;
    }, { replace: true, preventScrollReset: true });
  const q = get('q').trim().toLowerCase(), only = get('model') === '1', drawn = get('look') === 'drawings', sort = SORTS[get('sort')] ? get('sort') : 'year', by = GROUPS[get('by')] ? get('by') : 'era';
  const picks = get('pick') ? get('pick').split(',') : [];

  const list = useMemo(() => {
    const words = q.split(/\s+/).filter(Boolean);
    const [, val, dir] = SORTS[sort];
    return VEHICLES.filter((v) => {
      if (only && !v.model) return false;
      for (const f of FILTERS) if (get(f.key) && f.of(v) !== get(f.key)) return false;
      const text = `${v.full} ${v.gen ?? ''} ${v.series} ${v.body} ${v.engine ?? ''} ${LAYOUT[v.layout]} ${FUEL[v.fuel]}`.toLowerCase();
      return words.every((w) => text.includes(w) || (/^(19|20)\d\d$/.test(w) && +w >= v.from && +w <= (v.to ?? 2026)));
    }).sort((a, b) => {
      const x = val(a), y = val(b);
      if (x === null || y === null) return x === y ? 0 : x === null ? 1 : -1;
      return (typeof x === 'string' ? x.localeCompare(y as string, 'en', { numeric: true }) : x - (y as number)) * dir || a.from - b.from;
    });
  }, [q, only, sort, sp]);
  const sections = useMemo(() => {
    const m = new Map<string, Vehicle[]>();
    for (const v of list) {
      const k = GROUPS[by][1](v);
      if (!m.has(k)) m.set(k, []);
      m.get(k)!.push(v);
    }
    return [...m];
  }, [list, by]);
  const used = FILTERS.some((f) => get(f.key)) || q || only;
  const toggle = (id: string) => put('pick', (picks.includes(id) ? picks.filter((p) => p !== id) : [...picks, id].slice(-4)).join(','));

  return (
    <>
      <main className="page solid collection">
        <header className="wrap">
          <h1 className="title">The collection</h1>
          <p className="lede">{VEHICLES.length} cars from 1929 to 2026. Seventeen of them can be opened in 3D.</p>
        </header>
        <div className="tools">
          <div className="wrap">
            <label className="sr" htmlFor="q">Search</label>
            <input id="q" type="search" placeholder="Search by name, code, engine or year" value={get('q')} onChange={(e) => put('q', e.target.value)} />
            <label className="check"><input type="checkbox" checked={only} onChange={(e) => put('model', e.target.checked ? '1' : '')} /><span>3D models only</span></label>
            <label className="check"><input type="checkbox" checked={drawn} onChange={(e) => put('look', e.target.checked ? 'drawings' : '')} /><span>Side views to scale</span></label>
            <details className="more" open={innerWidth > 860 || undefined}>
              <summary><Icon n="plus" />Filter and sort</summary>
              <div>
                {FILTERS.map((f) => (
                  <label key={f.key}><span>{f.label}</span>
                    <select value={get(f.key)} onChange={(e) => put(f.key, e.target.value)}>
                      <option value="">All</option>
                      {f.opts.filter(([k]) => VEHICLES.some((v) => f.of(v) === k)).map(([k, t]) => <option key={k} value={k}>{t}</option>)}
                    </select>
                  </label>
                ))}
                <label><span>Sort</span>
                  <select value={sort} onChange={(e) => put('sort', e.target.value === 'year' ? '' : e.target.value)}>{Object.entries(SORTS).map(([k, [t]]) => <option key={k} value={k}>{t}</option>)}</select>
                </label>
                <label><span>Group by</span>
                  <select value={by} onChange={(e) => put('by', e.target.value === 'era' ? '' : e.target.value)}>{Object.entries(GROUPS).map(([k, [t]]) => <option key={k} value={k}>{t}</option>)}</select>
                </label>
              </div>
            </details>
            <p className="count" aria-live="polite"><span className="num">{list.length} {list.length === 1 ? 'car' : 'cars'}</span>{used && <button type="button" className="link" onClick={() => setSp(picks.length ? { pick: picks.join(',') } : {}, { replace: true, preventScrollReset: true })}>Clear filters</button>}</p>
          </div>
        </div>
        <div className="wrap results">
          {sections.map(([k, vs]) => (
            <section key={k}>
              {k && <h2 className="head">{k}</h2>}
              <ul className="cards">
                {vs.map((v) => (
                  <Card key={v.id} v={v} photo={!drawn}>
                    <button type="button" className="pick" aria-pressed={picks.includes(v.id)} aria-label={`Compare ${v.full}`} onClick={() => toggle(v.id)}>{picks.includes(v.id) ? 'Picked' : 'Compare'}</button>
                  </Card>
                ))}
              </ul>
            </section>
          ))}
          {!list.length && <p className="lede none">No car matches all of that. Remove a filter, or search for a chassis code such as E46.</p>}
        </div>
        {picks.length > 0 && (
          <div className="tray">
            <span>{picks.length === 1 ? 'One car picked. Add another to compare.' : `${picks.length} cars picked`}</span>
            <button type="button" className="link" onClick={() => put('pick', '')}>Clear</button>
            <Go className="btn" to={`/compare?ids=${picks.join(',')}`}>Compare</Go>
          </div>
        )}
      </main>
      <Foot />
    </>
  );
}
