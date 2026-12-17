.PHONY: verify package
verify:
	python3 scripts/verify_repo.py
	python3 scripts/check_contracts.py
package: verify
	python3 scripts/package_repo.py

.PHONY: animation-install animation-test demo
animation-install:
	npm --prefix services/animation ci --no-audit --no-fund
animation-test:
	npm --prefix services/animation test
demo:
	npm --prefix services/animation run movie

.PHONY: verify-films
verify-films:
	python3 scripts/verify_films.py
