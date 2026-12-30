package main

import "fmt"

func main() {
	for hour := range 6 {
		if hour == 3 {
			continue
		}
		fmt.Printf("%02d:00\n", hour)
	}
}
