# The Buildroot release the image is built from. Sourced by the scripts and read by
# build-system.yml; moving to another release changes this file, and the patch directory when
# the series changes.
# 2026.11: 55ca95e9... is the SHA256 buildroot.org publishes in the .sign file.
BUILDROOT_VERSION=2026.11
BUILDROOT_ARCHIVE_SHA256=55ca95e9c864403ebd87e346110a68d8c079644e9922cd886872674e4797d616
# package/hostapd/hostapd.mk, the one recipe buildroot-patches/ changes.
BUILDROOT_HOSTAPD_MK_SHA256=0f5fd8e9e388d974336f3e90b74594c6405cfd3455f2cf3140408b1273cf92bc
