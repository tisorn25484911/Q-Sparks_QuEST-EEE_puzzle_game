#!/bin/sh
# Compiles the manual and puts the PDF one level above latex/. Needs XeLaTeX and latexmk (TeX Live or MacTeX).
#
#   sh mannual/latex/build.sh
HERE=$(cd "$(dirname "$0")" && pwd); WORK=$(mktemp -d)
if (cd "$HERE" && latexmk -xelatex -interaction=nonstopmode -halt-on-error -outdir="$WORK" qsparks-manual.tex) >"$WORK/run.txt" 2>&1
then cp "$WORK/qsparks-manual.pdf" "$HERE/.." && rm -r "$WORK" && echo "ok   qsparks-manual.pdf"
else echo "FAIL, see $WORK/qsparks-manual.log"; exit 1; fi
