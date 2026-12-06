# The source pins of the image and the application, in one place. Plain NAME=value lines with no
# quotes or spaces: the scripts source this file, build-system.yml and build-app.yml append the
# lines to GITHUB_ENV, and the Buildroot packages read them with sed (external.mk).
# A new osdrv release also needs its archive hash in hnanokvm-soph-media.hash (the file name
# carries the commit).
RUST_VERSION=1.100.1
# sophgo/fsbl sg200x-dev, weekly release 2026-11-06.
SOPHGO_FSBL_SHA=5a80c127cf614dea7f534d5b5352886a1c720d37
# One Sophgo weekly release (2026-10-28) for every video kernel module and middleware library,
# and the sensor list (enum and names) that release's sample code reads.
SOPHGO_OSDRV_SHA=e3622ff59a71faf2c43c390921fb5544303111d1
SOPHGO_CVI_MPI_SHA=923e41a3e1801573c74c27d9717f7eaf24babfa2
SOPHGO_SENSOR_LIST_SHA=b77f304241ed7ec920eeca3fe9a3c0ffd59009a0
LICHEERV_EXTERNAL_SHA=4e845728b275a0ed96d1b720219db6149194468c
