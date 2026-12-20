package main

import "testing"

func TestValidate(t *testing.T) {
	for _, v := range []struct {
		tenant, job string
		count       int
		ok          bool
	}{{"a", "b", 1, true}, {"tenant", "job-1", 75, true}, {"a", "b", 76, false}, {"a", "b", 0, false}, {"../a", "b", 1, false}, {"a", "b:c", 1, false}, {"a", "", 1, false}} {
		if (validate(v.tenant, v.job, v.count) == nil) != v.ok {
			t.Errorf("unexpected validation for %+v", v)
		}
	}
}
