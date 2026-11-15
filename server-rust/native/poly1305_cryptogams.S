/* CRYPTOGAMS Poly1305 (poly1305-riscv.pl from Linux 6.18, unchanged; build.rs generates
 * poly1305-riscv64.S from it) under our own names. HNK_MISALIGNED: 64-bit misaligned loads. */
#ifdef HNK_MISALIGNED
# define __riscv_misaligned_fast 1
# define poly1305_init hnk_poly1305u_init
# define poly1305_blocks hnk_poly1305u_blocks
# define poly1305_emit hnk_poly1305u_emit
#else
# define poly1305_init hnk_poly1305_init
# define poly1305_blocks hnk_poly1305_blocks
# define poly1305_emit hnk_poly1305_emit
#endif
#include "poly1305-riscv64.S"
