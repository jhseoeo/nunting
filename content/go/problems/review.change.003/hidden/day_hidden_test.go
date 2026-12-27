package main

import (
	"fmt"
	"math/rand/v2"
	"slices"
	"testing"
)

func dayOf(names ...string) *Day {
	d := &Day{}
	for _, name := range names {
		d.plan.add(Scene{Name: name, Place: "set of " + name})
	}
	return d
}

func check(t *testing.T, what string, got, want []string) {
	t.Helper()
	if !slices.Equal(got, want) {
		t.Errorf("%s = %q, want %q", what, got, want)
	}
}

func TestTheSentSheetStaysAsItWas(t *testing.T) {
	for _, change := range []func(d *Day){
		func(d *Day) { d.Delay("a") },
		func(d *Day) { d.Delay("b") },
		func(d *Day) { d.Delay("c") },
		func(d *Day) { d.Move("a", "garage") },
		func(d *Day) { d.Move("c", "garage"); d.Delay("a"); d.Move("a", "attic") },
		func(d *Day) { d.plan.next(); d.Delay("b"); d.plan.add(Scene{Name: "d", Place: "roof"}) },
	} {
		d := dayOf("a", "b", "c")
		d.Send()
		change(d)
		check(t, "sent", d.sent.lines(), []string{"a at set of a", "b at set of b", "c at set of c"})
	}
}

func TestASceneInHandStaysAsItWas(t *testing.T) {
	d := dayOf("a", "b", "c")
	now := d.plan.next()
	d.Delay("b")
	d.Move("c", "garage")
	if now.line() != "a at set of a" {
		t.Errorf("the scene being shot = %q", now.line())
	}
	check(t, "left", d.Left(), []string{"c at garage", "b at set of b"})
}

func TestAMovedSceneKeepsItsPlaceWhenDelayed(t *testing.T) {
	d := dayOf("a", "b", "c")
	d.Move("a", "garage")
	d.Delay("a")
	check(t, "left", d.Left(), []string{"b at set of b", "c at set of c", "a at garage"})
	d.Move("a", "attic")
	check(t, "left", d.Left(), []string{"b at set of b", "c at set of c", "a at attic"})
}

func TestTheOnlyAndTheLastScene(t *testing.T) {
	d := dayOf("a")
	d.Delay("a")
	check(t, "left", d.Left(), []string{"a at set of a"})
	d = dayOf("a", "b")
	d.Delay("b")
	check(t, "left", d.Left(), []string{"a at set of a", "b at set of b"})
}

// A plain model that never shares anything, against many random days.
func TestManyDays(t *testing.T) {
	r := rand.New(rand.NewPCG(60, 3))
	for range 2000 {
		d := &Day{}
		var want, sent []Scene
		names := 0
		for range 12 {
			switch k := r.IntN(5); {
			case k == 0 || len(want) == 0:
				s := Scene{Name: fmt.Sprint("s", names), Place: "p"}
				names++
				d.plan.add(s)
				want = append(slices.Clone(want), s)
			case k == 1:
				if got := d.plan.next(); got != want[0] {
					t.Fatalf("next = %v, want %v", got, want[0])
				}
				want = slices.Clone(want[1:])
			case k == 2:
				i := r.IntN(len(want))
				d.Delay(want[i].Name)
				want = slices.Concat(want[:i], want[i+1:], want[i:i+1])
			case k == 3:
				i := r.IntN(len(want))
				want = slices.Clone(want)
				want[i].Place = fmt.Sprint("p", r.IntN(100))
				d.Move(want[i].Name, want[i].Place)
			default:
				d.Send()
				sent = slices.Clone(want)
			}
			if !slices.Equal(d.Left(), lines(want)) || !slices.Equal(d.sent.lines(), lines(sent)) {
				t.Fatalf("left %q want %q, sent %q want %q", d.Left(), lines(want), d.sent.lines(), lines(sent))
			}
		}
	}
}
