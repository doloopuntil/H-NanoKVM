#!/bin/sh
# Run libc-test's dynamic binaries (STATIC=1: the static ones too, STATIC=only: just those).
# Prints failures and a total.
cd "$(dirname "$0")"
pass=0
fail=0
for e in $(find src -name '*.exe' | sort); do
	case $e in
	src/common/runtest.exe) continue ;;
	*-static.exe) [ "${STATIC:-0}" = 0 ] && continue ;;
	*) [ "${STATIC:-0}" = only ] && continue ;;
	esac
	out=$(./src/common/runtest.exe -w '' "$e" 2>&1)
	rc=$?
	if [ $rc -eq 0 ] && ! echo "$out" | grep -q FAIL; then
		pass=$((pass + 1))
	else
		fail=$((fail + 1))
		echo "FAIL $e (rc=$rc)"
		echo "$out" | head -5
	fi
done
echo "libc-test: $pass passed, $fail failed"
