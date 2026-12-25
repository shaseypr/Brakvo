package main

import (
	"errors"
	"fmt"
	"io"
	"io/fs"
	"os"
	"path/filepath"
)

const kitVersion = "Brakvo batteries source kit 1\n"

const batteryWorkspace = `Workspace { members: ["app", "pkg/abi", "pkg/bsqlite", "pkg/http", "pkg/schedule", "pkg/sql", "pkg/sql/sqlite", "pkg/tls", "pkg/tls/io", "pkg/ui", "pkg/ui/authority", "pkg/ui/doc", "pkg/ui/handoff", "pkg/ui/render_plan", "pkg/ui/tokens", "pkg/ui/web", "pkg/verify"] }`

const batteryApp = `Package {
    name: "brakvo_ejemplos"
    caps: [.Clock, .Fs, .Stdio, .Net, .Process, .Random, .Scheduler]
    test_deps: [
        Dep { name: "http", caps: [.Clock, .Fs, .Net, .Process, .Random, .Scheduler] }
        Dep { name: "sql", caps: [.Clock] }
        Dep { name: "sql.sqlite", caps: [.Clock, .Fs, .Stdio] }
        Dep { name: "ui.web", allow_ffi: true }
        Dep { name: "ui", allow_ffi: true }
    ]
}`

var batteryDirs = []string{"abi", "bsqlite", "http", "schedule", "sql", "tls", "ui", "verify"}

// A trusted local kit supplies the unmodified compiler sources; arbitrary project
// manifests are not loaded. Prevent unbounded staging and refuse special files.
func stageBatteries(tmp, kit string) error {
	kit, err := filepath.Abs(kit)
	if err != nil {
		return err
	}
	base, err := filepath.EvalSymlinks(kit)
	if err != nil {
		return err
	}
	marker := filepath.Join(base, "KIT-VERSION")
	meta, err := os.Lstat(marker)
	if err != nil || !meta.Mode().IsRegular() || meta.Size() != int64(len(kitVersion)) {
		return errors.New(lang("no encontré el marcador del kit Brakvo 1", "could not find the Brakvo kit 1 marker"))
	}
	data, err := os.ReadFile(marker)
	if err != nil || string(data) != kitVersion {
		return errors.New(lang("el kit no coincide con la versión esperada", "the kit does not match the required version"))
	}
	root := filepath.Join(base, "pkg")
	info, err := os.Lstat(root)
	if err != nil || !info.IsDir() {
		return errors.New(lang("falta el directorio pkg del kit", "kit pkg directory is missing"))
	}
	var total int64
	var count int
	for _, p := range batteryDirs {
		path := filepath.Join(root, p)
		if info, err := os.Lstat(path); err != nil || !info.IsDir() {
			return fmt.Errorf(lang("falta el paquete %q", "missing package %q"), p)
		}
		err := filepath.WalkDir(path, func(path string, entry fs.DirEntry, err error) error {
			if err != nil {
				return err
			}
			count++
			if count > 5000 {
				return errors.New(lang("el kit contiene más de 5000 entradas", "the kit contains more than 5000 entries"))
			}
			rel, err := filepath.Rel(base, path)
			if err != nil {
				return err
			}
			target := filepath.Join(tmp, rel)
			if entry.IsDir() {
				return os.MkdirAll(target, 0700)
			}
			if !entry.Type().IsRegular() {
				return fmt.Errorf(lang("archivo no regular en el kit: %q", "non-regular file in kit: %q"), rel)
			}
			size, err := stageFile(path, target, (96<<20)-total)
			total += size
			return err
		})
		if err != nil {
			return err
		}
	}
	if err := os.WriteFile(filepath.Join(tmp, "workspace.blood"), []byte(batteryWorkspace), 0600); err != nil {
		return err
	}
	if err := os.Mkdir(filepath.Join(tmp, "app"), 0700); err != nil {
		return err
	}
	return os.WriteFile(filepath.Join(tmp, "app", "package.blood"), []byte(batteryApp), 0600)
}

func stageFile(path, target string, room int64) (int64, error) {
	in, err := os.Open(path)
	if err != nil {
		return 0, err
	}
	defer in.Close()
	st, err := in.Stat()
	if err != nil {
		return 0, err
	}
	if !st.Mode().IsRegular() || st.Size() > room {
		return 0, errors.New(lang("el kit supera el límite de 96 MiB o contiene un archivo no regular", "the kit exceeds 96 MiB or includes a non-regular file"))
	}
	out, err := os.OpenFile(target, os.O_WRONLY|os.O_CREATE|os.O_EXCL, 0600)
	if err != nil {
		return 0, err
	}
	n, err := io.Copy(out, io.LimitReader(in, room+1))
	closeErr := out.Close()
	if err != nil {
		return n, err
	}
	if closeErr != nil {
		return n, closeErr
	}
	if n != st.Size() {
		return n, errors.New(lang("un archivo del kit cambió mientras se copiaba", "a kit file changed while it was being copied"))
	}
	return n, nil
}
