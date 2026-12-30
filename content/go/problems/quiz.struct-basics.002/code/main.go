package main

import "fmt"

type Stay struct {
	CheckIn  int
	CheckOut int
}

func (s Stay) Move(days int) Stay {
	s.CheckIn += days
	s.CheckOut += days
	return s
}

func (s *Stay) Extend(days int) {
	s.CheckOut += days
}

func main() {
	first := Stay{CheckIn: 10, CheckOut: 12}
	second := first.Move(7)
	second.Extend(1)
	fmt.Println(first, second)
}
