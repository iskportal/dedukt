# DeduKt Native Self-Hosted Build & Distribution Makefile (Zero Node.js Required)

CC ?= gcc
BUILD_DIR ?= build
DIST_DIR ?= dist/dedukt-native
RUNTIME_INC := runtime/c
DKC := $(BUILD_DIR)/dkc

.PHONY: all bootstrap test-native dist update-seed clean

all: bootstrap test-native

bootstrap:
	@sh scripts/bootstrap-native.sh

test-native: $(DKC)
	@echo "[Test] Running self-hosted native test suite (zero Node.js)..."
	@DEDUKT_RUNTIME_INC=$(CURDIR)/$(RUNTIME_INC) $(DKC) build selfhost/tests/run_selfhost_tests.dk $(BUILD_DIR)/selfhost_tests selfhost $(CURDIR)/$(RUNTIME_INC)
	@DEDUKT_RUNTIME_INC=$(CURDIR)/$(RUNTIME_INC) $(BUILD_DIR)/selfhost_tests $(abspath $(DKC)) $(CURDIR)/$(RUNTIME_INC)
	@echo "[Test] Running native OS, networking, FFI, GUI, concurrency & test stdlib suite..."
	@DEDUKT_RUNTIME_INC=$(CURDIR)/$(RUNTIME_INC) $(DKC) build selfhost/tests/run_os_stdlib_tests.dk $(BUILD_DIR)/os_stdlib_tests selfhost $(CURDIR)/$(RUNTIME_INC)
	@$(BUILD_DIR)/os_stdlib_tests
	@echo "[Test] Running native core, system & data-interchange stdlib suite..."
	@DEDUKT_RUNTIME_INC=$(CURDIR)/$(RUNTIME_INC) $(DKC) build selfhost/tests/run_core_stdlib_tests.dk $(BUILD_DIR)/core_stdlib_tests selfhost $(CURDIR)/$(RUNTIME_INC)
	@$(BUILD_DIR)/core_stdlib_tests
	@echo "[Test] Running native extended library suite (TLS, Compress, Archive, TOML, XML, URL, GUI, Audio)..."
	@DEDUKT_RUNTIME_INC=$(CURDIR)/$(RUNTIME_INC) $(DKC) build selfhost/tests/run_extended_stdlib_tests.dk $(BUILD_DIR)/extended_stdlib_tests selfhost $(CURDIR)/$(RUNTIME_INC)
	@$(BUILD_DIR)/extended_stdlib_tests

dist:
	@sh scripts/bootstrap-native.sh --dist

update-seed:
	@sh scripts/bootstrap-native.sh --update-seed

$(DKC):
	@$(MAKE) bootstrap

clean:
	@rm -rf $(BUILD_DIR) dist
