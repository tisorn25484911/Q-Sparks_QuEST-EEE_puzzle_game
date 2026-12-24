#!/bin/sh
# Compile every LaTeX paper at the same time and put each PDF where people look for it, one level above its latex/ folder.
# Needs XeLaTeX and latexmk (TeX Live or MacTeX) and Node. Leaves nothing else behind.
# The props are not made here. The game prints them itself, see tests/inspector.py in the game's folder.
#
#   sh developer/behind-the-scenes/tools/build_papers.sh
TOOLS=$(cd "$(dirname "$0")" && pwd); TOP=$(cd "$TOOLS/../../.." && pwd); WORK=$(mktemp -d)
node "$TOOLS/make_atlas.cjs" || exit 1      # the atlas of the gases, drawn from the game's own numbers

paper() {   # paper <source.tex> <folder for the PDF>
  name=$(basename "$1" .tex); out="$WORK/$name"; mkdir -p "$out"
  if (cd "$(dirname "$1")" && latexmk -xelatex -interaction=nonstopmode -halt-on-error -outdir="$out" "$name.tex") >"$out/run.txt" 2>&1
  then cp "$out/$name.pdf" "$2/" && echo "ok   $name.pdf"
  else echo "FAIL $name, see $out/$name.log (or run.txt beside it)"; return 1; fi
}

pids=""; fail=0
for tex in "$TOP"/players/*/latex/*.tex "$TOP"/organiser/*/latex/*.tex; do paper "$tex" "$(dirname "$tex")/.." & pids="$pids $!"; done
for p in $pids; do wait "$p" || fail=1; done
[ $fail = 0 ] && rm -r "$WORK"
exit $fail
