#!/usr/bin/env python3
"""Convertit le miroir OpenQuizzDB (https://github.com/Zeuh/OpenQuizzDB) en data/questions.json.
Usage : python3 tools/build_questions.py /chemin/vers/OpenQuizzDB/data"""
import glob, json, re, sys, os

src = sys.argv[1] if len(sys.argv) > 1 else "OpenQuizzDB/data"
# Questions qui n'ont de sens qu'avec les propositions affichées (QCM)
DEPEND = re.compile(r"\b(parmi|lequel|laquelle|lesquel(le)?s|intrus|propositions?|ci-dessous|ci-dessus|suivant(e|s|es)?)\b", re.I)
# Thèmes à exclure d'une animation tout public
EXCLUS = re.compile(r"playboy|érotis|sexe|sexualité|porn|libertin", re.I)
LEVELS = {"débutant": 1, "confirmé": 2, "expert": 3}

out, themes, skipped = [], 0, 0
for path in sorted(glob.glob(os.path.join(src, "openquizzdb_*.json"))):
    blob = open(path, "rb").read()
    try: raw = blob.decode("utf-8-sig")
    except UnicodeDecodeError: raw = blob.decode("cp1252", errors="replace")  # quelques fichiers sources sont en Windows-1252
    raw = re.sub(r'("difficulté"\s*:\s*)(\d+)\s*/\s*(\d+)', r'\1"\2/\3"', raw)  # JSON invalide à la source
    try:
        d = json.loads(raw, strict=False)
    except Exception as e:
        skipped += 1; print("ignoré :", path, e); continue
    theme = d.get("thème", "").strip()
    if EXCLUS.search(theme): continue
    themes += 1
    def walk(node, lvl="confirmé"):
        if isinstance(node, dict):
            for k, v in node.items(): yield from walk(v, k if k in LEVELS else lvl)
        elif isinstance(node, list):
            for q in node:
                if isinstance(q, dict) and "question" in q: yield lvl, q
                else: yield from walk(q, lvl)
    quizz = d.get("quizz", {})
    if isinstance(quizz, dict) and not set(quizz) & set(LEVELS):  # fichiers multilingues : on ne garde que le français
        quizz = quizz.get("fr", {})
    for lvl, q in walk(quizz):
        question, rep = (q.get("question") or "").strip(), str(q.get("réponse") or "").strip()
        if not question or not rep or DEPEND.search(question) or len(rep) > 60: continue
        out.append({"q": question, "a": rep, "n": (q.get("anecdote") or "").strip()[:260],
                    "d": LEVELS.get(lvl, 2), "t": theme})
json.dump(out, open("data/questions.json", "w", encoding="utf-8"), ensure_ascii=False, separators=(",", ":"))
print(f"{len(out)} questions, {themes} thèmes, {skipped} fichiers ignorés")
