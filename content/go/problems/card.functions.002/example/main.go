package main

import "fmt"

func splitBill(total, people int) (int, int) {
	return total / people, total % people
}

func main() {
	each, left := splitBill(50000, 3)
	fmt.Println("each:", each)
	fmt.Println("left:", left)
}
