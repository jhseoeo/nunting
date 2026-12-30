package main

import (
	"errors"
	"fmt"
	"strconv"
)

type Config struct {
	Host string
	Port int
}

func loadConfig(env map[string]string) (*Config, error) {
	host := env["HOST"]
	if host == "" {
		return nil, errors.New("HOST is missing")
	}
	text, ok := env["PORT"]
	if !ok {
		return &Config{Host: host, Port: 8080}, nil
	}
	port, err := strconv.Atoi(text)
	if err != nil {
		return nil, fmt.Errorf("PORT: %v", err)
	}
	return &Config{Host: host, Port: port}, nil
}

func main() {
	cfg, err := loadConfig(map[string]string{"HOST": "localhost", "PORT": "3000"})
	if err != nil {
		fmt.Println("error:", err)
		return
	}
	fmt.Println(cfg.Host, cfg.Port)
}
