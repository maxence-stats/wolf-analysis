"""Prépare pour le site public (lecture seule, sans serveur local) les données TradingView de l'onglet Analyse :
  - data/public/prices/<SYMBOLE>.json : clôtures HEBDOMADAIRES depuis 2006 (dernier cours de chaque semaine) ;
  - data/public/logos.json : { "EXCHANGE:TICKER": "https://s3-symbol-logo.tradingview.com/<logoid>--big.svg" }.
Appelé par le serveur local (static-server.ps1, /api/publish/go) au clic sur « 🌐 Publier en ligne ».
Usage : python publish_prices.py --symbols EURONEXT:TTE,NASDAQ:MSFT --out <dossier data/public> [--cache <dossier>]
Sortie : une ligne JSON {"ok":true,"prices":N,"logos":M,"errors":{...}}.
"""
import argparse, json, os, re, subprocess, sys, urllib.request, datetime as dt

HERE = os.path.dirname(os.path.abspath(__file__))


def safe(sym):
    return re.sub(r'[^A-Za-z0-9_.-]', '_', sym)


def logoid(sym):
    url = 'https://scanner.tradingview.com/symbol?symbol=' + urllib.parse.quote(sym) + '&fields=logoid&no_404=true'
    req = urllib.request.Request(url, headers={'User-Agent': 'Mozilla/5.0'})
    with urllib.request.urlopen(req, timeout=10) as r:
        d = json.loads(r.read().decode('utf-8') or '{}')
    return d.get('logoid')


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--symbols', default='')
    ap.add_argument('--symbols-file', default='')   # longue liste (envoi automatique vers le téléphone, 2026-12-19)
    ap.add_argument('--no-logos', action='store_true')
    ap.add_argument('--out', required=True)
    ap.add_argument('--cache', default='')
    a = ap.parse_args()
    raw = a.symbols
    if a.symbols_file:
        with open(a.symbols_file, encoding='utf-8') as f:
            raw = f.read().replace('\n', ',')
    syms = list(dict.fromkeys(s.strip() for s in raw.split(',') if re.match(r'^[A-Za-z0-9_.!&-]{1,24}:[A-Za-z0-9_.!&-]{1,24}$', s.strip())))
    pdir = os.path.join(a.out, 'prices')
    os.makedirs(pdir, exist_ok=True)
    data, errors = {}, {}
    for i in range(0, len(syms), 120):   # par paquets : une liste de 1 000 titres dépasserait le délai d'un seul appel
        cmd = [sys.executable, os.path.join(HERE, 'tv_history.py'), '--symbols', ','.join(syms[i:i + 120]), '--from', '2006-01-01', '--ttl', '43200', '--adjust', 'splits']
        if a.cache:
            cmd += ['--cache', a.cache]
        try:
            out = subprocess.run(cmd, capture_output=True, text=True, encoding='utf-8', timeout=900).stdout.strip()
        except Exception as e:
            out = ''
            errors['_%d' % i] = str(e)[:80]
        j = json.loads(out) if out.startswith('{') else {'ok': False, 'data': {}, 'errors': {'_%d' % i: 'historique indisponible'}}
        errors.update(j.get('errors') or {})
        data.update(j.get('data') or {})
    n = 0
    for sym, d in data.items():
        weeks = {}
        for ts, close in d.get('bars') or []:
            if close is None:
                continue
            day = dt.datetime.fromtimestamp(int(ts), dt.timezone.utc).date()
            y, w, _ = day.isocalendar()
            weeks[(y, w)] = [int(ts), round(float(close), 4)]
        pts = [weeks[k] for k in sorted(weeks)]
        if len(pts) < 10:
            continue
        with open(os.path.join(pdir, safe(sym) + '.json'), 'w', encoding='utf-8') as f:
            json.dump({'symbol': sym, 'ccy': d.get('ccy'), 'name': d.get('name'), 'w': pts}, f, separators=(',', ':'))
        n += 1
    logos_path = os.path.join(a.out, 'logos.json')
    try:
        with open(logos_path, encoding='utf-8') as f:
            logos = json.load(f)
    except Exception:
        logos = {}
    for sym in ([] if a.no_logos else syms):
        if sym in logos:
            continue
        try:
            lid = logoid(sym)
            if lid:
                logos[sym] = 'https://s3-symbol-logo.tradingview.com/' + lid + '--big.svg'
        except Exception as e:
            errors[sym + ' (logo)'] = str(e)[:80]
    with open(logos_path, 'w', encoding='utf-8') as f:
        json.dump(logos, f, separators=(',', ':'))
    print(json.dumps({'ok': True, 'prices': n, 'logos': len(logos), 'errors': errors}, separators=(',', ':')))


if __name__ == '__main__':
    import urllib.parse
    main()
