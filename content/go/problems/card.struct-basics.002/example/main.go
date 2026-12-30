package main

import "fmt"

type Book struct {
	Title  string
	Rating float64
	Read   bool
}

func main() {
	books := []Book{
		{Title: "Dune", Rating: 4.5, Read: true},
		{Title: "Emma", Rating: 3.8},
		{Title: "Ulysses"},
	}
	for _, b := range books {
		if !b.Read {
			fmt.Println(b.Title, b.Rating)
		}
	}
}
