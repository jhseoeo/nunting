package main

import "testing"

var products = []byte(`[{"name": "Blue Mug", "price": 12000}, {"name": "Tea Pot", "price": 30000}, {"name": "Mug Set", "price": 9000}]`)

func TestSearch(t *testing.T) {
	found, err := search(products, " mug ")
	if err != nil {
		t.Fatal(err)
	}
	if len(found) != 2 || found[0].Name != "Mug Set" || found[1].Name != "Blue Mug" {
		t.Errorf("search mug = %v, want Mug Set and Blue Mug", found)
	}
}

func TestSearchNothing(t *testing.T) {
	found, err := search(products, "lamp")
	if err != nil {
		t.Fatal(err)
	}
	if len(found) != 0 {
		t.Errorf("search lamp = %v, want nothing", found)
	}
}

func TestSearchBadJSON(t *testing.T) {
	if _, err := search([]byte("oops"), "mug"); err == nil {
		t.Error("search in broken JSON returned no error")
	}
}
