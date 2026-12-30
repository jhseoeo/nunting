package main

import "testing"

func TestLoadConfig(t *testing.T) {
	cfg, err := loadConfig(map[string]string{"HOST": "localhost", "PORT": "3000"})
	if err != nil {
		t.Fatal(err)
	}
	if cfg.Host != "localhost" || cfg.Port != 3000 {
		t.Errorf("loadConfig = %+v, want localhost and 3000", cfg)
	}
}

func TestDefaultPort(t *testing.T) {
	cfg, err := loadConfig(map[string]string{"HOST": "localhost"})
	if err != nil {
		t.Fatal(err)
	}
	if cfg.Port != 8080 {
		t.Errorf("Port = %d, want 8080", cfg.Port)
	}
}

func TestMissingHost(t *testing.T) {
	if _, err := loadConfig(map[string]string{"PORT": "3000"}); err == nil {
		t.Error("loadConfig without HOST returned no error")
	}
}
