/* libc microbenchmarks: one line per test, best of 5 timed runs. Built -fno-builtin so the libc is called. */
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <time.h>

static double now(void)
{
	struct timespec t;
	clock_gettime(CLOCK_MONOTONIC, &t);
	return t.tv_sec + t.tv_nsec * 1e-9;
}

static unsigned char *a, *b;
/* Called through volatile pointers so the compiler cannot treat the calls as pure and hoist them. */
static int (*volatile p_memcmp)(const void *, const void *, size_t) = memcmp;
static int (*volatile p_strcmp)(const char *, const char *) = strcmp;
static size_t (*volatile p_strlen)(const char *) = strlen;
static void *(*volatile p_memchr)(const void *, int, size_t) = memchr;
static volatile long sink;

/* Repeat f(n) with doubling n until a run takes 0.2 s; return best seconds per call over 5 runs. */
static double timeit(void (*f)(long))
{
	long n = 1;
	double best = 1e9, t;

	for (;;) {
		t = now();
		f(n);
		t = now() - t;
		if (t > 0.2)
			break;
		n *= 2;
	}
	for (int i = 0; i < 5; i++) {
		t = now();
		f(n);
		t = (now() - t) / n;
		if (t < best)
			best = t;
	}
	return best;
}

static size_t sz;
static const char *filter;
static int want(const char *n) { return !filter || strstr(n, filter); }

static void do_memcpy(long n) { while (n--) { memcpy(b, a, sz); __asm__ volatile("" ::: "memory"); } }
static void do_memmove(long n) { while (n--) { memmove(b + 1, b, sz); __asm__ volatile("" ::: "memory"); } }
static void do_memmove_fwd(long n) { while (n--) { memmove(b, b + 1, sz); __asm__ volatile("" ::: "memory"); } }
static void do_memset(long n) { while (n--) { memset(b, n, sz); __asm__ volatile("" ::: "memory"); } }
static void do_memcmp(long n) { long s = 0; memcpy(b, a, sz); while (n--) s += p_memcmp(a, b, sz); sink = s; }
static void do_strlen(long n) { long s = 0; while (n--) s += p_strlen((char *)a); sink = s; }
static void do_strcmp(long n) { long s = 0; memcpy(b, a, 4096); while (n--) s += p_strcmp((char *)a, (char *)b); sink = s; }
static void do_memchr(long n) { long s = 0; while (n--) s += (long)p_memchr(a, 1, sz); sink = s; }

static int cmp(const void *x, const void *y)
{
	int p = *(const int *)x, q = *(const int *)y;
	return (p > q) - (p < q);
}

static void do_qsort(long n)
{
	static int v[4096];
	while (n--) {
		unsigned s = 12345;
		for (int i = 0; i < 4096; i++) {
			s = s * 1103515245 + 12345;
			v[i] = s >> 8;
		}
		qsort(v, 4096, sizeof v[0], cmp);
	}
}

static void do_malloc(long n)
{
	static void *p[256];
	unsigned s = 1;
	while (n--) {
		for (int i = 0; i < 256; i++) {
			s = s * 1103515245 + 12345;
			p[i] = malloc(16 + (s >> 16) % 2000);
			*(char *)p[i] = 1;
		}
		for (int i = 0; i < 256; i++)
			free(p[i]);
	}
}

static void do_snprintf(long n)
{
	char buf[64];
	long s = 0;
	while (n--)
		s += snprintf(buf, sizeof buf, "%d %s %5.2f", (int)n, "abc", 1.5 * (double)n);
	sink = s;
}

int main(int argc, char **argv)
{
	filter = argc > 1 ? argv[1] : 0;
	static const size_t sizes[] = {64, 1024, 4096, 65536, 1048576};
	a = malloc(1 << 21);
	b = malloc(1 << 21);
	memset(a, 'x', 1 << 21);
	memset(b, 'x', 1 << 21);
	a[4095] = b[4095] = 0;
	a[1048575] = 1;

	for (int i = 0; i < 5; i++) {
		sz = sizes[i];
		double t;
#define SZ(name, fn) if (want(name)) { t = timeit(fn); printf("%s_%zu %.1f MB/s\n", name, sz, sz / t / 1e6); }
		SZ("memcpy", do_memcpy)
		SZ("memmove_bwd", do_memmove)
		SZ("memmove_fwd", do_memmove_fwd)
		SZ("memset", do_memset)
		SZ("memcmp", do_memcmp)
		SZ("memchr", do_memchr)
	}
	b[4095] = 0;
	double t;
	if (want("strlen")) { t = timeit(do_strlen); printf("strlen_4095 %.1f MB/s\n", 4095 / t / 1e6); }
	if (want("strcmp")) { t = timeit(do_strcmp); printf("strcmp_4095 %.1f MB/s\n", 4095 / t / 1e6); }
	if (want("qsort")) { t = timeit(do_qsort); printf("qsort_4096_ints %.2f ms\n", t * 1e3); }
	if (want("malloc")) { t = timeit(do_malloc); printf("malloc_free_256x %.1f us\n", t * 1e6); }
	if (want("snprintf")) { t = timeit(do_snprintf); printf("snprintf %.0f ns\n", t * 1e9); }
	return 0;
}
