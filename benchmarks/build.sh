#!/bin/sh
# Construye los cuatro motores de la suite en benchmarks/bin/.
# Uso: sh benchmarks/build.sh
set -e
cd "$(dirname "$0")"
mkdir -p bin
export PATH="$HOME/.cargo/bin:$PATH"

echo "== Brakvo (CLI Go desde cli/) =="
( cd ../cli && CGO_ENABLED=0 go build -trimpath -o ../benchmarks/bin/brakvo . )

for f in 00-arranque 01-fib 02-loop 03-strings 04-arrays 05-allocs 06-parse; do
  echo "== $f =="
  ./bin/brakvo compilar "$f.brakvo" -o "bin/b-$f" >/dev/null
  go build -o "bin/g-$f" "$f.go"
  rustc -O -o "bin/r-$f" "$f.rs"
done

echo "== verificando que las cuatro salidas coinciden =="
for f in 01-fib 02-loop 03-strings 04-arrays 05-allocs 06-parse; do
  a=$(./bin/brakvo ejecutar "$f.brakvo")
  b=$(./bin/b-$f)
  c=$(./bin/g-$f)
  d=$(./bin/r-$f)
  if [ "$a" = "$b" ] && [ "$a" = "$c" ] && [ "$a" = "$d" ]; then
    echo "  $f OK: $a"
  else
    echo "  $f DIFERENTE: int='$a' nat='$b' go='$c' rust='$d'"; exit 1
  fi
done
