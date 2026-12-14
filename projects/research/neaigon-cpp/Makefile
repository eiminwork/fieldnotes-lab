.PHONY: all build test clean docker-build docker-run docker-stop

all: build test

build:
	cd build && make -j$(nproc)

test:
	cd build && ctest --output-on-failure

clean:
	rm -rf build/*
	rm -f neaigon.db

docker-build:
	docker compose build

docker-run:
	docker compose up --build -d

docker-stop:
	docker compose down
