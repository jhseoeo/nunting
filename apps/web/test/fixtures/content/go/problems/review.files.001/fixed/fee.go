package main

func fee(total int) int {
	if total >= 100 {
		return 0
	}
	return 5
}
