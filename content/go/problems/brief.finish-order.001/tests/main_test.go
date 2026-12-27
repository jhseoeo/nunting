package main

import (
	"slices"
	"testing"
)

func TestSurvey(t *testing.T) {
	photos, landed := survey([]string{"red", "blue"}, func(drone string) string { return drone + ".jpg" })
	slices.Sort(photos)
	slices.Sort(landed)
	if want := []string{"blue.jpg", "red.jpg"}; !slices.Equal(photos, want) {
		t.Errorf("photos = %v, want %v", photos, want)
	}
	if want := []string{"blue", "red"}; !slices.Equal(landed, want) {
		t.Errorf("landed = %v, want %v", landed, want)
	}
}
