package main

import "fmt"

type Product struct {
	Name  string
	Price int
	Stock int
}

func main() {
	mug := Product{Name: "mug", Price: 12000, Stock: 3}
	mug.Stock--
	fmt.Println(mug.Name, mug.Stock)
}
