package main

import (
	"fmt"
	"slices"
)

// Day is one day of shooting.
type Day struct {
	plan Plan
	sent Sheet
}

// Send makes the sheet that the crew gets in the morning.
func (d *Day) Send() {
	d.sent = newSheet(d.plan)
}

// Delay moves the scene named name to the end of the plan.
// The other scenes keep their order.
func (d *Day) Delay(name string) {
	i := d.find(name)
	if i < 0 {
		return
	}
	s := d.plan.scenes[i]
	d.plan.scenes = append(slices.Delete(d.plan.scenes, i, i+1), s)
}

// Move changes the place of the scene named name.
func (d *Day) Move(name, place string) {
	i := d.find(name)
	if i < 0 {
		return
	}
	d.plan.scenes[i].Place = place
}

// find returns the index of the first scene named name in the plan, or -1.
func (d *Day) find(name string) int {
	for i, s := range d.plan.scenes {
		if s.Name == name {
			return i
		}
	}
	return -1
}

// Left is what the screen on the set shows.
func (d *Day) Left() []string {
	return lines(d.plan.scenes)
}

func main() {
	var d Day
	d.plan.add(Scene{Name: "farewell", Place: "station"})
	d.plan.add(Scene{Name: "chase", Place: "market"})
	d.Send()
	fmt.Println(d.sent.lines())
	fmt.Println(d.plan.next().line())
	fmt.Println(d.Left())
}
