package main

import "fmt"

type Size string

const (
	Small Size = "S"
	Large Size = "L"
)

func (s Size) Extra() int {
	if s == Large {
		return 500
	}
	return 0
}

type Order struct {
	Drink string
	Size  Size
}

func main() {
	row := []string{"latte", "L"}
	order := Order{Drink: row[0], Size: Size(row[1])}
	fmt.Println(order.Drink, 4500+order.Size.Extra())
}
