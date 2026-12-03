"""Read the fund range from js/fund_data.js, the single source of fund facts, so the Python tools don't keep their
own copies of ISINs, names and published ratings.

    from fund_master import load_funds
    funds = load_funds()          # [{'id', 'arfId', 'cat', 'stdPrsa', 'esma', 'isin', 'name', 'fmc', 'gtee'}, ...]

Each record in FUND_LIST must keep its first line in the form
    { id:'cash', arfId:'cash', cat:'cbb', stdPrsa:true, esma:1, isin:'LU2575878199',
"""
import os
import re

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
FUND_DATA = os.path.join(ROOT, 'js', 'fund_data.js')

_HEAD = re.compile(r"\{\s*id:'(?P<id>\w+)',\s*arfId:'(?P<arfId>\w+)',\s*cat:'(?P<cat>\w+)',\s*"
                   r"stdPrsa:(?P<stdPrsa>true|false),\s*esma:(?P<esma>\d),\s*isin:'(?P<isin>\w+)',")
_FIELD = {'name': re.compile(r"\bname:'((?:[^'\\]|\\.)*)'"),
          'fmc': re.compile(r"\bfmc:\s*([\d.]+)"),
          'gtee': re.compile(r"\bgtee:\s*([\d.]+)")}


def load_funds(path=FUND_DATA):
    src = open(path, encoding='utf-8').read()
    body = src[src.index('var FUND_LIST = ['):]
    body = body[:body.index('\n];')]
    heads = list(_HEAD.finditer(body))
    if not heads:
        raise SystemExit(f'No fund records found in {path} - has the record format changed?')
    funds = []
    for i, m in enumerate(heads):
        rec = body[m.start():heads[i + 1].start() if i + 1 < len(heads) else len(body)]
        f = m.groupdict()
        f['esma'], f['stdPrsa'] = int(f['esma']), f['stdPrsa'] == 'true'
        for k, rx in _FIELD.items():
            v = rx.search(rec)
            if not v:
                raise SystemExit(f'Fund {f["id"]} in {path} has no {k}')
            f[k] = v.group(1).replace("\\'", "'") if k == 'name' else float(v.group(1))
        funds.append(f)
    if body.count('{ id:') != len(funds):
        raise SystemExit(f'{path}: {body.count("{ id:")} records but only {len(funds)} parsed - check the first line of each')
    return funds


if __name__ == '__main__':
    for f in load_funds():
        print(f)
