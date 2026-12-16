#!/usr/bin/env python3
"""Bibliothèque de la classe : complète Éditeur, Année d'édition et Pages de bibliotheque/catalogue.json à partir de l'ISBN
de chaque titre (Augustin, 15/12/2026). Sources, dans l'ordre : BnF (SRU, notice UNIMARC de l'édition), Open Library, Google Books.
Un champ déjà rempli n'est jamais écrasé. Usage : python3 outils/notices_catalogue.py [bibliotheque/catalogue.json]"""
import json, re, sys, time, urllib.parse, urllib.request
import xml.etree.ElementTree as ET

F = sys.argv[1] if len(sys.argv) > 1 else "bibliotheque/catalogue.json"
UA = {"User-Agent": "proflesage-bibliotheque/1.0"}

def get(url, tries=2):
    for k in range(tries):
        try:
            with urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=12) as r:
                return r.read()
        except Exception as e:
            err = e
            if "429" in str(e): break  # quota Google épuisé : inutile d'insister
            time.sleep(2)
    print("  échec", url[:90], err, file=sys.stderr); return None

def propre(s): return re.sub(r"\s+", " ", re.sub(r"^[\s\[]+|[\s\],;:/.]+$", "", s or "")).strip()
def annee(s): m = re.search(r"(1[89]\d\d|20\d\d)", s or ""); return m.group(1) if m else ""
def pages(s):
    m = re.search(r"(\d{2,4})\s*(?:p\b|pages)", s or "") or re.search(r"\b(\d{2,4})\b", s or "")
    return m.group(1) if m else ""

def bnf(isbn):
    q = urllib.parse.quote(f'bib.isbn all "{isbn}"')
    x = get(f"https://catalogue.bnf.fr/api/SRU?version=1.2&operation=searchRetrieve&query={q}&recordSchema=unimarcXchange&maximumRecords=3")
    if not x: return {}
    try: root = ET.fromstring(x)
    except ET.ParseError: return {}
    for rec in root.iter("{info:lc/xmlns/marcxchange-v2}record"):
        def sf(tag, code):
            for d in rec.iter("{info:lc/xmlns/marcxchange-v2}datafield"):
                if d.get("tag") == tag:
                    for s in d:
                        if s.get("code") == code and (s.text or "").strip(): return s.text
            return ""
        isbns = [re.sub(r"[^0-9X]", "", s.text or "") for d in rec.iter("{info:lc/xmlns/marcxchange-v2}datafield") if d.get("tag") == "010" for s in d if s.get("code") == "a"]
        if isbns and not any(i[-10:-1] == isbn[3:12] or i == isbn for i in isbns): continue
        return {"publisher": propre(sf("214", "c") or sf("210", "c")), "year": annee(sf("214", "d") or sf("210", "d") or sf("100", "a")[9:13]), "pages": pages(sf("215", "a"))}
    return {}

def openlib(isbn):
    x = get(f"https://openlibrary.org/api/books?bibkeys=ISBN:{isbn}&format=json&jscmd=data")
    r = (json.loads(x) if x else {}).get(f"ISBN:{isbn}") or {}
    return {"publisher": ", ".join(p.get("name", "") for p in r.get("publishers", [])), "year": annee(r.get("publish_date", "")), "pages": str(r.get("number_of_pages") or "")}

def google(isbn):
    x = get(f"https://www.googleapis.com/books/v1/volumes?q=isbn:{isbn}&projection=full&maxResults=5")
    for it in (json.loads(x) if x else {}).get("items", []):
        v = it.get("volumeInfo", {})
        if any(re.sub(r"[^0-9X]", "", i.get("identifier", "")) in (isbn, isbn[3:12]) or re.sub(r"[^0-9X]", "", i.get("identifier", ""))[:9] == isbn[3:12] for i in v.get("industryIdentifiers", [])):
            return {"publisher": v.get("publisher", ""), "year": annee(v.get("publishedDate", "")), "pages": str(v.get("pageCount") or "")}
    return {}

def editeur(p):
    vus, L = set(), []
    for x in (y.strip() for y in (p or "").split(",")):
        if x and x.lower() not in vus: vus.add(x.lower()); L.append(x[:1].upper() + x[1:])
    return ", ".join(L)

def ecrire(): json.dump(cat, open(F, "w", encoding="utf-8"), ensure_ascii=False, separators=(",", ":"))
cat = json.load(open(F, encoding="utf-8"))
debut = time.time()
stats = {"publisher": 0, "year": 0, "pages": 0}
for n, b in enumerate(cat, 1):
    if all(b.get(k) for k in stats) or not b.get("isbn"): continue
    for src in (bnf, openlib, google):
        if all(b.get(k) for k in stats): break
        try: d = src(b["isbn"])
        except Exception as e: print("  erreur", src.__name__, e, file=sys.stderr); d = {}
        for k in stats:
            if not b.get(k) and d.get(k): b[k] = d[k]; stats[k] += 1
        time.sleep(0.4)
    print(n, b["isbn"], b["title"][:40], "|", b.get("publisher", ""), b.get("year", ""), b.get("pages", ""), flush=True)
    if n % 10 == 0: ecrire()
    if time.time() - debut > 40 * 60: print("Temps écoulé : le reste au prochain passage."); break
for b in cat:
    if b.get("publisher"): b["publisher"] = editeur(b["publisher"])
ecrire()
print("Complétés :", stats, "· sans éditeur :", sum(1 for b in cat if not b.get("publisher")), "· sans année :", sum(1 for b in cat if not b.get("year")), "· sans pages :", sum(1 for b in cat if not b.get("pages")))
