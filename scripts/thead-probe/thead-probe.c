/* One instruction per extension, each in its own process: reports SIGILL or a wrong result. */
#define XT(ext, ins) ".option push\n.option arch, +" ext "\n" ins "\n.option pop\n"

typedef unsigned long u64;
typedef long s64;

static long sys(long n, long a, long b, long c, long d)
{
	register long a7 __asm__("a7") = n;
	register long a0 __asm__("a0") = a;
	register long a1 __asm__("a1") = b;
	register long a2 __asm__("a2") = c;
	register long a3 __asm__("a3") = d;
	__asm__ volatile("ecall" : "+r"(a0) : "r"(a7), "r"(a1), "r"(a2), "r"(a3) : "memory");
	return a0;
}

static void out(const char *s)
{
	long n = 0;
	while (s[n])
		n++;
	sys(64, 1, (long)s, n, 0);
}

static void outn(long v)
{
	char b[24];
	int i = 23;
	b[i] = 0;
	do {
		b[--i] = '0' + v % 10;
		v /= 10;
	} while (v);
	out(b + i);
}

static u64 mem[8] __attribute__((aligned(16)));

static void reset(void)
{
	for (int i = 0; i < 8; i++)
		mem[i] = 10 + i;
}

#define T(name) static int name(void)
#define EQ(a, b) return (u64)(a) != (u64)(b)

T(ba_addsl)
{
	u64 r, a = 100, b = 5;
	__asm__(XT("xtheadba", "th.addsl %0,%1,%2,3") : "=r"(r) : "r"(a), "r"(b));
	EQ(r, 140);
}

T(bb_ext)
{
	u64 r, a = 0xF0;
	__asm__(XT("xtheadbb", "th.ext %0,%1,7,4") : "=r"(r) : "r"(a));
	EQ(r, -1L);
}

T(bb_extu)
{
	u64 r, a = 0xF0;
	__asm__(XT("xtheadbb", "th.extu %0,%1,7,4") : "=r"(r) : "r"(a));
	EQ(r, 15);
}

T(bb_srri)
{
	u64 r, a = 1;
	__asm__(XT("xtheadbb", "th.srri %0,%1,1") : "=r"(r) : "r"(a));
	EQ(r, 0x8000000000000000UL);
}

T(bb_srriw)
{
	u64 r, a = 1;
	__asm__(XT("xtheadbb", "th.srriw %0,%1,1") : "=r"(r) : "r"(a));
	EQ(r, 0xFFFFFFFF80000000UL);
}

T(bb_rev)
{
	u64 r, a = 0x0102030405060708UL;
	__asm__(XT("xtheadbb", "th.rev %0,%1") : "=r"(r) : "r"(a));
	EQ(r, 0x0807060504030201UL);
}

T(bb_revw)
{
	u64 r, a = 0x01020304;
	__asm__(XT("xtheadbb", "th.revw %0,%1") : "=r"(r) : "r"(a));
	EQ(r, 0x04030201);
}

T(bb_ff0)
{
	u64 r, a = 0xFFFF000000000000UL;
	__asm__(XT("xtheadbb", "th.ff0 %0,%1") : "=r"(r) : "r"(a));
	EQ(r, 16);
}

T(bb_ff1)
{
	u64 r, a = 1;
	__asm__(XT("xtheadbb", "th.ff1 %0,%1") : "=r"(r) : "r"(a));
	EQ(r, 63);
}

T(bb_tstnbz)
{
	u64 r, a = 0xFF;
	__asm__(XT("xtheadbb", "th.tstnbz %0,%1") : "=r"(r) : "r"(a));
	EQ(r, 0xFFFFFFFFFFFFFF00UL);
}

T(bs_tst)
{
	u64 r1, r0, a = 4;
	__asm__(XT("xtheadbs", "th.tst %0,%1,2") : "=r"(r1) : "r"(a));
	__asm__(XT("xtheadbs", "th.tst %0,%1,1") : "=r"(r0) : "r"(a));
	return !(r1 == 1 && r0 == 0);
}

T(condmov_mveqz)
{
	u64 z = 7, nz = 7, a = 9, zero = 0, one = 1;
	__asm__(XT("xtheadcondmov", "th.mveqz %0,%1,%2") : "+r"(z) : "r"(a), "r"(zero));
	__asm__(XT("xtheadcondmov", "th.mveqz %0,%1,%2") : "+r"(nz) : "r"(a), "r"(one));
	return !(z == 9 && nz == 7);
}

T(condmov_mvnez)
{
	u64 z = 7, nz = 7, a = 9, zero = 0, one = 1;
	__asm__(XT("xtheadcondmov", "th.mvnez %0,%1,%2") : "+r"(nz) : "r"(a), "r"(one));
	__asm__(XT("xtheadcondmov", "th.mvnez %0,%1,%2") : "+r"(z) : "r"(a), "r"(zero));
	return !(nz == 9 && z == 7);
}

T(memidx_lrd)
{
	u64 r, i = 3;
	reset();
	__asm__ volatile(XT("xtheadmemidx", "th.lrd %0,%1,%2,3") : "=r"(r) : "r"(mem), "r"(i) : "memory");
	EQ(r, 13);
}

T(memidx_lrbu)
{
	u64 r, i = 8;
	reset();
	__asm__ volatile(XT("xtheadmemidx", "th.lrbu %0,%1,%2,0") : "=r"(r) : "r"(mem), "r"(i) : "memory");
	EQ(r, 11);
}

T(memidx_srd)
{
	u64 i = 5, v = 0x1234;
	reset();
	__asm__ volatile(XT("xtheadmemidx", "th.srd %0,%1,%2,3") : : "r"(v), "r"(mem), "r"(i) : "memory");
	EQ(mem[5], 0x1234);
}

T(memidx_ldia)
{
	u64 r, *p = mem;
	reset();
	__asm__ volatile(XT("xtheadmemidx", "th.ldia %0,(%1),1,3") : "=&r"(r), "+r"(p) : : "memory");
	return !(r == 10 && p == mem + 1);
}

T(memidx_ldib)
{
	u64 r, *p = mem;
	reset();
	__asm__ volatile(XT("xtheadmemidx", "th.ldib %0,(%1),1,3") : "=&r"(r), "+r"(p) : : "memory");
	return !(r == 11 && p == mem + 1);
}

T(memidx_sdia)
{
	u64 v = 0x55, *p = mem;
	reset();
	__asm__ volatile(XT("xtheadmemidx", "th.sdia %1,(%0),1,3") : "+r"(p) : "r"(v) : "memory");
	return !(mem[0] == 0x55 && p == mem + 1);
}

T(mempair_ldd)
{
	u64 r1, r2;
	reset();
	__asm__ volatile(XT("xtheadmempair", "th.ldd %0,%1,(%2),1,4") : "=&r"(r1), "=&r"(r2) : "r"(mem) : "memory");
	return !(r1 == 12 && r2 == 13);
}

T(mempair_sdd)
{
	u64 a = 0xA1, b = 0xB2;
	reset();
	__asm__ volatile(XT("xtheadmempair", "th.sdd %0,%1,(%2),1,4") : : "r"(a), "r"(b), "r"(mem) : "memory");
	return !(mem[2] == 0xA1 && mem[3] == 0xB2);
}

T(mempair_lwd)
{
	s64 r1, r2;
	reset();
	((unsigned *)mem)[2] = 0xFFFFFFFFu;
	((unsigned *)mem)[3] = 7;
	__asm__ volatile(XT("xtheadmempair", "th.lwd %0,%1,(%2),1,3") : "=&r"(r1), "=&r"(r2) : "r"(mem) : "memory");
	return !(r1 == -1 && r2 == 7);
}

T(mempair_swd)
{
	u64 a = 0x11, b = 0x22;
	reset();
	__asm__ volatile(XT("xtheadmempair", "th.swd %0,%1,(%2),1,3") : : "r"(a), "r"(b), "r"(mem) : "memory");
	return !(((unsigned *)mem)[2] == 0x11 && ((unsigned *)mem)[3] == 0x22);
}

T(mac_mula)
{
	u64 r = 10, a = 3, b = 4;
	__asm__(XT("xtheadmac", "th.mula %0,%1,%2") : "+r"(r) : "r"(a), "r"(b));
	EQ(r, 22);
}

T(mac_muls)
{
	u64 r = 10, a = 3, b = 4;
	__asm__(XT("xtheadmac", "th.muls %0,%1,%2") : "+r"(r) : "r"(a), "r"(b));
	EQ(r, -2L);
}

T(mac_mulaw)
{
	u64 r = 0xFFFFFFFFUL, a = 1, b = 1;
	__asm__(XT("xtheadmac", "th.mulaw %0,%1,%2") : "+r"(r) : "r"(a), "r"(b));
	EQ(r, 0);
}

T(mac_mulah)
{
	u64 r = 1, a = 0x10003, b = 5;
	__asm__(XT("xtheadmac", "th.mulah %0,%1,%2") : "+r"(r) : "r"(a), "r"(b));
	EQ(r, 16);
}

static const struct {
	const char *name;
	int (*fn)(void);
} tests[] = {
	{"xtheadba   th.addsl", ba_addsl},
	{"xtheadbb   th.ext", bb_ext},
	{"xtheadbb   th.extu", bb_extu},
	{"xtheadbb   th.srri", bb_srri},
	{"xtheadbb   th.srriw", bb_srriw},
	{"xtheadbb   th.rev", bb_rev},
	{"xtheadbb   th.revw", bb_revw},
	{"xtheadbb   th.ff0", bb_ff0},
	{"xtheadbb   th.ff1", bb_ff1},
	{"xtheadbb   th.tstnbz", bb_tstnbz},
	{"xtheadbs   th.tst", bs_tst},
	{"condmov    th.mveqz", condmov_mveqz},
	{"condmov    th.mvnez", condmov_mvnez},
	{"memidx     th.lrd", memidx_lrd},
	{"memidx     th.lrbu", memidx_lrbu},
	{"memidx     th.srd", memidx_srd},
	{"memidx     th.ldia", memidx_ldia},
	{"memidx     th.ldib", memidx_ldib},
	{"memidx     th.sdia", memidx_sdia},
	{"mempair    th.ldd", mempair_ldd},
	{"mempair    th.sdd", mempair_sdd},
	{"mempair    th.lwd", mempair_lwd},
	{"mempair    th.swd", mempair_swd},
	{"xtheadmac  th.mula", mac_mula},
	{"xtheadmac  th.muls", mac_muls},
	{"xtheadmac  th.mulaw", mac_mulaw},
	{"xtheadmac  th.mulah", mac_mulah},
};

void start_c(void)
{
	int bad = 0, n = sizeof(tests) / sizeof(tests[0]);

	for (int i = 0; i < n; i++) {
		int st = 0;
		long pid = sys(220, 17, 0, 0, 0); /* clone(SIGCHLD) */

		if (pid == 0)
			sys(94, tests[i].fn(), 0, 0, 0);
		sys(260, pid, (long)&st, 0, 0); /* wait4 */
		out(tests[i].name);
		out(": ");
		if ((st & 0x7f) == 4) {
			out("SIGILL\n");
			bad++;
		} else if (st & 0x7f) {
			out("signal ");
			outn(st & 0x7f);
			out("\n");
			bad++;
		} else if (st >> 8) {
			out("WRONG RESULT\n");
			bad++;
		} else {
			out("ok\n");
		}
	}
	out(bad ? "FAILED: " : "all ok: ");
	outn(bad ? bad : n);
	out(bad ? " of " : " tests\n");
	if (bad) {
		outn(n);
		out("\n");
	}
	sys(94, bad != 0, 0, 0, 0);
	for (;;)
		;
}

__asm__(".globl _start\n_start:\n\tcall start_c\n");
