DOCKER=podman
IMAGE_NAME=grsize
OUTPUT_DIR=./build

.PHONY: all image lint build clean

all: build

image:
	$(DOCKER) build -t $(IMAGE_NAME) .

lint: image
	$(DOCKER) run --rm $(IMAGE_NAME) lint --output json --pretty --warnings-as-errors

build: lint
	mkdir -p $(OUTPUT_DIR)
	$(DOCKER) run --rm -v "$(OUTPUT_DIR):/app/web-ext-artifacts" $(IMAGE_NAME) build \
		--artifacts-dir web-ext-artifacts

sign: build
	web-ext sign --source-dir . --artifacts-dir $(OUTPUT_DIR) --channel=listed

clean:
	rm -vrf $(OUTPUT_DIR)
