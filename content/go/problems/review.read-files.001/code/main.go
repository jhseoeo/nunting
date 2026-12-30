package main

import "fmt"

func main() {
	b := &Notebook{}
	b.Add("Buy milk")
	id := b.Add("Renew passport")
	b.Add("Call the bank")

	if err := b.Archive(id); err != nil {
		fmt.Println("error:", err)
		return
	}
	fmt.Println(format("notes", b.List(false)))
	fmt.Println(format("archive", b.List(true)))
	fmt.Println(format("search", b.Search("milk")))
}
