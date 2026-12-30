package main

import "testing"

var catalog = []byte(`[{"name": "Blue Mug", "price": 12000}, {"name": "Tea Pot", "price": 30000}, {"name": "Mug Set", "price": 9000}]`)

func TestSearchIgnoresCase(t *testing.T) {
	for _, query := range []string{"Mug", "MUG", " mUg "} {
		found, err := search(catalog, query)
		if err != nil {
			t.Fatal(err)
		}
		if len(found) != 2 || found[0].Name != "Mug Set" || found[1].Name != "Blue Mug" {
			t.Errorf("search %q = %v, want Mug Set and Blue Mug", query, found)
		}
	}
	found, err := search(catalog, "tea pot")
	if err != nil || len(found) != 1 || found[0].Name != "Tea Pot" {
		t.Errorf("search tea pot = %v, %v, want Tea Pot", found, err)
	}
}
