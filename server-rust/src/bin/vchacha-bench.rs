//! Experiment: compares ring's TLS 1.3 ChaCha20-Poly1305 sealing with the vector one.
//! Usage: vchacha-bench [records] (default 400 records of a full 16 KB TLS record).

use std::time::Instant;

use nanokvm_rust_server::http::vchacha::{bench, seal_in_place as seal};
use tokio_rustls::rustls::{
    ContentType, ProtocolVersion,
    crypto::cipher::{OutboundChunks, OutboundPlainMessage},
};

const RECORD: usize = 16_384;

// The server's allocator, unless built with --cfg bench_musl_malloc.
#[cfg(all(target_arch = "riscv64", target_env = "musl", not(bench_musl_malloc)))]
#[global_allocator]
static GLOBAL: mimalloc::MiMalloc = mimalloc::MiMalloc;

/// Poly1305 variants: name, vector, misaligned scalar loads.
const MODES: [(&str, bool, bool); 3] = [
    ("scalar", false, false),
    ("scalar misaligned", false, true),
    ("vector", true, true),
];

fn set_mode(vector: bool, misaligned: bool) {
    bench::use_vector_poly1305(vector);
    bench::use_misaligned_loads(misaligned);
}

fn main() {
    let records: usize = std::env::args()
        .nth(1)
        .and_then(|n| n.parse().ok())
        .unwrap_or(400);
    let data: Vec<u8> = (0..RECORD as u32 + 64)
        .map(|i| (i.wrapping_mul(2_654_435_761) >> 13) as u8)
        .collect();

    for (name, vector, misaligned) in MODES {
        set_mode(vector, misaligned);
        let mut bad = 0;
        let mut checked = 0;
        for (n, len) in (0..2048).chain([4095, 4096, 16_383, 16_384]).enumerate() {
            let key: [u8; 32] = std::array::from_fn(|i| (i * 37 + n) as u8 | 0x80);
            for off in [n % 8, 5] {
                let input = &data[off..off + len];
                checked += 1;
                if bench::poly1305(&key, input) != bench::poly1305_reference(&key, input) {
                    bad += 1;
                }
            }
        }
        // All-ones key limbs and input: the largest values the limbs can hold.
        let key = [0xffu8; 32];
        for len in [192, 208, 256, 320, 1024, 16_384] {
            let input = vec![0xffu8; len];
            checked += 1;
            if bench::poly1305(&key, &input) != bench::poly1305_reference(&key, &input) {
                bad += 1;
            }
        }
        println!(
            "Poly1305 {name}: {bad} of {checked} differ from RustCrypto, self-check {}",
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
            "{name:<34} {:6.1} MB/s  {:7.1} us/record",
            mb / secs,
            secs * 1e6 / records as f64
        );
    };

    for (i, (name, vector, misaligned)) in MODES.into_iter().enumerate() {
        set_mode(vector, misaligned);
        let (mut ring, mut ours) = bench::encrypters([5u8; 32]);
        let mut mismatches = 0;
        for (seq, len) in (0..RECORD).step_by(97).chain([RECORD]).enumerate() {
            let a = ring.encrypt(msg(len), seq as u64).expect("ring");
            let b = ours.encrypt(msg(len), seq as u64).expect("ours");
            if a.payload.as_ref() != b.payload.as_ref() {
                mismatches += 1;
            }
        }
        println!("Poly1305 {name}: records compared with ring, {mismatches} mismatches");
        if i == 0 {
            time("ring seal", &mut |i| {
                std::hint::black_box(ring.encrypt(msg(RECORD - 1), i as u64).expect("ring"));
            });
        }
        time(&format!("seal, Poly1305 {name}"), &mut |i| {
            std::hint::black_box(ours.encrypt(msg(RECORD - 1), i as u64).expect("ours"));
        });
        // The ciphertext of a TLS record starts 5 bytes into its buffer.
        for off in [0, 5] {
            time(&format!("Poly1305 {name} at +{off}"), &mut |_| {
                std::hint::black_box(bench::poly1305(&[5u8; 32], &data[off..off + RECORD]));
            });
        }
    }
    // Open: ours against ring's records, tampering, then timings (both vector).
    set_mode(true, true);
    {
        let (mut sealer, _) = bench::encrypters([5u8; 32]);
        let (mut ring_open, mut ours_open) = bench::decrypters([5u8; 32]);
        let (mut good, mut refused) = (0, 0);
        let mut total = 0;
        for (seq, len) in (0..RECORD).step_by(97).chain([RECORD - 1]).enumerate() {
            let mut wire = sealer.encrypt(msg(len), seq as u64).expect("ring").encode();
            let mut bad = wire.clone();
            let at = 5 + (seq * 131) % (bad.len() - 5);
            bad[at] ^= 1;
            total += 1;
            if ours_open
                .decrypt(bench::inbound(&mut wire), seq as u64)
                .is_ok_and(|m| m.payload == &data[..len])
            {
                good += 1;
            }
            if ours_open
                .decrypt(bench::inbound(&mut bad), seq as u64)
                .is_err()
            {
                refused += 1;
            }
        }
        println!(
            "open: {good} of {total} ring records opened, {refused} of {total} tampered refused"
        );

        let sealed = sealer.encrypt(msg(RECORD - 1), 7).expect("ring").encode();
        let mut wire = sealed.clone();
        time("open: record copy alone", &mut |_| {
            wire.copy_from_slice(&sealed);
            std::hint::black_box(&wire);
        });
        time("open: ring (incl. copy)", &mut |_| {
            wire.copy_from_slice(&sealed);
            assert!(ring_open.decrypt(bench::inbound(&mut wire), 7).is_ok());
        });
        time("open: vector (incl. copy)", &mut |_| {
            wire.copy_from_slice(&sealed);
            assert!(ours_open.decrypt(bench::inbound(&mut wire), 7).is_ok());
        });
    }

    // Seal breakdown for a full record (16,383 bytes + content type) at +5, both vector.
    println!(
        "allocator: {}",
        if cfg!(bench_musl_malloc) {
            "musl"
        } else {
            "mimalloc"
        }
    );
    let (key, nonce, aad) = ([5u8; 32], [1u8; 12], [23u8, 3, 3, 0x40, 0x11]);
    let (_, mut ours) = bench::encrypters(key);
    let mut rec = data[..5 + RECORD].to_vec();
    time("whole encrypt (rustls hook)", &mut |i| {
        std::hint::black_box(ours.encrypt(msg(RECORD - 1), i as u64).expect("ours"));
    });
    time("  record buffer: alloc + copy", &mut |_| {
        std::hint::black_box(bench::record_buffer(&data[..RECORD - 1]));
    });
    time("  seal_in_place at +5", &mut |_| {
        std::hint::black_box(seal(&key, &nonce, &aad, &mut rec[5..]));
    });
    time("    block 0 (Poly1305 key)", &mut |_| {
        std::hint::black_box(bench::block0(&key, &nonce));
    });
    time("    ChaCha20 data at +5", &mut |_| {
        assert!(bench::keystream(&key, &nonce, &mut rec[5..]));
    });
    time("    Poly1305 aad + data + lengths", &mut |_| {
        std::hint::black_box(bench::mac_record(&key, &aad, &rec[5..]));
    });

    let mut buf = data[..RECORD].to_vec();
    time("vector ChaCha20 only", &mut |_| {
        assert!(bench::keystream(&[5u8; 32], &[1u8; 12], &mut buf));
    });
    time("RustCrypto Poly1305 at +5", &mut |_| {
        std::hint::black_box(bench::poly1305_reference(&[5u8; 32], &data[5..5 + RECORD]));
    });
}
