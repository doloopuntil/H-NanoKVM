################################################################################
#
# hnanokvm-kvmapp
#
################################################################################

# kvmapp/version is the one place of the application version.
HNANOKVM_KVMAPP_VERSION = $(strip $(shell cat $(BR2_EXTERNAL_HNANOKVM_PATH)/../../kvmapp/version))
HNANOKVM_KVMAPP_SOURCE_DIR ?= \
	$(abspath $(BR2_EXTERNAL_HNANOKVM_PATH)/../../build/kvmapp-rust/kvmapp)
HNANOKVM_KVMAPP_SITE = $(HNANOKVM_KVMAPP_SOURCE_DIR)
HNANOKVM_KVMAPP_SITE_METHOD = local
HNANOKVM_KVMAPP_LICENSE = GPL-3.0-only, PROPRIETARY
HNANOKVM_KVMAPP_REDISTRIBUTE = NO
HNANOKVM_KVMAPP_DEPENDENCIES = \
	avahi \
	hostapd \
	openssh \
	wpa_supplicant

define HNANOKVM_KVMAPP_INSTALL_TARGET_CMDS
	test "$$(cat $(@D)/version)" = "$(HNANOKVM_KVMAPP_VERSION)"
	$(INSTALL) -d $(TARGET_DIR)/kvmapp $(TARGET_DIR)/etc/kvm \
		$(TARGET_DIR)/etc/init.d $(TARGET_DIR)/mnt/data
	cp -a $(@D)/. $(TARGET_DIR)/kvmapp/
	rm -f $(TARGET_DIR)/kvmapp/.files-list*
	printf 'rust\n' > $(TARGET_DIR)/etc/kvm/backend
	chmod 0644 $(TARGET_DIR)/etc/kvm/backend
	for name in S00kmod S01fs S01syslogd S02klogd S02watchdog S03usbdev S15kvmhwd \
		S30eth S30wifi S40firewall S45wireguard S49ntp S50avahi-daemon S50sshd \
		S95nanokvm; do \
		script="$(@D)/system/init.d/$$name"; \
		[ -f "$$script" ] || continue; \
		$(INSTALL) -m 0755 "$$script" "$(TARGET_DIR)/etc/init.d/$$name"; \
	done
	cp -a $(@D)/system/mnt-data/. $(TARGET_DIR)/mnt/data/
	if [ -f $(TARGET_DIR)/mnt/data/sensor_cfg.ini.LT ]; then \
		cp $(TARGET_DIR)/mnt/data/sensor_cfg.ini.LT $(TARGET_DIR)/mnt/data/sensor_cfg.ini; \
	fi
	grep -qE '^[[:space:]]*[^#]+[[:space:]]+/data[[:space:]]+' $(TARGET_DIR)/etc/fstab || \
		printf '/dev/mmcblk0p3\t/data\texfat\tdefaults\t0\t0\n' >> $(TARGET_DIR)/etc/fstab
endef

$(eval $(generic-package))
