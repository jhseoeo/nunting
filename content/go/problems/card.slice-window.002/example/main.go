package main

import "fmt"

func main() {
	nums := []int{1, 2, 3, 4, 5}
	mid := nums[1:3]
	fmt.Println(len(mid), cap(mid))

	mid = append(mid, 40)
	fmt.Println(nums)
}
