package main

import "fmt"

// Day is one day of shooting.
type Day struct {
	plan Plan
	sent Sheet
}

// Send makes the sheet that the crew gets in the morning.
func (d *Day) Send() {
	d.sent = newSheet(d.plan)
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
