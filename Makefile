.PHONY: install verify smoke
install:
	cd services/orchestrator && go mod download
	npm --prefix services/toonflow ci --ignore-scripts --no-audit --no-fund

verify:
	python3 scripts/verify_repo.py
	cd services/orchestrator && go test ./... && go vet ./...
	npm --prefix services/toonflow test

smoke:
	bash scripts/smoke.sh

.PHONY: production-test
production-test:
	bash scripts/production-test.sh
