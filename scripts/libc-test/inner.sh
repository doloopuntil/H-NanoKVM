set -eu
export DEBIAN_FRONTEND=noninteractive
apt-get update -qq >/dev/null
apt-get install -y -qq gcc-14-riscv64-linux-gnu binutils-riscv64-linux-gnu make curl ca-certificates patch xz-utils >/dev/null
ARCH=rv64imafdc_zicsr_zifencei
[ "$VARIANT" = thead ] && ARCH=${ARCH}_xtheadba_xtheadbb_xtheadbs_xtheadcondmov_xtheadmemidx_xtheadmempair_xtheadmac
O=/out/$VARIANT
mkdir -p $O
CC=riscv64-linux-gnu-gcc-14
cd /tmp
curl -fsSLO http://musl.libc.org/releases/musl-1.2.6.tar.gz
grep '^sha256.*musl-1.2.6.tar.gz$' /brmusl/musl.hash | sed 's/^sha256  //' | awk '{print $1"  "$2}' | sha256sum -c -
tar xf musl-1.2.6.tar.gz
cd musl-1.2.6
for p in /brmusl/*.patch; do patch -p1 -s < "$p"; done
./configure --target=riscv64-linux-musl --prefix=/usr --libdir=/lib --enable-static --enable-shared \
	CROSS_COMPILE=riscv64-linux-gnu- CC=$CC CFLAGS="-O2 -pipe -march=$ARCH -mabi=lp64d -fno-lto" >/dev/null
make -j"$(nproc)" >/dev/null
rm -rf $O/sysroot && make DESTDIR=$O/sysroot install-libs install-headers >/dev/null
sh tools/musl-gcc.specs.sh $O/sysroot/usr/include $O/sysroot/lib /lib/ld-musl-riscv64.so.1 > $O/musl.specs
# Same specs, path as seen from the build container.
cd /tmp && rm -rf lct && cp -r /lct lct && cd lct
cat > config.mak <<EOC
CC = $CC -specs $O/musl.specs -march=$ARCH -mabi=lp64d
AR = riscv64-linux-gnu-ar
RANLIB = riscv64-linux-gnu-ranlib
CFLAGS += -pipe -std=c99 -D_POSIX_C_SOURCE=200809L -Wall -Wno-unused-function -Wno-missing-braces -Wno-unused -Wno-overflow
CFLAGS += -Wno-unknown-pragmas -fno-builtin -frounding-math -O0
LDLIBS += -lpthread -lm -lrt
EOC
BINS=$(make -s debug | sed -n 's/^BINS //p')
LIBS=$(make -s debug | sed -n 's/^LIBS //p')
make -k -j"$(nproc)" $BINS $LIBS >/tmp/build.log 2>&1 || true
cp /tmp/build.log $O/build.log
rm -rf $O/tests && mkdir $O/tests && cp -r src $O/tests/src
tail -5 /tmp/build.log
echo "built: $(find $O/tests -name '*.exe' | wc -l) executables"
git -C /lct log -1 --format=%H 2>/dev/null || true
