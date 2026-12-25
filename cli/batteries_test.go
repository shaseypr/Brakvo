package main

import (
	"os"
	"path/filepath"
	"strings"
	"testing"
)

func TestStageBatteries(t *testing.T) {
	kit, stage := t.TempDir(), t.TempDir()
	if err := stageBatteries(stage, kit); err == nil {
		t.Fatal("accepted missing marker")
	}
	if err := os.WriteFile(filepath.Join(kit, "KIT-VERSION"), []byte(kitVersion), 0600); err != nil {
		t.Fatal(err)
	}
	for _, path := range batteryDirs {
		root := filepath.Join(kit, "pkg", path)
		if err := os.MkdirAll(root, 0700); err != nil {
			t.Fatal(err)
		}
		if err := os.WriteFile(filepath.Join(root, "file.blood"), []byte(path), 0600); err != nil {
			t.Fatal(err)
		}
	}
	if err := stageBatteries(stage, kit); err != nil {
		t.Fatal(err)
	}
	for _, path := range batteryDirs {
		file, err := os.ReadFile(filepath.Join(stage, "pkg", path, "file.blood"))
		if err != nil || string(file) != path {
			t.Errorf("wrong package fixture: %q, %v", file, err)
		}
	}
	manifest, err := os.ReadFile(filepath.Join(stage, "app", "package.blood"))
	if err != nil || !strings.Contains(string(manifest), `name: "sql.sqlite"`) {
		t.Fatalf("missing manifest deps: %q, %v", manifest, err)
	}
	if err := os.Symlink(filepath.Join(kit, "KIT-VERSION"), filepath.Join(kit, "pkg", "abi", "bad")); err != nil {
		t.Fatal(err)
	}
	if err := stageBatteries(t.TempDir(), kit); err == nil {
		t.Fatal("accepted symlink")
	}
}
