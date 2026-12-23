#!/bin/sh
# Compile every LaTeX paper at the same time and put each PDF where people look for it, one level above its latex/ folder.
# Needs XeLaTeX and latexmk (TeX Live or MacTeX), Python 3 and Node. Leaves nothing else behind.
#
#   sh developer/behind-the-scenes/tools/build_papers.sh
TOOLS=$(cd "$(dirname "$0")" && pwd); TOP=$(cd "$TOOLS/../../.." && pwd); GAME="$TOOLS/../games/marble-gate"; WORK=$(mktemp -d)
python3 "$TOOLS/make_signs.py" && node "$TOOLS/make_molecules.cjs" && node "$GAME/docs/manual/hint_tables.cjs" || exit 1

paper() {   # paper <source.tex> <folder for the PDF>
  name=$(basename "$1" .tex); out="$WORK/$name"; mkdir -p "$out"
  if (cd "$(dirname "$1")" && latexmk -xelatex -interaction=nonstopmode -halt-on-error -outdir="$out" "$name.tex") >"$out/run.txt" 2>&1
  then cp "$out/$name.pdf" "$2/" && echo "ok   $name.pdf"
  else echo "FAIL $name, see $out/$name.log (or run.txt beside it)"; return 1; fi
}

pids=""; fail=0
for tex in "$TOP"/players/*/latex/*.tex "$TOP"/organiser/*/latex/*.tex; do paper "$tex" "$(dirname "$tex")/.." & pids="$pids $!"; done
paper "$GAME/docs/manual/marble-gate-coordinator-manual.tex" "$TOP/organiser/manual" & pids="$pids $!"
for p in $pids; do wait "$p" || fail=1; done
[ $fail = 0 ] && rm -r "$WORK"
exit $fail
