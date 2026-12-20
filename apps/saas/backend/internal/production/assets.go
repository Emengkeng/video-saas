package production

import (
	"crypto/sha256"
	"encoding/hex"
	"encoding/json"
	"errors"
	"fmt"
	"go.mongodb.org/mongo-driver/bson/primitive"
	"io"
	"os"
	"path/filepath"
	"regexp"
	"strconv"
)

var revisionID = regexp.MustCompile("^[a-f0-9]{64}$")
var invalid = errors.New("invalid production media")

type manifest struct {
	Mode  string
	Clips int
	Files map[string]string
}

func (m manifest) names() ([]string, error) {
	if m.Clips < 1 || m.Clips > 75 || (m.Mode != "assembly" && m.Mode != "directed") {
		return nil, invalid
	}
	var names []string
	if m.Mode == "directed" {
		names = append(names, "shots.json")
	}
	for i := 0; i < m.Clips; i++ {
		stem := strconv.Itoa(i)
		names = append(names, stem+".mp4")
		if _, ok := m.Files[stem+".wav"]; ok && m.Mode == "directed" {
			names = append(names, stem+".wav")
		}
	}
	return names, nil
}

// Worker storage is private. Reject links at every job-controlled boundary.
func directory(root string, create bool, parts ...string) (string, error) {
	for _, part := range parts {
		root = filepath.Join(root, part)
		if create {
			if err := os.Mkdir(root, 0700); err != nil && !os.IsExist(err) {
				return "", err
			}
		}
		info, err := os.Lstat(root)
		if err != nil {
			return "", err
		}
		if !info.IsDir() {
			return "", invalid
		}
	}
	return root, nil
}
func regular(path string) (*os.File, error) {
	info, err := os.Lstat(path)
	if err != nil {
		return nil, err
	}
	if !info.Mode().IsRegular() || info.Size() == 0 {
		return nil, invalid
	}
	return os.Open(path)
}
func copyHash(src, dst string) (string, error) {
	f, err := regular(src)
	if err != nil {
		return "", err
	}
	defer f.Close()
	out, err := os.OpenFile(dst, os.O_CREATE|os.O_EXCL|os.O_WRONLY, 0600)
	if err != nil {
		return "", err
	}
	h := sha256.New()
	_, err = io.Copy(io.MultiWriter(out, h), f)
	closeErr := out.Close()
	return hex.EncodeToString(h.Sum(nil)), errors.Join(err, closeErr)
}
func digest(data []byte) string { return fmt.Sprintf("%x", sha256.Sum256(data)) }

// Approve is an operator-only import. The digest binds mode, count, filenames and bytes.
func Approve(root string, tenant primitive.ObjectID, source, mode string, count int) (string, error) {
	m := manifest{mode, count, map[string]string{}}
	if tenant.IsZero() || count < 1 || count > 75 {
		return "", invalid
	}
	if mode == "directed" {
		for i := 0; i < count; i++ {
			name := strconv.Itoa(i) + ".wav"
			if _, err := os.Lstat(filepath.Join(source, name)); err == nil {
				m.Files[name] = ""
			} else if !os.IsNotExist(err) {
				return "", err
			}
		}
	}
	names, err := m.names()
	if err != nil {
		return "", err
	}
	parent, err := directory(root, true, "approved", tenant.Hex())
	if err != nil {
		return "", err
	}
	tmp, err := os.MkdirTemp(parent, ".import-")
	if err != nil {
		return "", err
	}
	defer os.RemoveAll(tmp)
	for _, name := range names {
		hash, err := copyHash(filepath.Join(source, name), filepath.Join(tmp, name))
		if err != nil {
			return "", err
		}
		m.Files[name] = hash
	}
	data, err := json.Marshal(m)
	if err != nil {
		return "", err
	}
	rev := digest(data)
	if err = os.WriteFile(filepath.Join(tmp, "manifest.json"), data, 0600); err != nil {
		return "", err
	}
	if err = os.Rename(tmp, filepath.Join(parent, rev)); err != nil {
		if _, _, check := loadRevision(root, tenant, rev); check != nil {
			return "", err
		}
	}
	return rev, nil
}
func loadRevision(root string, tenant primitive.ObjectID, rev string) (manifest, string, error) {
	var m manifest
	if !revisionID.MatchString(rev) {
		return m, "", invalid
	}
	dir, err := directory(root, false, "approved", tenant.Hex(), rev)
	if err != nil {
		return m, "", err
	}
	f, err := regular(filepath.Join(dir, "manifest.json"))
	if err != nil {
		return m, "", err
	}
	defer f.Close()
	data, err := io.ReadAll(io.LimitReader(f, 65536))
	if err != nil || digest(data) != rev || json.Unmarshal(data, &m) != nil {
		return m, "", invalid
	}
	names, err := m.names()
	if err != nil || len(names) != len(m.Files) {
		return m, "", invalid
	}
	for _, name := range names {
		if !revisionID.MatchString(m.Files[name]) {
			return m, "", invalid
		}
		in, err := regular(filepath.Join(dir, name))
		if err != nil {
			return m, "", err
		}
		in.Close()
	}
	return m, dir, nil
}

func (s *Service) stageInputs(j Job) error {
	parent, err := directory(s.root, true, j.Tenant.Hex())
	if err != nil {
		return err
	}
	dest := filepath.Join(parent, j.ID.Hex())
	if info, err := os.Lstat(dest); err == nil {
		if !info.IsDir() {
			return invalid
		}
		// Only complete, verified snapshots are renamed into place.
		marker, err := os.ReadFile(filepath.Join(dest, ".revision"))
		if err != nil || string(marker) != j.Revision {
			return invalid
		}
		return nil
	}
	m, src, err := loadRevision(s.root, j.Tenant, j.Revision)
	if err != nil {
		return err
	}
	if m.Mode != j.Mode || m.Clips != j.Clips {
		return invalid
	}
	tmp, err := os.MkdirTemp(parent, ".stage-")
	if err != nil {
		return err
	}
	defer os.RemoveAll(tmp)
	for name, hash := range m.Files {
		actual, err := copyHash(filepath.Join(src, name), filepath.Join(tmp, name))
		if err != nil {
			return err
		}
		if actual != hash {
			return invalid
		}
	}
	if err = os.WriteFile(filepath.Join(tmp, ".revision"), []byte(j.Revision), 0600); err != nil {
		return err
	}
	return os.Rename(tmp, dest)
}
