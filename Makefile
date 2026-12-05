.PHONY: verify package
verify:
	python3 scripts/verify_repo.py
	python3 scripts/check_contracts.py
package: verify
	python3 scripts/package_repo.py
