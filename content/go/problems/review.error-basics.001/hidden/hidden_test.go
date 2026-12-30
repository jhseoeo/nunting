package main

import "testing"

func TestBadPortIsAnError(t *testing.T) {
	for _, text := range []string{"80a", "3OOO"} {
		cfg, err := loadConfig(map[string]string{"HOST": "localhost", "PORT": text})
		if err == nil {
			t.Errorf("PORT %q: loadConfig = %+v with no error, want an error", text, cfg)
		}
	}
	cfg, err := loadConfig(map[string]string{"HOST": "localhost"})
	if err != nil || cfg == nil || cfg.Port != 8080 {
		t.Errorf("without PORT: loadConfig = %v, %v, want port 8080", cfg, err)
	}
	cfg, err = loadConfig(map[string]string{"HOST": "localhost", "PORT": "8080"})
	if err != nil || cfg == nil || cfg.Port != 8080 {
		t.Errorf("PORT 8080: loadConfig = %v, %v, want port 8080", cfg, err)
	}
}
