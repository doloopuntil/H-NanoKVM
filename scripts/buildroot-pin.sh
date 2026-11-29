# The Buildroot release the image is built from. Sourced by the scripts and read by
# build.yml; moving to another release changes this file, and the patch directory when
# the series changes.
# 2026.11-rc2: bd0db098... is the SHA256 buildroot.org publishes in the .sign file.
BUILDROOT_VERSION=2026.11-rc2
BUILDROOT_ARCHIVE_SHA256=bd0db098e09c476a6d11007f5d8485afbade40ce6d290ceb13c3c4874b577cb6
# package/hostapd/hostapd.mk, the one recipe buildroot-patches/ changes.
BUILDROOT_HOSTAPD_MK_SHA256=0f5fd8e9e388d974336f3e90b74594c6405cfd3455f2cf3140408b1273cf92bc
