package main

import (
	"encoding/json"
	"fmt"
)

type Review struct {
	Name  string `json:"name"`
	Stars *int   `json:"stars"`
}

func main() {
	data := []byte(`[{"name": "mina", "stars": 5}, {"name": "joon"}, {"name": "sora", "stars": 0}]`)
	var reviews []Review
	if err := json.Unmarshal(data, &reviews); err != nil {
		fmt.Println("error:", err)
		return
	}
	for _, r := range reviews {
		if r.Stars == nil {
			fmt.Println(r.Name, "no stars")
			continue
		}
		fmt.Println(r.Name, *r.Stars)
	}
}
