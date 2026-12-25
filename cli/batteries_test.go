package main

import "testing"

func TestBatteriesNotInCore(t *testing.T) {
	if errBatteriesNotInCore == nil {
		t.Fatal("expected batteries to be outside the independent core")
	}
	// sql/http/ui must not be reachable from .brakvo programs.
	for _, src := range []string{
		"publico funcion main() { sql.exec(\"x\") }",
		"pub fn main() { http.get(\"https://example.com\") }",
		"pub fn main() { ui.open() }",
	} {
		// Spanish keywords are accepted with or without the header in the core.
		if _, err := runSource(src, discard{}, discard{}, nil); err == nil {
			t.Errorf("battery access unexpectedly succeeded: %s", src)
		}
	}
}

type discard struct{}

func (discard) Write(p []byte) (int, error) { return len(p), nil }
