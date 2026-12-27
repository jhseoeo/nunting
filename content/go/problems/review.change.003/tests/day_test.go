package main

import (
	"slices"
	"testing"
)

func newDay() *Day {
	d := &Day{}
	d.plan.add(Scene{Name: "farewell", Place: "station"})
	d.plan.add(Scene{Name: "chase", Place: "market"})
	d.plan.add(Scene{Name: "dinner", Place: "kitchen"})
	return d
}

func TestALateSceneGoesLast(t *testing.T) {
	d := newDay()
	d.Delay("farewell")
	want := []string{"chase at market", "dinner at kitchen", "farewell at station"}
	if got := d.Left(); !slices.Equal(got, want) {
		t.Errorf("left = %q, want %q", got, want)
	}
}

func TestASceneMovesToAnotherPlace(t *testing.T) {
	d := newDay()
	d.Move("chase", "garage")
	want := []string{"farewell at station", "chase at garage", "dinner at kitchen"}
	if got := d.Left(); !slices.Equal(got, want) {
		t.Errorf("left = %q, want %q", got, want)
	}
}
