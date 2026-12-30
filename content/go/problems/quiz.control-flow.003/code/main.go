package main

import "fmt"

func dailyPay(day int) (int, bool) {
	switch day {
	case 1:
		return 0, false
	case 6, 7:
		return 120000, true
	default:
		return 80000, true
	}
}

func main() {
	sum := 0
	for day := 1; day <= 7; day++ {
		pay, open := dailyPay(day)
		if !open {
			fmt.Println("day", day, "closed")
			continue
		}
		sum += pay
	}
	fmt.Println("sum:", sum)
}
