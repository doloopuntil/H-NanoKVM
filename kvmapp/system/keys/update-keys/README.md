# System update public-key ring

Only reviewed public keys named `<key-id>.pub.pem` belong in this directory.
Private keys must never be copied into the repository or application archive.

`../update-key-policy` lists the key IDs a device accepts, one per line. The
application installs the policy and the listed keys from here into `/etc/kvm` at every
start, before it serves a request, and verification refuses every key ID while the
installed policy is missing, so a lost policy never widens the trust set.

The release key is `hnanokvm-release-001`. Its private half is the
`UPDATE_SIGNING_KEY` secret of the release workflow
(`.github/workflows/release.yml`) and is held by the maintainer.

To rotate it:

1. Create a new key with a new ID (`hnanokvm-release-002`; an ID names one key), and add the
   public half here.
2. Ship a release signed with the old key that carries the new key and a policy listing both.
3. Sign the following releases with the new key.
4. Once the devices have updated, ship a policy that lists only the new key.
