//! Experiment: compares ring's TLS 1.3 ChaCha20-Poly1305 sealing with the vector one.
//! Usage: vchacha-bench [records] (default 400 records of a full 16 KB TLS record).

use std::time::Instant;

use nanokvm_rust_server::http::vchacha::bench;
use tokio_rustls::rustls::{
    ContentType, ProtocolVersion,
    crypto::cipher::{OutboundChunks, OutboundPlainMessage},
};

const RECORD: usize = 16_384;

fn main() {
    let records: usize = std::env::args()
        .nth(1)
        .and_then(|n| n.parse().ok())
        .unwrap_or(400);
    let data: Vec<u8> = (0..RECORD as u32 + 64)
        .map(|i| (i.wrapping_mul(2_654_435_761) >> 13) as u8)
        .collect();

    for misaligned in [false, true] {
        bench::use_misaligned_loads(misaligned);
        let mut bad = 0;
        for (n, len) in (0..2048).chain([4095, 4096, 16_383, 16_384]).enumerate() {
            let key: [u8; 32] = std::array::from_fn(|i| (i * 37 + n) as u8 | 0x80);
            let input = &data[n % 8..n % 8 + len];
            if bench::poly1305(&key, input) != bench::poly1305_reference(&key, input) {
                bad += 1;
            }
        }
        println!(
            "Poly1305 misaligned={misaligned}: {bad} mismatches with RustCrypto, self-check {}",
            bench::self_check_passes()
        );
    }

    let msg = |len: usize| OutboundPlainMessage {
        typ: ContentType::ApplicationData,
        version: ProtocolVersion::TLSv1_2,
        payload: OutboundChunks::Single(&data[..len]),
    };
    let mb = (records * RECORD) as f64 / 1e6;
    let time = |name: &str, f: &mut dyn FnMut(usize)| {
        let start = Instant::now();
        for i in 0..records {
            f(i);
        }
        let secs = start.elapsed().as_secs_f64();
        println!(
            "{name:<26} {:6.1} MB/s  {:7.1} us/record",
            mb / secs,
            secs * 1e6 / records as f64
        );
    };

    for misaligned in [false, true] {
        bench::use_misaligned_loads(misaligned);
        let (mut ring, mut ours) = bench::encrypters([5u8; 32]);
        let mut mismatches = 0;
        for (seq, len) in (0..RECORD).step_by(97).chain([RECORD]).enumerate() {
            let a = ring.encrypt(msg(len), seq as u64).expect("ring");
            let b = ours.encrypt(msg(len), seq as u64).expect("ours");
            if a.payload.as_ref() != b.payload.as_ref() {
                mismatches += 1;
            }
        }
        println!("misaligned={misaligned}: records compared with ring, {mismatches} mismatches");
        if !misaligned {
            time("ring seal", &mut |i| {
                std::hint::black_box(ring.encrypt(msg(RECORD - 1), i as u64).expect("ring"));
            });
        }
        time(&format!("vector seal, misaligned={misaligned}"), &mut |i| {
            std::hint::black_box(ours.encrypt(msg(RECORD - 1), i as u64).expect("ours"));
        });
        // The ciphertext of a TLS record starts 5 bytes into its buffer.
        time(
            &format!("Poly1305 at +5, misaligned={misaligned}"),
            &mut |_| {
                std::hint::black_box(bench::poly1305(&[5u8; 32], &data[5..5 + RECORD]));
            },
        );
    }
    let mut buf = data[..RECORD].to_vec();
    time("vector ChaCha20 only", &mut |_| {
        assert!(bench::keystream(&[5u8; 32], &[1u8; 12], &mut buf));
    });
    time("RustCrypto Poly1305 at +5", &mut |_| {
        std::hint::black_box(bench::poly1305_reference(&[5u8; 32], &data[5..5 + RECORD]));
    });
}
