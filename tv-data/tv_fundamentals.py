"""Vingt ans de chiffres annuels TradingView que l'adresse « scanner » ne donne pas : OCF par action, actif net par action,
EV/EBITDA, P/B, P/OCF (2026-12-22). Même connexion publique que tv_history.py (websocket), une seule entreprise à la fois.
Appelé par le serveur local (GET /api/tv/fundamentals?symbol=). Copie sur disque gardée 24 h ; si TradingView ne répond pas, la
dernière copie est rendue avec "stale": true et sa date. Indice 0 = exercice le plus récent (fiscal_period_fy_h donne les années).
  python tv_fundamentals.py --symbol EURONEXT:TTE --cache <dossier>
"""
import argparse, json, os, random, re, string, sys, time
try:
    import websocket
except ImportError:
    print(json.dumps({"ok": False, "error": "module Python websocket-client manquant (pip install websocket-client)"}))
    sys.exit(0)

SYM_RE = re.compile(r'^[A-Za-z0-9_.!&-]{1,24}:[A-Za-z0-9_.!&-]{1,24}$')
FIELDS = ['fiscal_period_fy_h', 'operating_cash_flow_per_share_fy_h', 'price_cash_flow_fy_h', 'free_cash_flow_per_share_fy_h',
          'book_value_per_share_fy_h', 'price_book_fy_h', 'ebitda_per_share_fy_h', 'enterprise_value_ebitda_fy_h',
          'earnings_per_share_diluted_fy_h', 'price_earnings_fy_h', 'price_close_fy_h']


def _msg(m, p):
    s = json.dumps({"m": m, "p": p}, separators=(',', ':'))
    return "~m~%d~m~%s" % (len(s), s)


def read(sym, timeout=12):
    ws = websocket.create_connection("wss://data.tradingview.com/socket.io/websocket", header=["Origin: https://www.tradingview.com"], timeout=timeout)
    try:
        q = "qs_" + ''.join(random.choices(string.ascii_lowercase, k=12))
        for m, p in (("set_auth_token", ["unauthorized_user_token"]), ("quote_create_session", [q]), ("quote_add_symbols", [q, sym])):
            ws.send(_msg(m, p))
        got, t0 = {}, time.time()
        while time.time() - t0 < timeout:
            for part in re.split(r"~m~\d+~m~", ws.recv()):
                if part.startswith('~h~'):
                    ws.send("~m~%d~m~%s" % (len(part), part))
                    continue
                try:
                    j = json.loads(part)
                except ValueError:
                    continue
                if j.get('m') == 'qsd':
                    d = j['p'][1]
                    if d.get('s') == 'error':
                        raise RuntimeError('symbole inconnu de TradingView')
                    got.update(d.get('v') or {})
                elif j.get('m') == 'quote_completed':
                    t0 = min(t0, time.time() - timeout + 0.5)   # tout est arrivé : une demi-seconde de marge, pas plus
                elif j.get('m') in ('critical_error', 'protocol_error'):
                    raise RuntimeError(j['m'])
            if all(k in got for k in FIELDS):
                break
        return got
    except websocket.WebSocketTimeoutException:
        if got:
            return got
        raise RuntimeError('délai dépassé')
    finally:
        ws.close()


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--symbol', required=True)
    ap.add_argument('--cache', default='')
    ap.add_argument('--ttl', type=int, default=86400)
    a = ap.parse_args()
    if not SYM_RE.match(a.symbol):
        print(json.dumps({"ok": False, "error": "symbole invalide"}))
        return
    path = os.path.join(a.cache, re.sub(r'[^A-Za-z0-9_.-]', '_', a.symbol) + '-comptes.json') if a.cache else None
    old = None
    if path and os.path.exists(path):
        try:
            old = json.load(open(path, encoding='utf-8'))
        except Exception:
            old = None
    if old and time.time() - old['ts'] < a.ttl:
        print(json.dumps({"ok": True, "ts": old['ts'], "data": old['data']}))
        return
    err = None
    for i in range(2):
        try:
            g = read(a.symbol)
            d = {k: g.get(k) for k in FIELDS}
            if not isinstance(d['fiscal_period_fy_h'], list):
                raise RuntimeError('TradingView ne publie pas de comptes annuels pour ce symbole')
            d['currency'] = g.get('currency') or g.get('currency_code') or g.get('fundamental_currency_code')
            ts = time.time()
            if path:
                os.makedirs(a.cache, exist_ok=True)
                json.dump({"ts": ts, "data": d}, open(path, 'w', encoding='utf-8'))
            print(json.dumps({"ok": True, "ts": ts, "data": d}))
            return
        except Exception as e:
            err = str(e)[:160]
            if 'symbol' in err or 'publie' in err:
                break
            time.sleep(1)
    if old:
        print(json.dumps({"ok": True, "stale": True, "ts": old['ts'], "data": old['data'], "error": err}))
    else:
        print(json.dumps({"ok": False, "error": err}))


if __name__ == '__main__':
    main()
