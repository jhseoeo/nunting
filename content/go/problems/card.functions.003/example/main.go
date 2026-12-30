package main

import "fmt"

func summary(name string, km float64, minutes int) string {
	return fmt.Sprintf("%s ran %.1f km in %d min", name, km, minutes)
}

func main() {
	goal := 10
	fmt.Println(summary("mina", 5.26, 31))
	fmt.Printf("goal: %d km\n", goal)
}
