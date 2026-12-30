package main

import (
	"errors"
	"fmt"
)

type Bus struct {
	Seats  int
	Booked int
}

func (b *Bus) Book(n int) error {
	if b.Booked+n > b.Seats {
		return errors.New("not enough seats")
	}
	b.Booked += n
	return nil
}

func main() {
	bus := Bus{Seats: 10}
	for _, n := range []int{8, 5, 2} {
		if err := bus.Book(n); err != nil {
			fmt.Println("error:", err)
		}
	}
	fmt.Println("booked:", bus.Booked)
}
