package main

import "fmt"

func main() {
	var recent []string
	for _, page := range []string{"home", "cart", "pay", "done"} {
		recent = append(recent, page)
		if len(recent) > 2 {
			recent = recent[1:]
		}
	}
	fmt.Println(recent)
}
