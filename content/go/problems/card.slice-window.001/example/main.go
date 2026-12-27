package main

import "fmt"

func main() {
	nums := []int{1, 2, 3, 4, 5}
	mid := nums[1:3]
	mid[0] = 20
	fmt.Println(nums)
}
