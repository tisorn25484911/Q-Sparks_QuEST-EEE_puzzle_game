#!/bin/sh
# Compile every LaTeX paper at the same time and put each PDF where people look for it, one level above its latex/ folder.
# Needs XeLaTeX and latexmk (TeX Live or MacTeX) and Node. Leaves nothing else behind.
# The words and the drawings are taken from the game first, so a paper can never say something else than the screen.
#
#   sh developer/behind-the-scenes/tools/build_papers.sh
#   sh developer/behind-the-scenes/tools/build_papers.sh stage-sheets manual    only the papers in these folders
TOOLS=$(cd "$(dirname "$0")" && pwd); TOP=$(cd "$TOOLS/../../.." && pwd); WORK=$(mktemp -d)
node "$TOOLS/make_figures.cjs" || exit 1      # her words, the drawings and every reading, from the game's own files

paper() {   # paper <source.tex> <folder for the PDF>
  name=$(basename "$1" .tex); out="$WORK/$name"; mkdir -p "$out"
  if (cd "$(dirname "$1")" && latexmk -xelatex -interaction=nonstopmode -halt-on-error -outdir="$out" "$name.tex") >"$out/run.txt" 2>&1
  then cp "$out/$name.pdf" "$2/" && echo "ok   $name.pdf"
  else echo "FAIL $name, see $out/$name.log (or run.txt beside it)"; return 1; fi
}

pids=""; fail=0
for tex in "$TOP"/players/*/latex/*.tex "$TOP"/organiser/*/latex/*.tex; do
  [ -f "$tex" ] || continue
  if [ $# -gt 0 ]; then folder=$(basename "$(dirname "$(dirname "$tex")")"); case " $* " in *" $folder "*) ;; *) continue ;; esac; fi
  paper "$tex" "$(dirname "$tex")/.." & pids="$pids $!"
done
for p in $pids; do wait "$p" || fail=1; done
[ $fail = 0 ] && rm -r "$WORK"
exit $fail
