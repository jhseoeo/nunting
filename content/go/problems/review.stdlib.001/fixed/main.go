package main

import (
	"encoding/json"
	"fmt"
	"sort"
	"strings"
)

type Product struct {
	Name  string `json:"name"`
	Price int    `json:"price"`
}

func search(data []byte, query string) ([]Product, error) {
	var products []Product
	if err := json.Unmarshal(data, &products); err != nil {
		return nil, err
	}
	query = strings.TrimSpace(query)
	var found []Product
	for _, p := range products {
		if strings.Contains(strings.ToLower(p.Name), strings.ToLower(query)) {
			found = append(found, p)
		}
	}
	sort.Slice(found, func(i, j int) bool {
		return found[i].Price < found[j].Price
	})
	return found, nil
}

func main() {
	data := []byte(`[{"name": "Blue Mug", "price": 12000}, {"name": "Tea Pot", "price": 30000}, {"name": "Mug Set", "price": 9000}]`)
	found, err := search(data, " mug ")
	if err != nil {
		fmt.Println("error:", err)
		return
	}
	fmt.Println(found)
}
