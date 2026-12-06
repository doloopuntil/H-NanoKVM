################################################################################
#
# hnanokvm-soph-media
#
################################################################################

# The osdrv release the middleware headers come from (SOPHGO_OSDRV_SHA in source-pins.sh);
# the middleware's ioctl ABI depends on it.
HNANOKVM_SOPH_MEDIA_VERSION = $(call hnanokvm-pin,SOPHGO_OSDRV_SHA)
HNANOKVM_SOPH_MEDIA_SITE = https://github.com/sophgo/osdrv.git
HNANOKVM_SOPH_MEDIA_SITE_METHOD = git
HNANOKVM_SOPH_MEDIA_LICENSE = GPL-2.0

# The osdrv patches, in the order of the series file in PATCH_DIR.
HNANOKVM_SOPH_MEDIA_PATCH_DIR = $(BR2_EXTERNAL_HNANOKVM_PATH)/board/sg2002/kernel/patches

# Build order follows KBUILD_EXTRA_SYMBOLS: each directory links against the ones before it.
HNANOKVM_SOPH_MEDIA_DIRS = sys base cif vcodec jpeg cvi_vc_drv vi vpss dwa rgn vo
HNANOKVM_SOPH_MEDIA_MODULE_SUBDIRS = $(addprefix interdrv/,$(HNANOKVM_SOPH_MEDIA_DIRS))
HNANOKVM_SOPH_MEDIA_MODULE_MAKE_OPTS = \
	CVIARCH=CV181X CVIARCH_L=cv181x CHIP_ARCH=CV181X CHIP_ARCH_L=cv181x \
	SDK_VER=musl_riscv64 INSTALL_MOD_DIR=extra

# include/ holds headers that only the vendor kernel had: the CV181X pinmux tables
# (GPL-2.0, LicheeRV-Nano-Build linux_5.10/drivers/pinctrl/cvitek) and a no-op
# streamline_annotate.h.
define HNANOKVM_SOPH_MEDIA_APPLY_OSDRV_PATCHES
	for p in $$(grep -Ev '^(#|$$)' $(HNANOKVM_SOPH_MEDIA_PATCH_DIR)/series); do \
		patch -d $(@D) -p1 --forward --fuzz=0 -i $(HNANOKVM_SOPH_MEDIA_PATCH_DIR)/$$p || exit 1; \
	done
	mkdir -p $(@D)/interdrv/include/compat
	cp -a $(HNANOKVM_SOPH_MEDIA_PKGDIR)/include/. $(@D)/interdrv/include/compat/
	touch $(@D)/interdrv/Module.symvers \
		$(addsuffix /Module.symvers,$(addprefix $(@D)/,$(HNANOKVM_SOPH_MEDIA_MODULE_SUBDIRS)))
endef
HNANOKVM_SOPH_MEDIA_POST_PATCH_HOOKS += HNANOKVM_SOPH_MEDIA_APPLY_OSDRV_PATCHES

$(eval $(kernel-module))
$(eval $(generic-package))
